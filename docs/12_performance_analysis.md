# Performance Analysis

## 1. Frontend Performance
- Optimized image loading.
- Efficient state updates (deduplicated auth calls).

## 2. API Latency
- Groq Cloud provides <500ms inference time.
- Vercel functions cold-start optimization.

## 3. Bottlenecks
- YouTube transcript fetching (depends on video length).
- High-concurrent DB requests (mitigated by RPC atomic updates).
