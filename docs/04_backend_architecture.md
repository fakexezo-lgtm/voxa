# Backend Architecture

## 1. Runtime Environment
- Node.js on Vercel Serverless Functions

## 2. API Structure
- Centralized entry points in `/api`
- Middleware-like utilities in `/api/lib` (CORS, Auth, Rate-limiting)

## 3. Integration Points
- **Groq SDK:** Handles AI inference requests.
- **Supabase Admin:** Used for managing user usage and global stats.
- **Transcript Libraries:** For YouTube processing.

## 4. Scaling Strategy
- Stateless functions allow for horizontal scaling via Vercel.
- Database scaling managed by Supabase (PostgreSQL).
