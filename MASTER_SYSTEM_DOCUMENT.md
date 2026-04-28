# Penvox MASTER SYSTEM DOCUMENT
## Version 1.0 · Source of Truth for AI Agents

---

## 1. Product Summary
**Penvox** is an AI-powered content creation platform designed for speed and personalization. It allows users to generate high-quality social media posts for **LinkedIn, X (Twitter), and Reddit** using two main inputs:
- **Write Idea**: Direct text input/prompt.
- **YouTube Link**: Automated transcript extraction from videos.

The core goal is to provide a low-cost, high-stability content pipeline using a multi-provider AI fallback system.

---

## 2. Core Architecture
The app follows a modern full-stack serverless architecture:
- **Frontend**: React (Vite) + Tailwind CSS + GSAP for premium animations.
- **Backend**: Supabase (Auth, PostgreSQL, Storage).
- **Compute**: Supabase Edge Functions (Deno runtime).
- **AI Engine**: Multi-provider fallback loop (Google Gemini -> OpenRouter -> Groq).
- **External APIs**: Supadata (YouTube Transcripts).

### Request Flow
1. **Frontend**: User provides input and clicks "Generate".
2. **Auth**: App retrieves Supabase JWT (Access Token).
3. **Edge Function**: Frontend calls `generate-post` edge function.
4. **Data Prep**: 
    - If YouTube: Extract `videoId`, fetch transcript from Supadata or Cache.
    - If Idea: Use raw text.
5. **AI Loop**: Function tries providers in sequence until one succeeds.
6. **Response**: JSON returned to frontend; usage logged; output cached.

---

## 3. Non-Breakable Flows (CRITICAL)
These flows have been hardened and must **NEVER** be changed without extreme caution.

### 3.1 Auth Lifecycle (`AuthContext.jsx`)
- **Rule**: `onAuthStateChange` listener must **NOT** be `async`.
- **Reason**: Using `async/await` inside the auth listener causes race conditions and "auth deadlocks" on page reload, making the session inconsistent.
- **Fix**: Use a synchronous callback that calls a separate non-awaited `fetchProfile` function.

### 3.2 YouTube ID Extraction
- **Rule**: Backend must handle both full URLs and raw 11-char IDs.
- **Reason**: Users paste various formats (shorts, mobile links, etc.). 
- **Logic**: Use Regex for URL extraction; fallback to direct 11-char trust if Regex fails.

### 3.3 AI Provider Fallback Loop
- **Sequence**: `Gemini 2.5 Flash Lite` -> `Gemini 2.5 Flash` -> `Mistral Small (OpenRouter)` -> `Llama 3 8B (Groq)`.
- **Rule**: Always try providers in this exact order to minimize cost (Flash Lite is priority).

---

## 4. Feature Logic

### 4.1 Post Generation
- **States**: `idea` vs `youtube` tabs.
- **Options**: Tone selection, Emoji toggle, Character count limit.
- **UX**: GSAP-animated bars react to generation state; progress bar holds at 95% until response arrives.

### 4.2 Library & Persistence
- **Fetch**: Runs on `user.id` stability.
- **Realtime**: Uses Supabase `postgres_changes` to sync library across tabs/devices.
- **Local Cache**: Last generated post is saved to `localStorage` to survive accidental reloads.

### 4.3 Image Management
- **Default**: Posts generate with a default preview image.
- **Upload**: Users can upload custom images to `post-images` bucket in Supabase.
- **Reference**: `image_url` in the `posts` table stores the public URL.

---

## 5. AI Integration Rules
- **Prompt Structure**: Strict instruction to return **EXACT JSON**: `{"linkedin":"","twitter":"","reddit":""}`.
- **Cleanup**: Edge function strips markdown blocks (````json ... ````) before parsing.
- **Retry Logic**: Max 2 retries per provider; 20-second timeout.
- **Bypass**: Admin user (`hamzabukhari07@gmail.com`) ignores all usage limits and cooldowns.

---

## 6. Backend Structure (Supabase)

### Tables
- `user_profiles`: Stores role (`free`, `pro`, `admin`), usage counts, and reset timestamps.
- `posts`: Generated content, associated user ID, and image URLs.
- `youtube_transcripts`: Cache for expensive Supadata API calls (keyed by `video_id`).
- `ai_cache`: Caches AI outputs based on prompt hash to save costs.
- `usage_logs`: Audit trail for every generation request (IP, user, model, success).

### Edge Functions
- `generate-post`: The "Brain". Handles validation, transcript fetching, and AI orchestration.

---

## 7. Data Flow Step-by-Step
1. `inputText` (URL/Idea) + `tone` + `emoji` -> `POST` to Edge Function.
2. Edge Function verifies `Authorization` header against `supabase.auth`.
3. Checks `user_profiles` for daily/monthly limits.
4. (If YouTube) Checks `youtube_transcripts` for cache.
5. (If AI) Checks `ai_cache` for previous identical prompt.
6. Calls AI Provider.
7. Updates `usage_logs` and `user_profiles` (usage increments).
8. Returns Result.

---

## 8. Constraints and Rules for AI Agents
- **ALWAYS** use functional updates for state: `setSavedPosts(prev => ...)` to avoid stale closures.
- **NEVER** use `alert()` for errors; use `setErrorMsg()` or a toast UI.
- **ALWAYS** log debug info with `[Penvox Debug]` prefix for easy filtering.
- **STRICTLY** follow the 20-second timeout for AI calls.

---

## 9. Folder Structure & Roles
- `/src/context/AuthContext.jsx`: Global auth state and profile management.
- `/src/pages/AIPostGenerator.jsx`: Main application logic and UI.
- `/supabase/functions/generate-post/index.ts`: Backend logic and AI fallback loop.
- `/public/`: Static assets like default preview images.
- `/src/utils/supabase.js`: Supabase client initialization.

---

## 10. Missing or Risky Areas
- **Supadata Reliability**: YouTube transcription service can be restricted by regional IP blocks. UI handles this with a fallback message.
- **Model Versions**: Gemini versions (like `2.5-flash-lite`) are experimental and names might change; check Google AI Studio docs if calls fail.
- **Image Deletion**: When a post is deleted from the library, the associated image in Storage is currently **NOT** automatically deleted (potential storage leak).

---
**MASTER DOCUMENT END**
