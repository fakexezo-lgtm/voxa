# Database Schema

## 1. Core Tables
- **`user_profiles`**: Extended user data (role, counts, subscription).
- **`posts`**: Generated content library.
- **`payments`**: Billing history and verification status.
- **`system_stats`**: Aggregated performance metrics.
- **`ai_cache`**: Generation idempotency and cost-saving storage.

## 2. Relationships
- `user_profiles.id` -> `auth.users.id` (1:1)
- `posts.user_id` -> `user_profiles.id` (1:N)
- `payments.user_id` -> `user_profiles.id` (1:N)

## 3. Data Integrity
- **RLS:** Row-Level Security enabled on all tables.
- **Policies:** User-owned access by default; Admin-read for analytics.
- **Atomic Operations:** Stored Procedures (RPC) for usage increments.
