# AI Workflow

## 1. Engine
- **Groq Cloud API** (LLaMA 3 70B/8B models)

## 2. Prompting Pipeline
- **Template Injection:** Base prompts enriched with user input and platform-specific constraints.
- **Transcript Condensation:** Large video transcripts are pre-summarized before main generation.

## 3. Post-Processing
- Format cleaning (removing AI conversational artifacts).
- Char counting and truncation logic.

## 4. Idempotency & Caching
- Fingerprinting input to serve cached responses for identical requests.
