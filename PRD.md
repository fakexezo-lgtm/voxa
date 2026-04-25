# AI Post Generator — Product Requirements Document
### Version 1.0 · MVP

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Confirmed Tech Stack](#2-confirmed-tech-stack)
3. [Design System Reference](#3-design-system-reference)
4. [Information Architecture](#4-information-architecture)
5. [Landing Page](#5-landing-page)
6. [Authentication Flows](#6-authentication-flows)
7. [Onboarding Flow](#7-onboarding-flow)
8. [Main App — Post Generator](#8-main-app--post-generator)
9. [Library Screen](#9-library-screen)
10. [Component Specifications](#10-component-specifications)
11. [API Route Architecture](#11-api-route-architecture)
12. [States & Error Handling](#12-states--error-handling)
13. [Workflow Architecture](#13-workflow-architecture)
14. [Accessibility & Performance](#14-accessibility--performance)
15. [MVP Scope & Out-of-Scope](#15-mvp-scope--out-of-scope)

---

## 1. Product Vision

**AI Post Generator** is a focused content creation tool that transforms raw ideas and YouTube video links into publication-ready social media posts for LinkedIn, X (Twitter), and Reddit. The product's core promise is speed + personalization: users provide minimal input and receive a post that sounds like them, for their specific niche and audience.

### Core Value Proposition

- Eliminate the blank-page problem for social media creators
- Leverage existing content (videos, ideas, notes) as raw material
- Personalize every post to the user's voice and context
- Operate across the three platforms where professional creators have the most impact

### Design Philosophy

The product UI follows a **dark glass-first aesthetic** — atmospheric, motion-rich, and interface-led. Every surface reads as glass. Motion is controlled and purposeful, not decorative. The experience should feel premium and focused, like a tool a serious creator would pay for.

---

## 2. Confirmed Tech Stack

### Frontend
| Layer | Technology | Rationale |
|---|---|---|
| Framework | React + Vite | Fast dev builds, modern DX, Vite HMR |
| Styling | Tailwind CSS v3 | Utility-first matches design token system |
| Animation | GSAP + ScrollTrigger | Required for masked reveals, scroll choreography |
| Icons | Solar (via Iconify) | Linear style, matches design language |
| Fonts | Inter (Google Fonts) | Design system specification |
| State | Zustand | Lightweight global state (user context, posts) |
| Routing | React Router v6 | Client-side SPA routing |

### Backend
| Layer | Technology | Rationale |
|---|---|---|
| API | Next.js API Routes | Serverless, easy Vercel deploy, co-located with frontend |
| Runtime | Node.js (Vercel Edge/Node) | Compatible with all chosen SDKs |

> **Architecture note:** Use Next.js for the API layer but Vite for the frontend dev environment. At deploy time, Vite output is served statically on Vercel alongside the Next.js API routes. Alternatively — and more simply — use Vite + React SPA hosted on Vercel static, with API routes as separate Vercel Serverless Functions under `/api`. This avoids the Vite/Next.js config conflict.

**Recommended simplification:** Single Vite + React project. All server logic lives in `/api/*.js` Vercel Serverless Functions. This is the cleanest MVP architecture.

### Data & Services
| Layer | Technology | Notes |
|---|---|---|
| Database | Supabase (PostgreSQL) | Users, posts, user profiles |
| Auth | Supabase Auth | Email/password + Google OAuth |
| Storage | Supabase Storage | Optional: store generated images |
| AI | Google Gemini 1.5 Flash | Fast, cost-effective, generous free tier |
| Video Processing | Supadata API | YouTube transcript extraction |
| Hosting | Vercel (Hobby/Free) | Auto-deploy from GitHub, edge CDN |

### Environment Variable Strategy
All API keys (`GEMINI_API_KEY`, `SUPADATA_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) live exclusively in Vercel environment variables and are accessed only inside `/api` serverless functions. The client never receives any key.

---

## 3. Design System Reference

> This section documents the design system as derived from `DESIGN.md` and the final UI files. All screens must strictly follow this system.

### Color Palette

| Token | Value | Usage |
|---|---|---|
| Background | `#030303` | Page background |
| Surface | `#18181B` | Cards, panels, inputs |
| Surface Deep | `#0a0a0a` | Result card inner surface |
| Primary (Blue) | `#3B82F6` | CTAs, active states, accent glow |
| Tertiary (Purple) | `#7C3FFC` | Reserved for gradient accents |
| Text Primary | `#FFFFFF` | Headlines, active labels |
| Text Secondary | `#888888` | Body, placeholder, inactive labels |
| Border | `rgba(255,255,255,0.05–0.1)` | Surface borders |
| Glow | `rgba(59,130,246,0.2)` | Blur glow behind UI |

### Typography — Inter Only

| Style | Size | Weight | Line Height | Letter Spacing |
|---|---|---|---|---|
| `headline-lg` | 36px | 500 | 40px | -0.025em |
| `body-md` | 14px | 400 | 20px | — |
| `label-md` | 12px | 500 | 16px | — |
| `micro` | 10px | 500 | — | 0.1em uppercase |

### Surfaces & Elevation

All cards use a **gradient border shell pattern**:
- Outer wrapper: 1px padding, `rounded-3xl`, gradient from `white/10` to `transparent`
- Inner surface: `bg-[#18181B]/70`, `backdrop-blur-2xl`, `rounded-[23px]`
- Glow reinforcement: `box-shadow: rgba(255,255,255,0.5) 0px 0px 10px 0px`

Nav bar: `bg-[#030303]/80 backdrop-blur-xl border-white/5`

### Motion Spec

| Property | Value |
|---|---|
| Fast interaction | 150ms ease |
| Standard transition | 300ms ease |
| Reveal animation | 500–800ms power4.out |
| Stagger | 100ms per element |
| Scroll engine | GSAP ScrollTrigger |
| Hover pattern | Color + opacity change only |

### Spacing Scale (4px base)
`4px / 8px / 12px / 16px / 24px / 32px / 64px`

Card padding: `9px` (tight) / `14px` (comfortable)
Section padding: `32px` top/bottom

### Corner Radii
`12px` (controls) / `23px` (card inner) / `24px` (card outer / `rounded-3xl`) / `9999px` (pills)

### Iconography
Solar Linear icon set exclusively. Stroke-width: `1.5px`. Size: `16–24px`.

---

## 4. Information Architecture

```
/ (root)
├── / → Landing Page (public)
├── /login → Login Screen (public)
├── /signup → Signup Screen (public)
├── /onboarding → Onboarding (auth required, first-time only)
└── /app (auth required)
    ├── /app/generate → Post Generator (default view)
    └── /app/library → Saved Posts Library
```

### Route Guards
- `/app/*` redirects to `/login` if no active session
- `/onboarding` redirects to `/app/generate` if onboarding already complete (`profile.onboarded = true`)
- `/login`, `/signup` redirect to `/app/generate` if already authenticated

---

## 5. Landing Page

### Purpose
Convert visitors into signups. Communicate the product's value clearly, showcase the UI, and reduce friction to getting started.

### Page Structure

---

#### 5.1 — Navigation Bar (Sticky Top)

**Layout:** Full-width, sticky, `bg-[#030303]/80 backdrop-blur-xl`, bottom border `border-white/5`, height `56px`.

**Left:** App logo (32px circle, border `white/10`) + wordmark "PostGen" in `text-white text-sm font-medium`.

**Right:**
- "Log in" — ghost link, `text-[#888888] hover:text-white`, `text-sm`
- "Get Started Free" — filled pill button, `bg-white text-black text-sm font-medium px-4 py-2 rounded-full hover:scale-[1.02]`

**Scroll behavior:** At scroll > 20px, add `border-b border-white/5`. Below that, borderless.

---

#### 5.2 — Hero Section

**Background effects (fixed, full-page):**
- Animated V-bar background: vertical bars with sine-wave breathing animation (as coded in `AI-Post-Generator.jsx`), gradient `linear-gradient(to top, #020617 0%, #1e3a8a 22%, #ffffff 42%, #3b82f6 65%, transparent 95%)`, 40% opacity
- Blue radial glow: `bg-[#3B82F6]/20 blur-[120px]`, centered, `-translate-y-1/4`
- Grid frame: full-height vertical lines at max-width `5xl`, `border-white/5`, with 4px corner squares at `white/20`

**Content (centered, max-width `640px`):**

**Badge:** Small pill above headline — `bg-white/5 border border-white/10 rounded-full px-3 py-1 text-[10px] uppercase tracking-widest text-[#888888]` — text: "AI-Powered Social Content"

**Headline (GSAP masked reveal, staggered per word):**
```
Generate better posts
with AI
```
- Style: `text-4xl sm:text-5xl font-medium tracking-tight text-white leading-tight`
- "AI" word: `text-[#3B82F6]`
- Reveal animation: each word clips from `translateY(100%)` to `0` at page load, `stagger: 0.08s`, `power4.out`

**Subheadline (fades in after headline):**
```
Transform your scattered ideas and YouTube videos into
engaging LinkedIn, X, and Reddit posts — in seconds.
```
- Style: `text-sm text-[#888888] text-center max-w-sm opacity-0` → animates to `opacity-1`

**CTA Group (fades in last):**
- Primary: "Start for Free" — `bg-white text-black px-6 py-3 rounded-full text-sm font-medium hover:scale-[1.02] transition-transform` + `box-shadow: 0 0 24px rgba(255,255,255,0.15)`
- Secondary: "See how it works →" — `text-[#888888] hover:text-white text-sm transition-colors`

**Social proof line:** `text-[10px] text-[#888888] mt-4` — "No credit card required · Free to start"

---

#### 5.3 — App Preview (Hero Below)

**Purpose:** Show the product UI in context. This is the highest-converting section.

**Implementation:** Render the actual app UI component (the generator card) inside a mock browser frame, slightly scaled down (`scale-90`), with a `pointer-events-none` overlay.

**Frame:** Rounded `24px` outer shell with gradient border. Inside: mock browser chrome (3 dots + URL bar with "app.postgen.io") in `bg-[#18181B] border-b border-white/5`. Below: live app card embed.

**Entry animation:** `translateY(40px) opacity-0` → `translateY(0) opacity-1` on ScrollTrigger, `duration: 0.8`.

**Glow accent:** Beneath the frame, add a diffused `bg-[#3B82F6]/15 blur-[80px]` circle for depth.

---

#### 5.4 — How It Works Section

**Headline:** "Three steps to a great post"

**Layout:** 3-column grid on desktop, stacked on mobile. Each step uses a glass card (gradient border shell).

**Step cards:**

| Step | Icon | Title | Body |
|---|---|---|---|
| 1 | `solar:lightbulb-linear` | Write your idea | "Drop your rough thought or paste a YouTube link. Raw and unpolished is fine." |
| 2 | `solar:settings-minimalistic-linear` | Configure the post | "Pick the platform, tone, length, and emoji preference. Takes 5 seconds." |
| 3 | `solar:magic-stick-3-linear` | Copy and post | "AI generates a tailored post. Copy it, regenerate, or save to your library." |

**Card anatomy:**
- Icon: 40px circle `bg-[#3B82F6]/10 border border-[#3B82F6]/20` with Solar icon in `text-[#3B82F6]`
- Step number: `text-[10px] uppercase tracking-widest text-[#888888]` "Step 01"
- Title: `text-white text-base font-medium`
- Body: `text-[#888888] text-sm leading-relaxed`

**Connector lines:** Between cards on desktop, thin dashed line `border-t border-dashed border-white/10 mt-5` at the icon level.

---

#### 5.5 — Platform Support Section

**Headline:** "Posts built for every platform"

**Layout:** 3 cards side by side, each representing one platform.

| Platform | Icon | Accent Color | Copy |
|---|---|---|---|
| LinkedIn | `solar:user-circle-linear` | `#0A66C2` | "Professional hooks, structured insights, thought leadership." |
| X (Twitter) | `solar:letter-linear` | `#888888` | "Punchy takes, threads, concise but impactful." |
| Reddit | `solar:ghost-linear` | `#FF4500` | "Community-first tone, niche-specific, no sales language." |

Each card: gradient border shell, glass surface. Platform icon in colored circle. Platform name in `text-white text-sm font-medium`. Body in `text-[#888888] text-xs`.

---

#### 5.6 — Social Proof / Testimonials

**Layout:** 2-column masonry grid (desktop), single column (mobile). 4 quote cards total.

**Card design:** Glass surface, gradient border, no author photos (avatars are colored initials circles). Each includes: quote text in `text-sm text-white/90`, name in `text-[#888888] text-xs`, platform badge pill.

**Sample quotes (placeholder until real):**
- "I went from 2 posts a month to daily. The YouTube-to-post feature is insane." — @marketsthoughts
- "Finally a tool that doesn't sound like a bot wrote it." — @designwithsara
- "Saved me an hour every morning. Just paste the idea and go." — @founderstack
- "The LinkedIn posts it generates actually get engagement. Wild." — @techwriterdave

---

#### 5.7 — Final CTA Section

**Content:**
- Eyebrow: `text-[10px] uppercase tracking-widest text-[#888888]` "Get started today"
- Headline: `text-3xl font-medium text-white tracking-tight` "Stop overthinking. Start posting."
- Body: `text-sm text-[#888888]` "One tool. Three platforms. Zero blank pages."
- Button: Same primary CTA as hero — "Create Your First Post"

**Background:** The V-bar animation should be visible through this section as well, since it is fixed.

---

#### 5.8 — Footer

**Layout:** 2 rows. Top row: logo + tagline on left, nav links on right. Bottom row: copyright left, policy links right.

**Links:** Privacy Policy · Terms of Service · Contact

**Styling:** `border-t border-white/5`, padding `32px`, text `text-[#888888] text-xs`.

---

## 6. Authentication Flows

### Design Principle
Auth screens must maintain the same dark glass aesthetic as the landing page. The background V-bar animation and blue glow persist. The auth card sits centered on the page.

### Auth Card Shell
- Max width: `400px`
- Gradient border shell (same as app cards)
- Glass surface: `bg-[#18181B]/70 backdrop-blur-2xl rounded-[23px] p-8`
- Above card: App logo `32px` + app name

---

### 6.1 — Signup Screen (`/signup`)

**Form fields:**
1. Full Name — `text-white bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm placeholder-[#888888]`
2. Email
3. Password (min 8 chars)
4. Confirm Password

**Validation (inline, real-time):**
- Name: required
- Email: valid format
- Password: min 8 chars, show strength bar (3 segments: red → yellow → green using `bg-red-500`, `bg-yellow-400`, `bg-[#3B82F6]`)
- Confirm password: must match, show checkmark icon when matching

**Primary action:** "Create Account" — full-width `bg-white text-black rounded-full py-3 text-sm font-medium`

**Loading state:** Button collapses to spinner + "Creating account…" text, `bg-[#18181B] border border-white/10 text-white`

**Divider:** `or continue with` in `text-[#888888] text-xs`

**OAuth button:** "Continue with Google" — `bg-[#18181B] border border-white/10 text-white text-sm rounded-full py-3` + Google SVG logo

**Footer link:** "Already have an account? Log in →" — `text-[#888888] text-xs hover:text-white`

**Success:** Supabase sends confirmation email. Show inline success state: checkmark animation, text "Check your inbox — we sent you a link to confirm your email." No redirect yet.

---

### 6.2 — Login Screen (`/login`)

**Form fields:**
1. Email
2. Password + "Forgot password?" link aligned right, `text-[#3B82F6] text-xs hover:underline`

**Primary action:** "Log In" (same styling as signup CTA)

**OAuth button:** Same as signup

**Footer link:** "Don't have an account? Sign up →"

**Success:** Supabase session created. Check `profile.onboarded`:
- `false` or `null` → redirect `/onboarding`
- `true` → redirect `/app/generate`

---

### 6.3 — Forgot Password (`/forgot-password`)

**Accessible via:** "Forgot password?" link on login screen.

**Form:** Single email field.

**Action:** "Send Reset Link" button.

**Success state:** Email sent message with back-to-login link.

**Reset Password screen** (`/reset-password`, accessed via email link):
- Two fields: New Password + Confirm Password
- Password strength bar
- Action: "Update Password"
- Success: Auto-redirect to `/login` with success toast

---

## 7. Onboarding Flow

### Purpose
Collect the three personalization inputs that drive AI output quality: identity, niche, and target audience. This data is stored in `user_profiles` and attached to every AI request.

### Design
- Full-page layout matching auth screen dimensions
- Progress indicator at top: 3 steps, pill-style, `bg-[#3B82F6]` fills from left as user advances
- Glass card, same shell as auth

### Step 1 — Who Are You?

**Headline:** "Tell us about yourself"
**Subline:** "This helps us write posts that sound like you."

**Field:** Large textarea, `min-height: 80px`
**Placeholder:** "I'm a product designer who builds SaaS tools and shares insights about design, systems thinking, and startup life."
**Label:** `text-[#888888] text-xs mb-2` "Describe yourself in a few sentences"

**Character guidance:** `text-[#888888] text-[10px]` at bottom right: "50–200 chars works best"

**CTA:** "Next →" pill button (right-aligned)

---

### Step 2 — Your Niche

**Headline:** "What's your niche?"
**Subline:** "Your content's primary topic or industry."

**Preset chips (selectable pills):**
Rows of `rounded-full px-3 py-1.5 border border-white/10 text-xs text-[#888888]` chips. Selected state: `bg-[#3B82F6]/10 border-[#3B82F6]/30 text-white`.

Suggested niches: SaaS · Design · Marketing · Startups · AI/Tech · Finance · Fitness · Personal Development · Writing · Web Dev · Creator Economy · Leadership

**Custom input:** Below chips, a small text input: "Or type your own niche…"

**CTA:** "Next →" (activates after selection)

---

### Step 3 — Your Target Audience

**Headline:** "Who do you write for?"
**Subline:** "Describe the people who follow you or who you want to reach."

**Field:** Single-line input
**Placeholder:** "Early-stage founders, product managers at B2B SaaS companies"

**Helper text below:** `text-[#888888] text-xs` "Be specific — this directly affects post tone and vocabulary."

**CTA:** "Finish Setup" — primary white button

**Action:** PATCH `/api/profile` with `{ identity, niche, audience, onboarded: true }`. On success: redirect to `/app/generate`.

---

## 8. Main App — Post Generator

### Shell Layout

**Left sidebar (desktop, fixed):**
- Width: `80px` (`sm:w-20`)
- Background: `bg-[#030303]/80 backdrop-blur-xl`
- Right border: `border-r border-white/5`
- Icon buttons: 40px circles

**Bottom nav (mobile, fixed):**
- Height: `64px`
- Top border: `border-t border-white/5`
- Same icons as sidebar

**Nav items (in order):**
1. Home (`solar:home-2-linear`) → `/app/generate` (currently active)
2. Create (`solar:pen-new-square-linear`) → `/app/generate` — **Active state:** `bg-[#18181B] border border-white/10 rounded-xl` + blue glow `bg-[#3B82F6]/10 blur-md`
3. Library (`solar:folder-with-files-linear`) → `/app/library`

**Main content:**
- Left margin: `sm:ml-20`
- Max width: `640px`, centered
- Padding: `px-4 pb-24 sm:pb-12 pt-12 sm:pt-20`
- Background effects: same V-bar + blue glow as landing page

---

### 8.1 — Header Section

**App logo:** 48px circle with border `white/10`, user's profile image (from Supabase Auth) or placeholder. Hover: fade overlay disappears.

**Headline (GSAP masked reveal, triggered on mount):**
```
Generate better posts with AI
```
- "AI" in `text-[#3B82F6]`
- Animation: each word `translateY(100% → 0)`, stagger `0.1s`, `power4.out`, `duration: 0.8`

**Subheadline:** "Transform your scattered ideas into engaging social media content instantly." — fades in after headline completes.

---

### 8.2 — Mode Toggle

**Style:** Full-width on mobile, auto-width on desktop, `rounded-full bg-[#18181B]/50 backdrop-blur-md border border-white/5 p-1`

**Two tabs:**
- "Write Idea" (`tab-idea`)
- "YouTube Link" (`tab-youtube`)

**Indicator:** Animated pill `bg-white/10 rounded-full`, slides via `transform: translateX()` on tab switch, `duration: 300ms ease-out`.

**Active tab:** `text-white text-xs font-medium`
**Inactive tab:** `text-[#888888] hover:text-white text-xs font-medium`

---

### 8.3 — Input Card

**Shell:** Gradient border shell `rounded-3xl p-[1px]`. The gradient intensifies on hover (`opacity-40 → opacity-80`, `duration: 500ms`).

**Inner surface:** `bg-[#18181B]/70 backdrop-blur-2xl rounded-[23px]`

**Idea Mode (textarea):**
- `min-height: 140px`, no resize, transparent background
- `text-white text-sm placeholder-[#888888]`
- Placeholder: "Write your idea or thoughts…"
- Character counter bottom-right: `text-[10px] text-[#888888]` (appears after 20 chars)

**YouTube Mode (input):**
- Fixed height `140px` container, flex centered
- Input: `bg-black/20 border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm`
- Left icon: `solar:link-linear` in `text-[#888888]` absolutely positioned
- Focus state: `border-white/20`
- Validation: Detect YouTube URL format on blur; show `solar:check-circle-linear` in `text-[#3B82F6]` or `solar:close-circle-linear` in `text-red-400`

**Controls Panel** (`bg-black/20 border-t border-white/5 px-4 py-3`):

Horizontally scrollable on mobile (`overflow-x-auto`, scrollbar hidden).

**Platform Selector (icon pill group):**
- Container: `bg-[#18181B] rounded-full p-1 border border-white/5`
- 3 icon buttons (LinkedIn, X, Reddit), `w-7 h-7 rounded-full`
- Active: `bg-white/10 text-white`
- Inactive: `text-[#888888] hover:text-white`
- Tooltip on hover: platform name `text-[10px]` in small pop-up above icon

**Dividers between controls:** `w-px h-4 bg-white/5`

**Tone Dropdown:**
- Current value displayed with `solar:alt-arrow-down-linear`
- Options: Professional · Casual · Witty · Inspirational · Educational · Controversial
- Dropdown style: glass card `bg-[#18181B] border border-white/10 rounded-2xl p-1`, each option `px-3 py-2 text-xs rounded-xl hover:bg-white/5 text-[#888888] hover:text-white`
- Opens upward (avoid clipping at bottom of card)

**Length Slider:**
- Labels: "Short" and (implied) "Long" — only "Short" shown
- Track: `h-1 bg-white/10 rounded-full`
- Fill: `bg-[#3B82F6]` left portion
- Thumb: `w-3 h-3 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]`
- Three positions (Short / Medium / Long) — snapping behavior
- Current label updates dynamically next to or below slider

**Emoji Toggle:**
- Toggle switch: `w-7 h-4 rounded-full`
- On state: `bg-[#3B82F6]`, thumb `bg-white` at right
- Off state: `bg-white/10`, thumb `bg-[#888888]` at left
- Thumb transition: `transform translateX`, `duration: 150ms`

---

### 8.4 — Generate Button

**Container:** `w-full h-12 relative flex justify-center items-center`

**Idle state:**
- Full-width `bg-white text-black text-sm font-medium rounded-full`
- Left icon: `solar:magic-stick-3-linear` `width: 18`
- Text: "Generate Post"
- Glow: `box-shadow: 0 0 24px rgba(255,255,255,0.15)`
- Hover: `scale-[1.02]`, `duration: 300ms`

**Loading state (swaps in place, animated opacity cross-fade `300ms`):**
- `bg-[#18181B]/80 backdrop-blur-md border border-white/10 rounded-full text-white text-sm`
- Left: `solar:spinner-linear` `text-[#3B82F6]` with `animate-spin`
- Text: "Generating…"

**Disabled state (no input):**
- Opacity `0.4`, cursor `not-allowed`

---

### 8.5 — Result Section

**Entry animation:** `translateY(16px) opacity-0` → `translateY(0) opacity-1`, `duration: 500ms ease-out`. Appears below the generate button.

**Section label:** `text-[10px] uppercase tracking-widest text-[#888888] mb-3 ml-2 font-medium` — "Result"

**Result Card Shell:** Gradient border `rounded-3xl p-[1px]`, inner: `bg-[#0a0a0a]/90 backdrop-blur-xl rounded-[23px] border border-white/5 p-5 sm:p-6`

**Post Header (user identity row):**
- User avatar: `w-10 h-10 rounded-full object-cover grayscale opacity-90 border border-white/10` (from Supabase Auth or onboarding data)
- Name: `text-sm font-medium text-white` + `solar:verified-check-circle-linear` `text-[#3B82F6]` (decorative)
- Handle: `@username text-xs text-[#888888]`
- Menu icon: `solar:menu-dots-bold` `text-[#888888] ml-auto`

**Post Content:**
- `text-sm text-gray-200 leading-relaxed whitespace-pre-wrap`
- Text streams in character by character if streaming API response is used, or fades in as a block

**Platform Engagement Footer (decorative mock):**
- Comment, retweet, like, views — `text-xs text-[#888888]` with hover color changes
- Icons: `solar:chat-round-linear`, `solar:round-transfer-horizontal-linear`, `solar:heart-linear`, `solar:chart-linear`

**Action Button Row** (`flex items-center gap-2 justify-end mt-4`):

| Button | Icon | Style |
|---|---|---|
| Regenerate | `solar:refresh-linear` | Ghost — `bg-[#18181B] border border-white/5 text-[#888888] hover:text-white hover:bg-white/5 rounded-full px-4 py-2 text-xs` |
| Save | `solar:bookmark-linear` | Ghost (same style) — changes to `solar:bookmark-bold text-[#3B82F6]` when saved |
| Copy | `solar:copy-linear` | Elevated — `bg-white/10 border border-white/10 text-white hover:bg-white/20 rounded-full px-4 py-2 text-xs` |

**Copy feedback:** Icon swaps to `solar:check-linear text-[#3B82F6]` for 1.5 seconds, then resets.
**Save feedback:** Bookmark icon fills and turns blue. Cannot unsave from this view.

---

## 9. Library Screen

### Route: `/app/library`

### Header
- Same masked-reveal title pattern: "Your Post Library"
- Subline: "All your saved posts in one place."
- Post count badge: `bg-[#18181B] border border-white/10 rounded-full px-3 py-1 text-xs text-[#888888]` — "12 posts"

### Filter Bar
Horizontally scrollable pill filters: All · LinkedIn · X · Reddit · From Idea · From YouTube

Filter pill style: `rounded-full px-3 py-1.5 border border-white/10 text-xs text-[#888888]`
Active filter: `bg-[#3B82F6]/10 border-[#3B82F6]/30 text-white`

### Post Cards Grid

Layout: Single column, `gap-4`, `max-width: 640px`, `pb-24`

**Post card anatomy** (same gradient border shell):

**Top row:**
- Platform icon pill: `bg-[#18181B] border border-white/10 rounded-full px-2 py-1 flex items-center gap-1 text-[10px] text-[#888888]`
- Source badge: "Idea" or "YouTube" `text-[10px] text-[#888888]`
- Date: `text-[10px] text-[#888888] ml-auto` — "Jan 15, 2025"

**Post preview text:**
- `text-sm text-white/90 leading-relaxed line-clamp-4`
- Full text hidden, clamped to 4 lines

**Bottom row actions:**
- "Copy" — ghost with copy icon
- "Delete" — ghost, `text-[#888888] hover:text-red-400` with `solar:trash-bin-linear` — triggers confirmation modal
- "Expand" — `solar:arrow-right-up-linear` text button to open full post in modal or slide-over

### Empty State

When no posts saved:
- Centered in page: `solar:folder-with-files-linear` icon, `text-[#888888]` large
- Text: "No posts saved yet." in `text-white text-base font-medium`
- Subtext: "Generate a post and save it to see it here." `text-[#888888] text-sm`
- Link button → `/app/generate`

### Delete Confirmation Modal

Glass modal overlay:
- Backdrop: `fixed inset-0 bg-black/60 backdrop-blur-sm z-50`
- Card: centered, `max-width: 360px`, gradient border shell, `rounded-2xl p-6`
- Headline: `text-white text-base font-medium` "Delete this post?"
- Body: `text-[#888888] text-sm` "This can't be undone."
- Actions: "Cancel" (ghost) + "Delete" (`bg-red-500/80 text-white border border-red-500/50 rounded-full px-4 py-2 text-xs`)

---

## 10. Component Specifications

### Toast Notifications

Position: `fixed bottom-6 right-6 z-50`, stacked vertically.
Style: `bg-[#18181B] border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3 backdrop-blur-xl`
Icon: Left-aligned Solar icon, colored by type:
- Success: `solar:check-circle-linear text-[#3B82F6]`
- Error: `solar:close-circle-linear text-red-400`
- Info: `solar:info-circle-linear text-[#888888]`

Text: `text-sm text-white`
Duration: 3 seconds, then fade out `opacity-0 translateY(8px) duration-300`

### Input Field (standard)

```
bg-black/20
border border-white/5
rounded-xl
px-4 py-3
text-sm text-white
placeholder-[#888888]
outline-none
focus:border-white/20 transition-colors
```

### Glass Modal

```
fixed inset-0
bg-black/60 backdrop-blur-sm
z-50 flex items-center justify-center px-4
```

Inner card: Gradient border shell, `rounded-2xl`, `p-6`, `max-w-sm w-full`

---

## 11. API Route Architecture

All routes are Vercel Serverless Functions in `/api/`.

### Authentication middleware
Each protected route verifies the Supabase JWT from the `Authorization: Bearer <token>` header using `supabase.auth.getUser(token)`.

---

### POST `/api/generate`

**Purpose:** Generate a social media post from idea or YouTube video.

**Request body:**
```json
{
  "mode": "idea" | "youtube",
  "content": "string (idea text or YouTube URL)",
  "platform": "linkedin" | "twitter" | "reddit",
  "tone": "professional" | "casual" | "witty" | "inspirational" | "educational",
  "length": "short" | "medium" | "long",
  "emojis": true | false
}
```

**Server logic:**

For `mode: "idea"`:
1. Fetch user profile from Supabase (`identity`, `niche`, `audience`)
2. Build prompt with idea + user context + platform rules + tone/length/emoji constraints
3. Call Gemini API
4. Return generated text

For `mode: "youtube"`:
1. Validate YouTube URL
2. Call Supadata API to extract transcript
3. Clean and truncate transcript (max ~2000 tokens)
4. Summarize key points (optional Gemini pre-pass or include in main prompt)
5. Fetch user profile
6. Build prompt with transcript summary + user context + platform rules
7. Call Gemini API
8. Return generated text

**Response:**
```json
{ "post": "string", "platform": "string" }
```

**Error responses:** `400` (invalid input) · `422` (invalid URL / transcript not available) · `500` (AI error)

---

### POST `/api/posts`

**Purpose:** Save a post to the library.

**Request body:**
```json
{
  "content": "string",
  "platform": "string",
  "source_type": "idea" | "youtube",
  "video_url": "string | null"
}
```

**Action:** INSERT into `posts` table with `user_id` from JWT.

**Response:** `{ "id": "uuid" }`

---

### GET `/api/posts`

**Purpose:** Fetch user's saved posts.

**Query params:** `?platform=linkedin` (optional filter)

**Action:** SELECT from `posts` WHERE `user_id = auth.uid()` ORDER BY `created_at DESC`

**Response:** `{ "posts": [...] }`

---

### DELETE `/api/posts/:id`

**Purpose:** Delete a post.

**Action:** DELETE from `posts` WHERE `id = :id` AND `user_id = auth.uid()` (row-level security enforced)

**Response:** `204 No Content`

---

### GET/PATCH `/api/profile`

**GET:** Returns `{ identity, niche, audience, onboarded }`

**PATCH:** Updates profile fields. Used during onboarding.

---

### Supabase Schema

**Table: `user_profiles`**
```sql
id          uuid references auth.users PRIMARY KEY
identity    text
niche       text
audience    text
onboarded   boolean DEFAULT false
created_at  timestamptz DEFAULT now()
```

**Table: `posts`**
```sql
id          uuid DEFAULT gen_random_uuid() PRIMARY KEY
user_id     uuid references auth.users NOT NULL
content     text NOT NULL
platform    text NOT NULL
source_type text NOT NULL
video_url   text
created_at  timestamptz DEFAULT now()
```

**Row Level Security:** Enable RLS on both tables. Policy: users can only read/write their own rows.

---

### Gemini Prompt Architecture

**System context injected into every request:**
```
You are a social media content writer.

User context:
- Identity: {identity}
- Niche: {niche}
- Target audience: {audience}

Platform: {platform}
Tone: {tone}
Length: {length} ({short: under 100 words | medium: 100-200 words | long: 200-300 words})
Emojis: {yes/no}

Platform rules:
- LinkedIn: Professional hooks, use line breaks generously, end with a question or CTA
- X/Twitter: Punchy, under 280 chars (or thread format), no corporate language
- Reddit: Community-first, no self-promotion language, conversational

Output ONLY the post content. No preamble, no explanation, no quotation marks around the post.
```

---

## 12. States & Error Handling

### Generator Screen States

| State | UI Behavior |
|---|---|
| Idle | Textarea/input focused, button enabled if content present |
| Typing | Character counter appears, border glow increases |
| Loading | Generate button → loading state, no result visible |
| Generated | Result section animates in below button |
| Regenerating | Result card shows subtle pulse overlay, new content replaces |
| Saved | Bookmark icon fills blue, toast: "Post saved to library" |
| Copied | Copy icon → check icon for 1.5s, toast: "Copied to clipboard" |
| Error | Toast with error message, button reverts to idle state |

### YouTube URL Errors

| Error | User Message |
|---|---|
| Invalid URL | "That doesn't look like a YouTube link." (inline below input) |
| Video has no transcript | "This video doesn't have transcripts available. Try another." |
| Transcript extraction failed | "Couldn't extract the transcript. Check the link and try again." |
| Video too long (>2 hrs) | "Videos over 2 hours aren't supported yet. Try a shorter one." |

### Network / AI Errors

- Gemini rate limit → "Too many requests. Wait a moment and try again."
- Gemini error → "AI generation failed. Please try again."
- Network offline → Banner at top: `bg-[#18181B] border border-white/5` "No internet connection."
- Session expired → Redirect to `/login` with toast: "Session expired. Please log in again."

---

## 13. Workflow Architecture

> Based on the workflow diagrams provided.

### 13.1 Manual Idea → Post

```
User writes idea
  → Selects platform, tone, length, emoji
    → Clicks "Generate"
      → POST /api/generate { mode: "idea", ... }
        → Server fetches user profile
          → Builds Gemini prompt
            → Calls Gemini API
              → Returns post text
                → UI: result section animates in
                  → User chooses:
                    ├─ Copy → clipboard, no backend
                    ├─ Save → POST /api/posts → toast
                    └─ Regenerate → repeat from "Calls Gemini API"
```

### 13.2 YouTube Link → Post

```
User pastes YouTube URL
  → URL validated client-side (regex)
    → Valid URL: green check icon
    → Invalid URL: red error icon + message
  → Clicks "Generate"
    → POST /api/generate { mode: "youtube", content: url, ... }
      → Server: Supadata API → transcript
        → Transcript missing → 422 error → UI error message
        → Transcript found → clean + summarize
          → Fetch user profile
            → Build Gemini prompt
              → Gemini API → post text
                → Return to UI
                  → (same copy/save/regenerate actions as idea flow)
```

### 13.3 Library Operations

```
GET /api/posts → Display library cards

User: Copy post → clipboard (client only)
User: Delete post
  → Confirmation modal
    → Confirmed: DELETE /api/posts/:id → remove card with fadeOut animation
    → Cancelled: close modal

(Library fetch: SAVE action in generator → POST /api/posts → update library if on that screen)
```

---

## 14. Accessibility & Performance

### Accessibility

- All interactive elements have `aria-label` where icon-only
- Focus ring: `focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#030303]`
- Modal: focus trap, `role="dialog"`, `aria-modal="true"`, close on `Escape`
- Mode toggle: `role="tablist"`, buttons have `role="tab"` and `aria-selected`
- Toast notifications: `role="status"` `aria-live="polite"`
- Reduced motion: `@media (prefers-reduced-motion: reduce)` disables GSAP animations and V-bar motion, keeps opacity-only transitions
- Color contrast: All text/background combinations meet WCAG AA minimum 4.5:1 ratio

### Performance

- Code-split by route: landing, auth, onboarding, app pages loaded separately
- GSAP and ScrollTrigger only imported in components that use them
- Background V-bar animation pauses via `document.hidden` API (Page Visibility)
- Gemini API calls are streamed where possible to reduce TTFB on generation
- Supabase queries use indexes on `user_id` and `created_at`
- All images use `loading="lazy"` and modern formats (WebP preferred)
- Vercel edge caching for static assets

---

## 15. MVP Scope & Out-of-Scope

### In Scope (MVP)

- Landing page with all sections listed in §5
- Email/password authentication + Google OAuth
- 3-step onboarding
- Idea → Post generation
- YouTube Link → Post generation
- Platform selection: LinkedIn, X, Reddit
- Tone, length, emoji controls
- Copy, Save, Regenerate post actions
- Post library: view, copy, delete
- User profile (identity, niche, audience)

### Out of Scope (Post-MVP)

- Analytics dashboard (engagement tracking)
- Scheduled publishing (direct to platform APIs)
- Collaboration / team workspaces
- Post templates or prompt history
- Browser extension
- Mobile native app
- Multiple language support
- Subscription / payments
- Advanced library search and tagging
- AI image generation alongside posts
- Bulk generation
- A/B variant generation (multiple post drafts at once)

### Backlog Candidates (Early V2)

- Variant generation: produce 2–3 variations of a post side by side
- Thread generation for X (multi-part posts)
- Post history (non-saved, recent generations)
- Quick re-edit: inline edit generated post before copying
- Analytics: track which posts were copied/published

---


for better understanding of UI 
read this skill.md file and design.md file


*Document version: 1.0 · Status: MVP Ready for Development*