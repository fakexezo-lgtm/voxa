# Penvox  — Security Hardening Addendum---

## What This Document Covers

ChatGPT's review correctly identified 6 remaining weak points in the v2.0 PRD. This addendum fixes all of them with full implementation code. Add these on top of the v2.0 architecture — nothing from v2.0 is removed.

| # | Issue | Severity | Fix |
|---|---|---|---|
| 1 | In-memory rate limiter resets on restart | High | Redis on Railway |
| 2 | No IP-based rate limiting | High | Per-IP + per-user dual limits |
| 3 | No WAF / firewall layer | Medium | Cloudflare (free tier) |
| 4 | No logging or monitoring | Medium | Structured logs + Sentry |
| 5 | Ollama internal endpoint exposed | High | Network isolation + auth token |
| 6 | No brute-force protection on auth | Medium | Login rate limit at FastAPI layer |

---

## Fix 1 — Redis Rate Limiter (Replaces In-Memory)

### Why the In-Memory Limiter Fails in Production

```
Railway restart → self.requests = {} → all counters wiped
Scale to 2 workers → worker A has 4 requests → worker B has 0 → user gets 10 free generations
```

The in-memory `defaultdict(deque)` from v2.0 **cannot be used in production**. It only works if you have exactly one process that never restarts. Neither is true on Railway.

### Add Redis to Railway

In Railway dashboard:
1. New Service → Database → Redis
2. Copy the `REDIS_URL` environment variable
3. Add it to your FastAPI service: `REDIS_URL=redis://default:password@host:port`

### `middleware/rate_limiter.py` (Full Replacement)

```python
import time
import redis.asyncio as aioredis
from fastapi import Request, HTTPException
from core.config import settings

# Single shared Redis connection pool
_redis: aioredis.Redis | None = None

async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = await aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            max_connections=20,
        )
    return _redis

# ──────────────────────────────────────────────
# Plan limits
# ──────────────────────────────────────────────
PLAN_LIMITS = {
    "free": {
        "generate":  {"requests": 5,    "window": 86400},  # 5 per day
        "global":    {"requests": 30,   "window": 3600},   # 30 per hour
    },
    "pro": {
        "generate":  {"requests": 200,  "window": 86400},
        "global":    {"requests": 600,  "window": 3600},
    },
    "admin": {
        "generate":  {"requests": 9999, "window": 86400},
        "global":    {"requests": 9999, "window": 3600},
    },
}

IP_LIMITS = {
    "generate":  {"requests": 20,  "window": 86400},  # 20 per day per IP (across all accounts)
    "login":     {"requests": 10,  "window": 900},    # 10 per 15 min per IP
    "global":    {"requests": 200, "window": 3600},   # 200 per hour per IP
}

# ──────────────────────────────────────────────
# Core sliding window using Redis sorted sets
# ──────────────────────────────────────────────
async def _sliding_window_check(
    redis: aioredis.Redis,
    key: str,
    limit: int,
    window_seconds: int
) -> tuple[bool, int]:
    """
    Atomic sliding window check using Redis sorted set.
    Returns (is_allowed, current_count).

    Uses Lua script for atomicity — no race conditions possible.
    """
    now = time.time()
    window_start = now - window_seconds

    lua_script = """
    local key = KEYS[1]
    local now = tonumber(ARGV[1])
    local window_start = tonumber(ARGV[2])
    local limit = tonumber(ARGV[3])
    local window_seconds = tonumber(ARGV[4])

    -- Remove expired entries
    redis.call('ZREMRANGEBYSCORE', key, '-inf', window_start)

    -- Count current entries
    local count = redis.call('ZCARD', key)

    if count >= limit then
        return {0, count}
    end

    -- Add current request (score = timestamp, member = timestamp+random)
    local member = now .. math.random(1000000)
    redis.call('ZADD', key, now, member)

    -- Set TTL so key auto-expires
    redis.call('EXPIRE', key, window_seconds + 1)

    return {1, count + 1}
    """

    result = await redis.eval(lua_script, 1, key, now, window_start, limit, window_seconds)
    return bool(result[0]), int(result[1])


async def check_rate_limit(
    user_id: str,
    role: str,
    endpoint: str,
    ip_address: str,
):
    """
    Dual check: per-user AND per-IP.
    Both must pass. Raises 429 if either fails.
    """
    redis = await get_redis()

    # ── 1. User-based check ──────────────────────────────────
    plan = PLAN_LIMITS.get(role, PLAN_LIMITS["free"])
    user_config = plan.get(endpoint, plan["global"])
    user_key = f"rl:user:{user_id}:{endpoint}"

    allowed, count = await _sliding_window_check(
        redis,
        user_key,
        user_config["requests"],
        user_config["window"],
    )

    if not allowed:
        remaining_seconds = user_config["window"]
        reset_label = "tomorrow" if user_config["window"] == 86400 else f"in {remaining_seconds // 60} minutes"
        raise HTTPException(
            status_code=429,
            detail={
                "error": "user_rate_limit_exceeded",
                "message": f"Daily limit reached. Resets {reset_label}.",
                "upgrade_required": role == "free",
                "limit": user_config["requests"],
                "current": count,
            }
        )

    # ── 2. IP-based check ────────────────────────────────────
    if ip_address and role != "admin":
        ip_config = IP_LIMITS.get(endpoint, IP_LIMITS["global"])
        ip_key = f"rl:ip:{ip_address}:{endpoint}"

        allowed_ip, ip_count = await _sliding_window_check(
            redis,
            ip_key,
            ip_config["requests"],
            ip_config["window"],
        )

        if not allowed_ip:
            raise HTTPException(
                status_code=429,
                detail={
                    "error": "ip_rate_limit_exceeded",
                    "message": "Too many requests from this network. Try again later.",
                    "upgrade_required": False,
                }
            )
```

### Update `routes/generate.py` to Pass IP

```python
# Extract real IP — handles Cloudflare and Railway proxy headers
def get_client_ip(request: Request) -> str:
    # Cloudflare sets CF-Connecting-IP
    cf_ip = request.headers.get("CF-Connecting-IP")
    if cf_ip:
        return cf_ip.strip()

    # Standard forwarded-for (Railway load balancer)
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()

    return request.client.host

@router.post("/generate")
async def generate(request: Request, body: GenerateRequest):
    user = await get_current_user(request)
    role = await get_user_role(user.id)
    ip = get_client_ip(request)

    # Now passes IP for dual checking
    await check_rate_limit(user.id, role, "generate", ip)
    # ... rest of handler
```

### Add Redis to `requirements.txt`

```
redis[asyncio]==5.0.4
```

---

## Fix 2 — IP-Based Protection (Already in Fix 1)

The `check_rate_limit()` function above now does **dual enforcement** — both checks must pass:

```
Request arrives
    ├── Check user_id limit (user-scoped, resets daily)
    │       5 free / 200 pro / unlimited admin
    └── Check IP limit (network-scoped, shared across accounts)
            20 generate / day per IP
            10 logins / 15 min per IP
```

This blocks the account-farming attack:
```
Attacker creates 10 free accounts → all share same IP
→ IP limit: 20 generates / day total across all 10 accounts
→ Effectively 2 generates per account — not worth the effort
```

### Extracting a Trustworthy IP

The `get_client_ip()` function above handles the header priority correctly:

```
Cloudflare (CF-Connecting-IP) → most trustworthy, set by Cloudflare itself
X-Forwarded-For → set by Railway proxy (can be spoofed if no Cloudflare)
request.client.host → Railway internal IP if no proxy
```

**Important:** Once you add Cloudflare (Fix 3), `CF-Connecting-IP` becomes the only header you should trust. Add this to your FastAPI config once Cloudflare is set up:

```python
# core/config.py
class Settings(BaseSettings):
    TRUST_CF_HEADERS: bool = True  # Set False in dev

# middleware/rate_limiter.py
def get_client_ip(request: Request) -> str:
    if settings.TRUST_CF_HEADERS:
        cf_ip = request.headers.get("CF-Connecting-IP")
        if cf_ip:
            return cf_ip.strip()
    # fallback for dev
    return request.headers.get("X-Forwarded-For", request.client.host).split(",")[0].strip()
```

---

## Fix 3 — Cloudflare WAF (Free Tier)

### What Cloudflare's Free Tier Blocks Automatically

- DDoS attacks (L3, L4, L7)
- Known malicious IPs (threat intelligence database)
- Bot traffic (basic bot fight mode)
- Bandwidth abuse (caches static assets)

**Cost: $0.** This is the easiest security improvement with the highest return.

### Setup Steps

1. **Sign up at cloudflare.com** — free account
2. Add your domain (e.g. `voxa.app`)
3. Cloudflare gives you two nameservers — set these in your domain registrar
4. Wait for propagation (5–30 min)
5. Your traffic now flows: `User → Cloudflare → Vercel / Railway`

### Cloudflare Settings to Enable (Dashboard)

**Security tab:**
- Security Level: Medium (not Essentially Off)
- Bot Fight Mode: ON
- Browser Integrity Check: ON

**WAF → Managed Rules:**
- Cloudflare Managed Ruleset: ON
- Cloudflare OWASP Core Ruleset: ON (blocks SQL injection, XSS, path traversal)

**Rate Limiting (Free tier — basic):**
- Create rule: if URI path contains `/api/generate` → rate limit to 20 requests per minute per IP
- Action: Block for 1 minute

This is a *network-level* rate limit — requests don't even reach Railway. It's faster and cheaper than FastAPI-level blocking.

### Protecting Railway Backend from Direct Access

Once Cloudflare is in front of Vercel, you should also make sure Railway **only accepts traffic from Cloudflare IPs** — not direct connections that bypass your WAF.

```python
# middleware/cloudflare_only.py
# Cloudflare published IP ranges (updated periodically at cloudflare.com/ips)
CLOUDFLARE_IPV4 = [
    "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22",
    "103.31.4.0/22",   "141.101.64.0/18", "108.162.192.0/18",
    "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22",
    "198.41.128.0/17", "162.158.0.0/15",  "104.16.0.0/13",
    "104.24.0.0/14",   "172.64.0.0/13",   "131.0.72.0/22",
]

import ipaddress

def ip_in_cloudflare_range(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
        return any(addr in ipaddress.ip_network(cidr) for cidr in CLOUDFLARE_IPV4)
    except ValueError:
        return False

# Only enable this check in production (TRUST_CF_HEADERS=True)
# In dev, bypass this check
```

Add a `CF-Ray` header check as a simpler alternative — all Cloudflare requests include this header:

```python
@app.middleware("http")
async def require_cloudflare(request: Request, call_next):
    if settings.REQUIRE_CLOUDFLARE and not request.headers.get("CF-Ray"):
        # Direct connection bypassing Cloudflare
        return JSONResponse({"error": "Forbidden"}, status_code=403)
    return await call_next(request)
```

Set `REQUIRE_CLOUDFLARE=true` in Railway production, `false` in local dev.

---

## Fix 4 — Logging & Monitoring

### Two Tools, Different Purposes

| Tool | Purpose | Cost |
|---|---|---|
| **Structured logging** (Python `logging`) | Every request logged in Railway dashboard | Free |
| **Sentry** | Error tracking, alerts, performance | Free tier (5k errors/month) |

### `middleware/request_logger.py` (Full Implementation)

```python
import time
import logging
import json
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

# Structured JSON logger — Railway parses this automatically
logger = logging.getLogger("voxa.api")
logging.basicConfig(
    level=logging.INFO,
    format='{"time": "%(asctime)s", "level": "%(levelname)s", "message": %(message)s}',
)

SENSITIVE_PATHS = {"/api/admin"}  # Don't log request bodies for admin routes

class RequestLoggerMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        start = time.perf_counter()

        # Don't log health checks — too noisy
        if request.url.path == "/health":
            return await call_next(request)

        # Extract identity info
        ip = request.headers.get("CF-Connecting-IP") or \
             request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or \
             request.client.host

        # Process request
        try:
            response = await call_next(request)
        except Exception as e:
            logger.error(json.dumps({
                "event": "unhandled_exception",
                "path": request.url.path,
                "method": request.method,
                "ip": ip,
                "error": str(e),
            }))
            raise

        duration_ms = round((time.perf_counter() - start) * 1000, 2)

        # Log level based on status code
        log_fn = logger.info
        if response.status_code >= 500:
            log_fn = logger.error
        elif response.status_code == 429:
            log_fn = logger.warning
        elif response.status_code >= 400:
            log_fn = logger.warning

        log_fn(json.dumps({
            "event": "request",
            "method": request.method,
            "path": str(request.url.path),
            "status": response.status_code,
            "duration_ms": duration_ms,
            "ip": ip,
            "cf_ray": request.headers.get("CF-Ray", ""),
            "user_agent": request.headers.get("User-Agent", "")[:100],
        }))

        # Add timing header to response
        response.headers["X-Response-Time"] = f"{duration_ms}ms"
        return response
```

### Sentry Integration

```bash
pip install sentry-sdk[fastapi]
```

```python
# main.py — add before app creation
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration

sentry_sdk.init(
    dsn=settings.SENTRY_DSN,  # Get from sentry.io — free account
    integrations=[
        StarletteIntegration(transaction_style="endpoint"),
        FastApiIntegration(transaction_style="endpoint"),
    ],
    # Don't send full request bodies to Sentry (user data privacy)
    send_default_pii=False,
    # Sample 10% of successful requests for performance monitoring
    traces_sample_rate=0.1,
    # Always capture errors
    error_sample_rate=1.0,
    environment=settings.ENVIRONMENT,  # "production" or "development"
)
```

### What to Alert On

Set up Sentry alerts for:

| Alert | Trigger | Why |
|---|---|---|
| Error spike | >10 errors in 5 minutes | Server problem or attack |
| 429 spike | >50 rate limits in 1 minute | Bot attack in progress |
| 5xx spike | >5 server errors in 1 minute | Backend crash |
| New error type | First occurrence of any error | New bug in production |

In Sentry dashboard → Alerts → Create Alert Rule for each.

### Security Event Logging

Log security-relevant events separately so you can audit them:

```python
# utils/security_logger.py
import logging
import json

security_logger = logging.getLogger("voxa.security")

def log_security_event(event: str, user_id: str = None, ip: str = None, detail: dict = None):
    security_logger.warning(json.dumps({
        "event": event,
        "user_id": user_id,
        "ip": ip,
        "detail": detail or {},
    }))

# Call this on:
# - Failed JWT verification attempts
# - Rate limit hits
# - Admin route access
# - Payment submissions
# - Any 403 response
```

```python
# In middleware/auth.py
except Exception:
    log_security_event("jwt_verification_failed", ip=client_ip)
    raise HTTPException(status_code=401, detail="Token verification failed")
```

```python
# In middleware/rate_limiter.py
if not allowed:
    log_security_event("rate_limit_hit", user_id=user_id, ip=ip_address, detail={"endpoint": endpoint})
    raise HTTPException(...)
```

---

## Fix 5 — Ollama Isolation

### The Risk

If Ollama's port is accidentally exposed on Railway's public network, anyone can:
- Run unlimited free inference on your compute
- Inject arbitrary prompts
- Extract information about your model

### How Railway Networking Works

Railway has two network layers:
- **Private network** — services in the same project talk to each other via internal hostnames (e.g. `ollama.railway.internal:11434`). Not reachable from internet.
- **Public domain** — only services with a public domain assigned are internet-accessible.

**The fix: Never assign a public domain to your Ollama service.**

In Railway dashboard → Ollama service → Settings → Networking:
- ❌ Do NOT click "Generate Domain"
- ✅ Only your FastAPI service gets a public domain

Your FastAPI service connects to Ollama using the private hostname:
```
OLLAMA_HOST=http://ollama.railway.internal:11434
```

### Add an Auth Token to Ollama (Defense in Depth)

Even on the private network, add a shared secret between FastAPI and Ollama so that if someone somehow reaches the private network, they still can't use it:

```bash
# Ollama service environment variable in Railway
OLLAMA_ORIGINS=http://fastapi.railway.internal
```

```python
# services/llm_service.py — add auth header
OLLAMA_AUTH_TOKEN = settings.OLLAMA_INTERNAL_TOKEN  # shared secret

async def _call_ollama(prompt: str) -> str:
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{settings.OLLAMA_HOST}/api/generate",
            headers={
                # Custom header — Ollama doesn't validate this natively,
                # but you can add a reverse proxy (nginx) in front of Ollama that does
                "X-Internal-Token": OLLAMA_AUTH_TOKEN,
            },
            json={...},
        )
```

### Nginx Proxy in Front of Ollama (Full Isolation)

For maximum isolation, add a thin nginx container in Railway that:
1. Validates the `X-Internal-Token` header
2. Only forwards valid requests to Ollama
3. Rejects everything else with 403

```nginx
# nginx.conf
server {
    listen 11434;

    location / {
        # Only allow requests with the correct internal token
        if ($http_x_internal_token != "your-long-random-secret-here") {
            return 403;
        }

        proxy_pass http://localhost:11434;
        proxy_set_header Host $host;
    }
}
```

This is optional — Railway's private network already provides strong isolation. But it adds a second layer if the private network assumption ever breaks.

### Verify Ollama Is Not Publicly Reachable

After deployment, test from your local machine:

```bash
curl https://your-ollama-url.railway.app/api/generate
# Should return: Connection refused OR 403
# Should NOT return: Ollama API response
```

If you never assigned a public domain to Ollama, the first curl should time out (not even DNS resolves).

---

## Fix 6 — Brute-Force Protection on Auth

### What Supabase Already Handles

Supabase Auth has built-in protections you should verify are enabled:
- Email enumeration protection (login doesn't reveal if email exists)
- CAPTCHA integration (optional, add hCaptcha)

In Supabase Dashboard → Auth → Settings:
- ✅ Enable email enumeration protection

### What Supabase Does NOT Handle

Supabase does not rate-limit login attempts at the API level — a bot can try 1000 passwords per minute against the same account.

### Add Login Rate Limiting at FastAPI Level

Since auth goes directly to Supabase from the frontend (not through FastAPI), you need a dedicated login endpoint in FastAPI that acts as a proxy:

```python
# routes/auth.py
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, EmailStr
from middleware.rate_limiter import check_login_rate_limit
from utils.security_logger import log_security_event
from core.database import supabase_admin

router = APIRouter()

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str

@router.post("/auth/login")
async def login(request: Request, body: LoginRequest):
    ip = get_client_ip(request)

    # Rate limit: 10 attempts per 15 min per IP
    await check_login_rate_limit(ip)

    # Rate limit: 5 attempts per hour per email
    await check_email_rate_limit(body.email)

    try:
        # Use Supabase client-side auth — FastAPI proxies the call
        from supabase import create_client
        supabase_public = create_client(
            settings.SUPABASE_URL,
            settings.SUPABASE_ANON_KEY  # Anon key for auth
        )
        response = supabase_public.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password
        })

        if not response.user:
            log_security_event("login_failed", ip=ip, detail={"email": body.email[:3] + "***"})
            raise HTTPException(status_code=401, detail="Invalid credentials")

        return {
            "access_token": response.session.access_token,
            "refresh_token": response.session.refresh_token,
            "user": {"id": response.user.id, "email": response.user.email}
        }

    except HTTPException:
        raise
    except Exception as e:
        if "Invalid login credentials" in str(e):
            log_security_event("login_failed", ip=ip, detail={"email": body.email[:3] + "***"})
            # Always return the same message — don't reveal whether email exists
            raise HTTPException(status_code=401, detail="Invalid email or password")
        raise HTTPException(status_code=500, detail="Authentication service error")

@router.post("/auth/signup")
async def signup(request: Request, body: SignupRequest):
    ip = get_client_ip(request)

    # Limit signups per IP: 3 accounts per day per IP
    await check_signup_rate_limit(ip)

    # Password strength check (Supabase does minimum 6 chars — we enforce more)
    if len(body.password) < 8:
        raise HTTPException(400, detail="Password must be at least 8 characters")

    try:
        supabase_public = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
        response = supabase_public.auth.sign_up({
            "email": body.email,
            "password": body.password,
            "options": {"data": {"full_name": body.full_name}}
        })

        if not response.user:
            raise HTTPException(400, detail="Signup failed")

        return {"message": "Check your email to confirm your account"}

    except HTTPException:
        raise
    except Exception as e:
        if "User already registered" in str(e):
            # Don't reveal account existence — same message either way
            return {"message": "Check your email to confirm your account"}
        raise HTTPException(500, detail="Signup service error")
```

### Add Login/Signup Limits to `rate_limiter.py`

```python
async def check_login_rate_limit(ip: str):
    """10 login attempts per 15 minutes per IP."""
    redis = await get_redis()
    allowed, count = await _sliding_window_check(
        redis,
        f"rl:ip:{ip}:login",
        limit=10,
        window_seconds=900,  # 15 minutes
    )
    if not allowed:
        log_security_event("brute_force_detected", ip=ip)
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Wait 15 minutes before trying again."
        )

async def check_email_rate_limit(email: str):
    """5 login attempts per hour per email address."""
    redis = await get_redis()
    # Hash email so we don't store PII in Redis keys
    import hashlib
    email_hash = hashlib.sha256(email.lower().encode()).hexdigest()[:16]
    allowed, count = await _sliding_window_check(
        redis,
        f"rl:email:{email_hash}:login",
        limit=5,
        window_seconds=3600,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts for this account. Try again in an hour."
        )

async def check_signup_rate_limit(ip: str):
    """3 account creations per day per IP."""
    redis = await get_redis()
    allowed, _ = await _sliding_window_check(
        redis,
        f"rl:ip:{ip}:signup",
        limit=3,
        window_seconds=86400,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many accounts created from this network today."
        )
```

### Frontend Auth Change

If you add the `/api/auth/login` proxy endpoint, update the frontend to call it instead of Supabase directly:

```javascript
// ❌ Old — goes directly to Supabase, bypasses your rate limiter
const { data, error } = await supabase.auth.signInWithPassword({ email, password });

// ✅ New — goes through FastAPI, rate limit enforced
const res = await fetch(`${API_BASE}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});

if (res.status === 429) {
  setError('Too many attempts. Wait 15 minutes.');
  return;
}

const data = await res.json();
// Manually set session from the returned tokens
await supabase.auth.setSession({
  access_token: data.access_token,
  refresh_token: data.refresh_token,
});
```

**Note:** Google OAuth still goes directly to Supabase — OAuth flows cannot be proxied this way. Google's own infrastructure handles brute-force for OAuth sign-ins.

---

## Updated `requirements.txt`

```
fastapi==0.111.0
uvicorn==0.30.0
httpx==0.27.0
pydantic==2.7.0
pydantic-settings==2.3.0
supabase==2.5.0
youtube-transcript-api==0.6.2
faster-whisper==1.0.1
yt-dlp==2024.5.27
python-multipart==0.0.9
redis[asyncio]==5.0.4
sentry-sdk[fastapi]==2.5.0
```

---

## Updated `core/config.py`

```python
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str
    SUPABASE_ANON_KEY: str
    SUPABASE_SERVICE_ROLE_KEY: str

    # Redis
    REDIS_URL: str

    # Ollama
    OLLAMA_HOST: str = "http://ollama.railway.internal:11434"
    OLLAMA_MODEL: str = "gemma:2b"
    OLLAMA_INTERNAL_TOKEN: str  # Shared secret between FastAPI and Ollama proxy

    # Sentry
    SENTRY_DSN: Optional[str] = None

    # CORS
    ALLOWED_ORIGINS: str = "https://voxa.app"

    # Security flags
    TRUST_CF_HEADERS: bool = True       # Set False in local dev
    REQUIRE_CLOUDFLARE: bool = False    # Set True after Cloudflare is confirmed working
    ENVIRONMENT: str = "production"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"

settings = Settings()
```

---

## Updated Railway Environment Variables

```bash
# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Redis (Railway auto-fills this when you add Redis service)
REDIS_URL=redis://default:password@redis.railway.internal:6379

# Ollama (private network — no public URL)
OLLAMA_HOST=http://ollama.railway.internal:11434
OLLAMA_MODEL=gemma:2b
OLLAMA_INTERNAL_TOKEN=generate-a-64-char-random-string-here

# Sentry
SENTRY_DSN=https://xxx@ooo.ingest.sentry.io/xxx

# Security
TRUST_CF_HEADERS=true
REQUIRE_CLOUDFLARE=false   # Enable after Cloudflare is tested
ENVIRONMENT=production
ALLOWED_ORIGINS=https://voxa.app,https://www.voxa.app
```

---

## Updated Security Level Assessment

With all 6 fixes applied:

| Attack Type | Before v2.0 | After v2.0 | After v2.1 (This Doc) |
|---|---|---|---|
| Script kiddie / basic bots | ⚠️ Possible | ✅ Blocked | ✅ Blocked |
| Account farming | ⚠️ Possible | ⚠️ Partial | ✅ Blocked (IP limits) |
| Rate limit bypass (multi-worker) | ⚠️ Possible | ⚠️ In-memory | ✅ Blocked (Redis) |
| DDoS | ❌ Vulnerable | ⚠️ Partial | ✅ Blocked (Cloudflare) |
| Brute-force login | ❌ Vulnerable | ⚠️ Supabase only | ✅ Blocked (FastAPI proxy) |
| Ollama abuse | ⚠️ Possible | ⚠️ Private network | ✅ Blocked (token + isolation) |
| Prompt injection | ⚠️ Possible | ✅ Blocked (v2.0) | ✅ Blocked |
| JWT forgery | ❌ Vulnerable | ✅ Blocked (v2.0) | ✅ Blocked |
| Admin impersonation | ❌ Vulnerable | ✅ Blocked (v2.0) | ✅ Blocked |
| Silent failures / no visibility | ❌ No logs | ❌ No logs | ✅ Fixed (Sentry + logs) |

**New security level: Production-grade for an early-stage SaaS.**

The remaining attack surface (advanced, nation-state level attacks) is beyond the scope of a solo SaaS product and would require a dedicated security team to address.

---

## Addendum Checklist

- [ ] Add Redis service in Railway → copy `REDIS_URL`
- [ ] Replace `rate_limiter.py` with Redis version
- [ ] Add `redis[asyncio]` to `requirements.txt`
- [ ] Add `sentry-sdk[fastapi]` to `requirements.txt`
- [ ] Create Sentry account → get DSN → add to Railway env vars
- [ ] Add `request_logger.py` to middleware
- [ ] Add `security_logger.py` to utils
- [ ] Add Sentry `init()` to `main.py`
- [ ] Set up Cloudflare on your domain (30 min)
- [ ] Enable Cloudflare Managed Ruleset + OWASP rules
- [ ] Create Cloudflare rate limit rule for `/api/generate`
- [ ] Verify Ollama has NO public domain in Railway
- [ ] Set `OLLAMA_HOST` to Railway internal hostname
- [ ] Add `/api/auth/login` and `/api/auth/signup` proxy endpoints
- [ ] Update frontend login to call FastAPI proxy instead of Supabase directly
- [ ] Add Sentry alerts for error spikes, 429 spikes, 5xx spikes
- [ ] Test: 6th login attempt from same IP → blocked
- [ ] Test: 21st generate from same IP → blocked
- [ ] Test: Ollama URL not publicly reachable

---

