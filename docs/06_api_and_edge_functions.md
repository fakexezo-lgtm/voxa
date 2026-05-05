# API and Edge Functions

## 1. Generation Endpoints
- **`POST /api/generate`**: Main post creation logic (Idea or YouTube).
- **`GET /api/health`**: System status and connectivity check.

## 2. Administrative Endpoints
- **`GET /api/admin/stats`**: Fetch global system metrics.
- **`POST /api/payments/verify`**: Update payment statuses (Admin only).

## 3. Library & Utilities
- **`cors.js`**: Dynamic origin validation.
- **`rate-limit.js`**: Tier-based quota enforcement.
- **`transcript.js`**: Video-to-text extraction.
