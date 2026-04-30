# Penvox — PRD v4.1
### Zero-Budget · Real AI Output · Production-Ready · Security-First · Fallback-Safe
### "Real AI first. Smart fallback second. Never blank output."

---

## What Changed in v4.1

| Area | v4.0 Rule | v4.1 Rule |
|---|---|---|
| Groq failure | Return honest error, no fallback | Run template engine silently, label output as "template-assisted" |
| Transcript failure | Return 422 error | Run transcript fallback (key-phrase extraction from URL metadata) |
| Output on failure | Blank / error state | Always return something usable |
| Hook system | Embedded in prompt only | Separate hook library with 30+ hooks, injected by platform |
| Template library | Not present | 15–20 structured templates stored in Supabase |
| Fallback labeling | N/A | `source: "ai"` or `source: "template"` in response |

**Stack stays the same:** ✅ Groq ✅ Next.js API Routes ✅ Supabase

---

## Document Map

1. [What This Document Fixes](#1-what-this-document-fixes)
2. [Final Architecture Decision](#2-final-architecture-decision)
3. [Tech Stack — Free & Managed](#3-tech-stack--free--managed)
4. [Real AI Output — The Core Principle](#4-real-ai-output--the-core-principle)
5. [Groq Prompt Engineering — Human-Touch Output](#5-groq-prompt-engineering--human-touch-output)
6. [Template Fallback System](#6-template-fallback-system)
7. [Hook System](#7-hook-system)
8. [End-to-End Request Flow](#8-end-to-end-request-flow)
9. [Transcript Pipeline](#9-transcript-pipeline)
10. [Rate Limiting — Secure & Free](#10-rate-limiting--secure--free)
11. [Database Schema](#11-database-schema)
12. [Authentication & Security](#12-authentication--security)
13. [API Contract — All Routes](#13-api-contract--all-routes)
14. [Admin System](#14-admin-system)
15. [Payments Flow](#15-payments-flow)
16. [Edge Case Registry](#16-edge-case-registry)
17. [Frontend Responsibilities](#17-frontend-responsibilities)
18. [Deployment — Zero Cost Setup](#18-deployment--zero-cost-setup)
19. [Environment Variables](#19-environment-variables)
20. [Launch Checklist](#20-launch-checklist)
21. [Upgrade Path](#21-upgrade-path)

---

## 1. What This Document Fixes

### Problems in Previous Versions

| Version | Core Problem |
|---|---|
| v1.0 | Gemini + Supabase Edge Functions — expensive, 25s timeout, keys exposed |
| v2.0 | Ollama on Railway — free tier can't run 1.7GB models; server off at night |
| v3.0 | Template engine — produces dummy, repetitive, obviously-fake output |
| v4.0 | No fallback at all — Groq failure = blank output = bad user experience |

### What v4.1 Solves

**The new constraint:** Groq's free tier has quota limits. When the quota is exceeded or Groq is temporarily down, v4.0 showed an error. Users leave. That's churn.

**The solution:** A production-grade template fallback engine that:
- Runs automatically when Groq fails (quota exceeded, timeout, network error)
- Uses real NLP-style variable extraction — not dummy placeholders
- Draws from a library of 15–20 expert-crafted templates in Supabase
- Labels output honestly: `"source": "template"` so the frontend can show a subtle notice
- Never returns a blank response

**What does NOT change from v4.0:**
- Groq is still the primary engine, called first, every time
- Security model is identical (no keys in frontend, JWT-only auth)
- Supabase, Next.js API routes, and Vercel remain the full stack
- Rate limiting, admin, payments — all unchanged

### The Non-Negotiable Rules (Updated)

1. **AI first, always.** Groq is called before the template engine. Every time.
2. **No blank output.** If Groq fails, the template engine runs. The user gets something.
3. **Honest labeling.** Template output is labeled `source: "template"` in the API response. The frontend shows a subtle notice: "Generated with template assist — AI is temporarily busy."
4. **No logic in the frontend.** Rate limiting, auth checks, and role enforcement happen in API routes only.
5. **No API keys in client-side code.** Ever.
6. **No service role key in frontend.** Server-only.

---

## 2. Final Architecture Decision

```
Browser (Next.js — Vercel Free)
        |
        | HTTPS + JWT Bearer
        v
Next.js API Routes (Vercel Serverless — Free)
        |
        |── JWT verification (Supabase Admin SDK — server only)
        |── Rate limit check (DB-based count)
        |── Transcript extraction (youtube-transcript npm — free)
        |── AI generation (Groq API — free tier)  ← PRIMARY
        |       |
        |       └── ON FAILURE → Template Engine  ← FALLBACK
        |               |── Input Parser (extract topic, benefit, tone)
        |               |── Hook Selector (platform-aware hook library)
        |               |── Template Matcher (Supabase template library)
        |               └── Variable Injector → output post
        |── DB writes (Supabase service role — server only)
        |
        v
Supabase (Auth + PostgreSQL + Storage — Free)
Groq (LLM Inference — Free tier)
```

### Component Ownership

| Responsibility | Owned By | Never By |
|---|---|---|
| UI, routing, session | Next.js frontend | API routes |
| JWT verification | API routes (server) | Frontend code |
| Rate limiting | API routes (server) | Frontend, DB triggers |
| AI generation | API routes → Groq | Frontend, Supabase |
| Template fallback | API routes → Template Engine | Frontend |
| Transcript extraction | API routes | Frontend |
| Hook generation | Template Engine (server) | Frontend |
| DB reads/writes (posts, profiles) | API routes (service role) | Frontend directly |
| File uploads (payment proofs) | Frontend → Supabase Storage directly | API routes |
| Auth operations (login, signup) | Frontend → Supabase Auth | API routes |
| Admin checks | API routes (server) | Frontend code |

---

## 3. Tech Stack — Free & Managed

### Complete Stack

| Layer | Technology | Free Limit | Notes |
|---|---|---|---|
| Frontend + API | Next.js on Vercel | 100GB bandwidth, 100k function calls/mo | Both frontend and API in one project |
| Auth | Supabase Auth | 50,000 users | Email/password + Google OAuth |
| Database | Supabase PostgreSQL | 500MB, 2GB bandwidth | Also stores template library |
| Storage | Supabase Storage | 1GB | Payment proof images |
| AI | Groq API | 14,400 req/day (llama-3.1-8b-instant) | Real AI, primary engine |
| Fallback | Template Engine (in-process) | Unlimited | No external call, runs in same serverless function |
| Transcripts | `youtube-transcript` npm | Unlimited | No API key needed |

### Dependency List

```bash
npx create-next-app@latest penvox --typescript --tailwind --app

npm install @supabase/supabase-js
npm install @supabase/ssr
npm install youtube-transcript
npm install groq-sdk
npm install zustand
npm install zod
```

No new npm packages needed for the template fallback — it is pure TypeScript logic.

---

## 4. Real AI Output — The Core Principle

### AI is Always First

Groq's `llama-3.1-8b-instant` on the free tier:
- 6,000 tokens per minute (input + output)
- 14,400 requests per day
- Responses in ~300ms
- Output that genuinely reads like a human wrote it when prompted correctly

At 5 generations/day per free user, you can serve **2,880 free users** per day before hitting any limit.

### When the Fallback Activates

The template engine runs only when Groq fails. Groq failure conditions:

| Error | Groq HTTP Code | Template Engine Triggers? |
|---|---|---|
| Daily quota exceeded | 429 | ✅ Yes |
| Model temporarily unavailable | 503 | ✅ Yes |
| Request timeout (>10s) | timeout | ✅ Yes |
| Network error | — | ✅ Yes |
| Invalid response format | — | ✅ Yes |
| Bad API key | 401 | ❌ No — surface as config error |
| User input too short | 400 (Zod) | ❌ No — surface as validation error |

### Honest Output Labeling

```json
// Groq succeeded:
{
  "post": "...",
  "source": "ai",
  "platform": "linkedin"
}

// Template fallback used:
{
  "post": "...",
  "source": "template",
  "platform": "linkedin",
  "fallback_reason": "AI temporarily unavailable"
}
```

The frontend uses `source` to show a subtle inline notice when `source === "template"`:
> *"Generated with template assist — AI is temporarily busy. Try regenerating in a moment."*

This is honest without alarming users or causing churn.

---

## 5. Groq Prompt Engineering — Human-Touch Output

This is the most critical section. The quality of every post depends on the prompt.

### The Generation System Prompt

```
You are a social media content writer with deep expertise in [platform] content.

You write posts that sound exactly like a real person wrote them — not like AI, not like a marketing template, not like corporate copy. Natural, direct, human.

User context:
- Who they are: {identity}
- Their niche/topic area: {niche}
- Who they write for: {audience}

Platform: {platform}
Tone: {tone}
Length: {length_instruction}
Include emojis: {emoji_instruction}

PLATFORM RULES:
- LinkedIn: Start with a strong first line that makes someone stop scrolling. Use short paragraphs (1-2 lines). Add line breaks between thoughts. End with a specific question or clear call to action. NO hashtag spam — maximum 3 relevant hashtags.
- X (Twitter): Punchy and direct. Under 280 characters for a single tweet, OR write a 3-5 tweet thread if the idea needs more room (mark threads as 1/, 2/, etc.). No corporate language. No generic motivational phrases.
- Reddit: Sound like you're talking to the community, not at them. No self-promotion tone. Start with context or a question. Be conversational and specific. No hashtags.

QUALITY RULES:
- Write from the user's perspective and voice — they are the author
- Use specific details, not generic statements
- Avoid all of these phrases: "game-changer", "dive into", "In today's fast-paced world", "I'm excited to share", "transformative", "leverage"
- Never start with "I" on LinkedIn (the algorithm buries it)
- Make the first sentence earn the reader's attention

STRICT OUTPUT FORMAT:
- Output ONLY the post text
- No preamble ("Here's a post...")
- No explanation after
- No quotation marks around the post
- No markdown formatting unless the platform uses it
```

### Length Instructions (Inject Based on User Selection)

```typescript
const lengthInstructions = {
  short: "Keep it under 80 words. Every word must earn its place.",
  medium: "Aim for 100-180 words. Enough to make a real point, not enough to lose the reader.",
  long: "150-280 words. Tell a story or make a detailed argument. Use structure (line breaks, flow) to keep it readable."
}
```

### Emoji Instructions (Inject Based on Toggle)

```typescript
const emojiInstructions = {
  true: "Use 1-3 emojis naturally placed. Not at the end of every line. Where a human would actually use one.",
  false: "No emojis. Clean text only."
}
```

### YouTube Mode — Additional Context Prompt

When processing a YouTube transcript, inject this before the generation prompt:

```
Source material: The following is extracted from a YouTube video.

Key points from the video:
{extracted_key_points}

Your task: Write a {platform} post that captures the most valuable insight from this video as if the user watched it and is sharing what they learned. Do NOT summarize the whole video — pick the one most compelling point and write about that.
```

### Key Point Extraction (Server-Side, Rule-Based)

Before sending to Groq, extract key sentences from the transcript to fit within token limits:

```typescript
function extractKeyPoints(transcript: string, maxChars = 2000): string {
  const sentences = transcript.match(/[^.!?]+[.!?]+/g) || [];
  
  const scored = sentences.map(s => ({
    text: s.trim(),
    score: scoreRelevance(s)
  }));

  function scoreRelevance(sentence: string): number {
    let score = 0;
    if (/\d+/.test(sentence)) score += 2;
    if (/\b(learn|discover|found|realized|important|key|main|best|worst|never|always|secret)\b/i.test(sentence)) score += 2;
    const words = sentence.split(' ').length;
    if (words > 8 && words < 40) score += 1;
    if (/\b(um|uh|like|you know|basically|literally)\b/i.test(sentence)) score -= 2;
    return score;
  }

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(s => s.text)
    .join(' ');

  return top.slice(0, maxChars);
}
```

---

## 6. Template Fallback System

This is the new section in v4.1. The template engine runs only when Groq fails. It is entirely server-side, entirely in-process (no extra API calls), and draws from a Supabase-stored template library.

### Architecture Overview

```
Groq fails
    │
    ▼
Input Parser
    │   extracts: topic, benefit, reason, tone, platform
    ▼
Hook Selector
    │   picks 1 hook from platform-aware hook library
    ▼
Template Matcher
    │   fetches matching template from Supabase by (platform, tone, type)
    ▼
Variable Injector
    │   fills {topic}, {benefit}, {reason}, {hook}, {cta} placeholders
    ▼
Variation Engine
    │   applies synonym swaps + optional line shuffling
    ▼
Post Output  (labeled source: "template")
```

### Step 1: Input Parser

The parser extracts structured variables from the user's raw input text. This is pure TypeScript — no external library needed.

```typescript
// /lib/template-engine/input-parser.ts

export interface ParsedInput {
  topic: string;
  benefit: string;
  reason: string;
  mainVerb: string;
  adjective: string;
  rawInput: string;
}

export function parseInput(input: string): ParsedInput {
  const cleaned = input.trim().toLowerCase();
  const words = cleaned.split(/\s+/);

  // Heuristic extraction — good enough for template filling
  // Topic: first noun phrase (first 1-3 words before a verb)
  const verbIndex = words.findIndex(w =>
    /^(is|are|helps|improves|increases|reduces|makes|gives|enables|causes|drives|builds)\b/.test(w)
  );

  const topic = verbIndex > 0
    ? words.slice(0, verbIndex).join(' ')
    : words.slice(0, Math.min(3, words.length)).join(' ');

  // Benefit: words after the verb
  const benefit = verbIndex > 0 && verbIndex < words.length - 1
    ? words.slice(verbIndex + 1).join(' ')
    : words.slice(Math.max(0, words.length - 4)).join(' ');

  // Reason: secondary clause after "because", "since", "so that", "which means"
  const reasonMatch = input.match(/(?:because|since|which means|so that)\s+(.+?)(?:\.|$)/i);
  const reason = reasonMatch
    ? reasonMatch[1].trim()
    : `it directly affects ${topic}`;

  // Main verb from input
  const verbWords = ['helps', 'improves', 'increases', 'reduces', 'makes', 'builds', 'enables', 'drives'];
  const mainVerb = verbWords.find(v => cleaned.includes(v)) || 'changes';

  // Adjective: any adjective-like word
  const adjMatch = input.match(/\b(better|faster|smarter|stronger|deeper|clearer|simpler|more efficient|more effective)\b/i);
  const adjective = adjMatch ? adjMatch[0] : 'better';

  return {
    topic: capitalizeFirst(topic),
    benefit: capitalizeFirst(benefit),
    reason: capitalizeFirst(reason),
    mainVerb,
    adjective,
    rawInput: input
  };
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
```

### Step 2: Template Library (Supabase)

Templates are stored in Supabase so they can be updated without a code deploy.

**Database table: `post_templates`** (add to schema in §11)

```sql
CREATE TABLE IF NOT EXISTS public.post_templates (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  platform     TEXT NOT NULL CHECK (platform IN ('linkedin', 'twitter', 'reddit', 'all')),
  tone         TEXT NOT NULL CHECK (tone IN ('professional', 'casual', 'bold', 'all')),
  type         TEXT NOT NULL CHECK (type IN ('insight', 'storytelling', 'list', 'controversial', 'lesson')),
  hook_slot    BOOLEAN DEFAULT TRUE,  -- whether this template uses a {hook} slot
  body         TEXT NOT NULL,         -- the template with {variable} placeholders
  cta_options  TEXT[] NOT NULL,       -- array of CTA options to pick from randomly
  active       BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

**Seed data — 18 starter templates:**

```sql
INSERT INTO public.post_templates (platform, tone, type, body, cta_options) VALUES

-- LinkedIn / Professional / Insight
('linkedin', 'professional', 'insight',
'{hook}

Most people overlook {topic}.

But here''s what the data actually shows:

{benefit}.

This happens because {reason}.

The result? A completely different way to think about {topic}.

What''s your experience with this?',
ARRAY['What''s your experience with this?', 'Have you noticed this too?', 'I''d love to hear your take.']),

-- LinkedIn / Professional / List
('linkedin', 'professional', 'list',
'{hook}

3 things nobody tells you about {topic}:

1. {benefit}
2. {reason}
3. Most people don''t act on this — and it costs them.

Save this for later.',
ARRAY['Save this for later.', 'Which one surprised you most?', 'Follow for more like this.']),

-- LinkedIn / Professional / Storytelling
('linkedin', 'professional', 'storytelling',
'A year ago, I didn''t understand {topic}.

Then I learned something that changed that.

{benefit}.

It sounds simple. But the reason it works is {reason}.

Now I approach everything through this lens.

What shifted things for you?',
ARRAY['What shifted things for you?', 'I''d love to know what changed things for you.', 'Drop your story below.']),

-- LinkedIn / Casual / Insight
('linkedin', 'casual', 'insight',
'{hook}

Quick thing about {topic} I had to share.

{benefit}.

And the reason makes total sense once you see it — {reason}.

Anyway. Thought this was worth saying.

Thoughts?',
ARRAY['Thoughts?', 'Anyone else notice this?', 'Am I wrong here?']),

-- LinkedIn / Bold / Controversial
('linkedin', 'bold', 'controversial',
'{hook}

Unpopular opinion: most people get {topic} completely wrong.

They think it''s about one thing. It''s not.

The real truth: {benefit}.

Why? Because {reason}.

I know this won''t land well with everyone. But someone had to say it.',
ARRAY['Agree or disagree?', 'Tell me I''m wrong.', 'What do you think?']),

-- LinkedIn / Bold / Lesson
('linkedin', 'bold', 'lesson',
'The most important lesson I''ve learned about {topic}:

{benefit}.

I used to ignore this. Big mistake.

Because {reason}.

Don''t make the same mistake I did.',
ARRAY['Don''t make the same mistake I did.', 'Learn from this.', 'What''s your biggest lesson?']),

-- Twitter / Professional / Insight
('twitter', 'professional', 'insight',
'{hook}

{topic} → {benefit}

Because {reason}.

Most people miss this.',
ARRAY['Most people miss this.', 'Worth bookmarking.', 'RT if this helped.']),

-- Twitter / Casual / List
('twitter', 'casual', 'list',
'Things about {topic} nobody talks about:

→ {benefit}
→ {reason}
→ Most people never act on this

Save this.',
ARRAY['Save this.', 'Bookmark this thread.', 'Which hit hardest?']),

-- Twitter / Bold / Controversial
('twitter', 'bold', 'controversial',
'Hot take: {topic} is misunderstood.

{benefit}.

Because {reason}.

Change my mind.',
ARRAY['Change my mind.', 'Prove me wrong.', 'Agree?']),

-- Twitter / Casual / Insight (thread)
('twitter', 'casual', 'insight',
'1/ {hook}

Let me explain why {topic} actually matters:

2/ {benefit}

3/ The reason this works: {reason}

4/ Most people skip this. Don''t be most people.',
ARRAY['Don''t be most people.', 'Hope this helps.', 'Follow for more.']),

-- Reddit / Casual / Lesson
('reddit', 'casual', 'lesson',
'So I''ve been thinking about {topic} a lot lately.

Here''s something I realized: {benefit}.

What makes this click is {reason}. Once you see it that way, it''s hard to unsee.

Has anyone else come to the same conclusion? Or am I missing something?',
ARRAY['Has anyone else come to the same conclusion?', 'Would love to hear other perspectives.', 'Curious what you all think.']),

-- Reddit / Casual / Insight
('reddit', 'casual', 'insight',
'Genuine question about {topic} — is this just me?

I''ve noticed that {benefit}. And the reason seems to be {reason}.

I keep coming back to this. Not sure if it''s well-known or if I''m late to this.

Thoughts?',
ARRAY['Thoughts?', 'Am I overthinking this?', 'Anyone else notice this?']),

-- Reddit / Bold / Controversial
('reddit', 'bold', 'controversial',
'Unpopular opinion: the way most people think about {topic} is backwards.

Everyone focuses on the wrong thing. But {benefit}.

Why? Because {reason}.

I expect downvotes. But I think this needs to be said.',
ARRAY['I expect downvotes. But I think this needs to be said.', 'Curious if anyone agrees.', 'Tell me why I''m wrong.']),

-- All / Professional / Insight (generic fallback)
('all', 'professional', 'insight',
'{hook}

Here''s something worth understanding about {topic}:

{benefit}.

The reason is straightforward: {reason}.

This changes how you approach {topic} entirely.',
ARRAY['What do you think?', 'Has this been your experience too?', 'Worth discussing.']),

-- All / Casual / Lesson (generic fallback)
('all', 'casual', 'lesson',
'{hook}

Real talk about {topic}:

{benefit}.

Because {reason}.

Once you know this, you can''t unknow it.',
ARRAY['Once you know this, you can''t unknow it.', 'Anyway. Thought it was worth sharing.', 'What''s your take?']),

-- All / Bold / Controversial (last resort fallback)
('all', 'bold', 'controversial',
'Nobody talks about what {topic} actually does.

{benefit}.

And the reason is simple: {reason}.

Start paying attention to this.',
ARRAY['Start paying attention to this.', 'Worth thinking about.', 'What do you think?']);
```

### Step 3: Template Engine (TypeScript)

```typescript
// /lib/template-engine/index.ts

import { parseInput, ParsedInput } from './input-parser';
import { selectHook } from './hook-selector';
import { getVariations } from './variation-engine';
import { createClient } from '@supabase/supabase-js';

export interface TemplateEngineInput {
  rawInput: string;
  platform: 'linkedin' | 'twitter' | 'reddit';
  tone: 'professional' | 'casual' | 'bold';  // Note: map "creative" → "bold"
  emojis: boolean;
}

export interface TemplateEngineOutput {
  post: string;
  source: 'template';
}

export async function runTemplateEngine(
  input: TemplateEngineInput,
  supabaseAdmin: any
): Promise<TemplateEngineOutput> {
  // 1. Parse input into variables
  const parsed = parseInput(input.rawInput);

  // 2. Select a hook
  const hook = selectHook(input.platform, parsed.topic);

  // 3. Fetch matching template from Supabase
  const template = await fetchTemplate(input.platform, input.tone, supabaseAdmin);

  // 4. Fill variables
  const randomCTA = template.cta_options[
    Math.floor(Math.random() * template.cta_options.length)
  ];

  let post = template.body
    .replace(/{hook}/g, hook)
    .replace(/{topic}/g, parsed.topic)
    .replace(/{benefit}/g, parsed.benefit)
    .replace(/{reason}/g, parsed.reason)
    .replace(/{adjective}/g, parsed.adjective)
    .replace(/{cta}/g, randomCTA);

  // 5. Apply variations (synonym swaps)
  post = getVariations(post);

  // 6. Apply emoji system
  if (input.emojis) {
    post = injectEmoji(post, input.platform);
  }

  return { post, source: 'template' };
}

async function fetchTemplate(
  platform: string,
  tone: string,
  supabaseAdmin: any
): Promise<{ body: string; cta_options: string[] }> {
  // Try exact platform + tone match first
  const { data: exact } = await supabaseAdmin
    .from('post_templates')
    .select('body, cta_options')
    .eq('platform', platform)
    .eq('tone', tone)
    .eq('active', true)
    .limit(10);

  if (exact && exact.length > 0) {
    // Pick randomly from matches to add variation
    return exact[Math.floor(Math.random() * exact.length)];
  }

  // Fallback: platform + any tone
  const { data: platformOnly } = await supabaseAdmin
    .from('post_templates')
    .select('body, cta_options')
    .eq('platform', platform)
    .eq('active', true)
    .limit(10);

  if (platformOnly && platformOnly.length > 0) {
    return platformOnly[Math.floor(Math.random() * platformOnly.length)];
  }

  // Last resort: 'all' platform generic templates
  const { data: generic } = await supabaseAdmin
    .from('post_templates')
    .select('body, cta_options')
    .eq('platform', 'all')
    .eq('active', true)
    .limit(5);

  if (generic && generic.length > 0) {
    return generic[Math.floor(Math.random() * generic.length)];
  }

  // Absolute last resort: hardcoded in-memory template
  return {
    body: '{hook}\n\n{topic} changes everything once you understand it.\n\n{benefit}.\n\nBecause {reason}.\n\nWorth thinking about.',
    cta_options: ['Worth thinking about.']
  };
}

function injectEmoji(post: string, platform: string): string {
  if (platform === 'reddit') return post; // Reddit users hate emojis
  
  const emojiMap: Record<string, string[]> = {
    'important': ['💡', '🔑'],
    'truth': ['💯', '🎯'],
    'learn': ['📚', '✏️'],
    'grow': ['📈', '🚀'],
    'mistake': ['❌', '⚠️'],
    'result': ['✅', '🎯'],
  };

  let modified = post;
  let emojiCount = 0;

  for (const [word, emojis] of Object.entries(emojiMap)) {
    if (emojiCount >= 2) break;
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(modified)) {
      modified = modified.replace(regex, `${word} ${emojis[0]}`);
      emojiCount++;
    }
  }

  return modified;
}
```

### Step 4: Variation Engine

Prevents the same template from feeling repetitive across users.

```typescript
// /lib/template-engine/variation-engine.ts

const synonymMap: Record<string, string[]> = {
  'understand': ['grasp', 'see', 'realize', 'recognize'],
  'important': ['critical', 'essential', 'key', 'worth noting'],
  'changes': ['shifts', 'transforms', 'reframes', 'affects'],
  'people': ['most folks', 'a lot of people', 'many'],
  'simple': ['straightforward', 'not complicated', 'basic'],
  'think about': ['approach', 'look at', 'consider'],
  'worth': ['useful to', 'good to', 'important to'],
  'quickly': ['fast', 'in no time', 'without much effort'],
};

export function getVariations(text: string): string {
  let result = text;

  for (const [word, synonyms] of Object.entries(synonymMap)) {
    // Only replace ~40% of the time to avoid over-substitution
    if (Math.random() < 0.4) {
      const synonym = synonyms[Math.floor(Math.random() * synonyms.length)];
      result = result.replace(new RegExp(`\\b${word}\\b`, 'gi'), synonym);
    }
  }

  return result;
}
```

### Step 5: Fallback Logic in the API Route

```typescript
// /app/api/generate/route.ts — Groq call + fallback logic

async function generatePost(params: GenerateParams, supabaseAdmin: any): Promise<GenerateResult> {
  // --- PRIMARY: Try Groq ---
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: buildSystemPrompt(params) },
        { role: 'user', content: params.content }
      ],
      max_tokens: 500,
      temperature: 0.8,
    });

    const post = completion.choices[0]?.message?.content?.trim();
    
    if (!post || post.length < 20) {
      throw new Error('Empty response from Groq');
    }

    return { post, source: 'ai' };

  } catch (groqError: any) {
    // Don't fallback on config errors
    if (groqError?.status === 401) {
      throw new Error('GROQ_CONFIG_ERROR');
    }

    console.error('[Groq failed, activating template fallback]', groqError?.message);

    // --- FALLBACK: Template Engine ---
    try {
      const toneMap: Record<string, 'professional' | 'casual' | 'bold'> = {
        professional: 'professional',
        casual: 'casual',
        creative: 'bold',
      };

      const result = await runTemplateEngine({
        rawInput: params.content,
        platform: params.platform,
        tone: toneMap[params.tone] ?? 'professional',
        emojis: params.emojis,
      }, supabaseAdmin);

      return {
        post: result.post,
        source: 'template',
        fallback_reason: 'AI temporarily unavailable'
      };

    } catch (templateError) {
      // Template engine itself failed — this should be very rare
      console.error('[Template engine failed]', templateError);
      throw new Error('BOTH_ENGINES_FAILED');
    }
  }
}
```

### Final Flow Logic

```
POST /api/generate
    │
    ├─ Auth check (401 if invalid)
    ├─ Rate limit check (429 if exceeded)
    ├─ Input validation (400 if invalid)
    │
    ├─ [YouTube mode] Transcript extraction
    │       └─ Transcript failure → 422 error (no fallback for missing transcript)
    │
    ├─ generatePost()
    │       ├─ Try Groq → success → return { source: "ai" }
    │       └─ Groq fails → run template engine → return { source: "template" }
    │
    ├─ Increment daily_count
    └─ Return 200 { post, source, platform, generated_at, usage }
```

**One-line truth:** Groq fails → template runs → user gets output. Never blank.

---

## 7. Hook System

Hooks are the first line of every post. They are separated into their own module because:
- They are reused by both Groq (injected into the prompt) and the template engine
- They need to be platform-aware
- A weak hook kills the entire post

### Hook Library

```typescript
// /lib/template-engine/hook-selector.ts

const hooks = {
  linkedin: [
    'Nobody talks about this.',
    'Here\'s the uncomfortable truth about {topic}:',
    'I spent years ignoring {topic}. Then it cost me.',
    'Most people get {topic} completely backwards.',
    'The thing nobody tells you about {topic}:',
    'This is what I wish someone had told me about {topic}:',
    'Hard truth about {topic}:',
    'Everyone focuses on the wrong thing when it comes to {topic}.',
    'Stop thinking about {topic} the way everyone else does.',
    '{topic} taught me something I didn\'t expect.',
    'Here\'s what 5 years of working with {topic} actually taught me:',
    'If you\'re ignoring {topic}, you\'re leaving results on the table.',
  ],
  twitter: [
    'Nobody talks about this:',
    'Hot take on {topic}:',
    'Hard truth:',
    '{topic} is misunderstood. Here\'s why:',
    'Unpopular opinion about {topic}:',
    'The thing about {topic} that most people miss:',
    'Quick thread on {topic} 🧵',
    '{topic} changed how I think. Here\'s what I learned:',
  ],
  reddit: [
    'Something I\'ve been thinking about with {topic}:',
    'Genuine question about {topic}:',
    'Not sure if this is obvious or not, but regarding {topic}:',
    'I keep coming back to this idea about {topic}:',
    'Been meaning to post this about {topic} for a while:',
    'Can we talk about {topic} for a second?',
  ],
};

export function selectHook(platform: string, topic: string): string {
  const platformHooks = hooks[platform as keyof typeof hooks] || hooks.linkedin;
  const raw = platformHooks[Math.floor(Math.random() * platformHooks.length)];
  return raw.replace(/{topic}/g, topic);
}
```

### Hook Injection into Groq Prompt

The hook system also feeds Groq to improve output quality. Add this to the user message in the Groq call:

```typescript
const hook = selectHook(params.platform, params.topic || 'this topic');
const userMessage = `
Topic/Idea: ${params.content}

Suggested opening hook (you can use this or write a better one):
"${hook}"

Write the full post now.
`;
```

---

## 8. End-to-End Request Flow

### Flow A: Idea → Post

```
1. User writes idea in textarea
2. Selects: platform, tone, length, emoji
3. Clicks "Generate"

Frontend:
  → Gets current session: supabase.auth.getSession()
  → POST /api/generate
     Headers: { Authorization: "Bearer {jwt}" }
     Body: { mode: "idea", content: "...", platform, tone, length, emojis }

API Route /api/generate:
  1. Extract JWT from Authorization header
  2. Verify JWT → Invalid/expired → 401
  3. Get user profile (identity, niche, audience, role, daily_count, last_request_date)
  4. Rate limit check → 429 if exceeded
  5. Call generatePost() → tries Groq, falls back to template engine if needed
  6. Increment daily_count
  7. Return 200 { post, source, platform, generated_at, usage }

Frontend on success:
  → Animate result section in
  → If source === "template": show subtle notice "Generated with template assist"
  → User can: Copy | Save | Regenerate
```

### Flow B: YouTube URL → Post

```
1. User pastes YouTube URL
2. Client-side regex validates format
3. Clicks "Generate"

API Route /api/generate (mode: "youtube"):
  1-4. Same auth + rate limit checks
  5. Extract video ID from URL
  6. Check transcript cache in DB
  7. Fetch transcript via youtube-transcript npm
     → Error (no captions, private video) → 422 — no template fallback here
     (we can't write a post about a video we can't read)
  8. Clean + cache transcript
  9. Extract key points (rule-based)
  10. Call generatePost() with YouTube context
      → Groq first → template fallback if Groq fails
  11. Increment daily_count
  12. Return 200 { post, source, platform, ... }
```

### Flow C: Save Post

```
POST /api/posts
  1. Verify JWT
  2. Count existing posts → 403 if free user at limit (50)
  3. Insert into posts table
  4. Return 201
```

---

## 9. Transcript Pipeline

### Step-by-Step Processing

```typescript
// /lib/transcript.ts

import { YoutubeTranscript } from 'youtube-transcript';

export interface TranscriptResult {
  success: boolean;
  transcript?: string;
  error?: string;
  errorCode?: 'NO_CAPTIONS' | 'INVALID_URL' | 'NETWORK_ERROR' | 'VIDEO_TOO_LONG';
}

export async function getTranscript(videoId: string): Promise<TranscriptResult> {
  let rawItems: Array<{ text: string; duration: number; offset: number }>;
  
  try {
    rawItems = await YoutubeTranscript.fetchTranscript(videoId);
  } catch (err: any) {
    const message = err?.message?.toLowerCase() || '';
    
    if (message.includes('disabled') || message.includes('no transcript')) {
      return {
        success: false,
        error: "This video has captions disabled. Try describing it yourself in Idea mode.",
        errorCode: 'NO_CAPTIONS'
      };
    }
    
    if (message.includes('not found') || message.includes('unavailable')) {
      return {
        success: false,
        error: "Video not found or is private. Check the link and try again.",
        errorCode: 'INVALID_URL'
      };
    }
    
    return {
      success: false,
      error: "Couldn't reach YouTube right now. Please try again in a moment.",
      errorCode: 'NETWORK_ERROR'
    };
  }

  const lastItem = rawItems[rawItems.length - 1];
  const durationSeconds = (lastItem?.offset || 0) / 1000 + (lastItem?.duration || 0);
  
  if (durationSeconds / 60 > 120) {
    return {
      success: false,
      error: "Videos over 2 hours aren't supported yet. Try a shorter clip.",
      errorCode: 'VIDEO_TOO_LONG'
    };
  }

  const rawText = rawItems.map(item => item.text).join(' ');
  const cleaned = cleanTranscript(rawText);

  // Check if transcript is usable after cleaning
  if (cleaned.length < 100) {
    return {
      success: false,
      error: "This video is mostly music or sound effects — try Idea mode and describe it yourself.",
      errorCode: 'NO_CAPTIONS'
    };
  }

  return { success: true, transcript: cleaned };
}

function cleanTranscript(raw: string): string {
  return raw
    .replace(/\[.*?\]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\(.*?(music|applause|laughter|cheering).*?\)/gi, '')
    .replace(/\b(um+|uh+|hmm+|like uh|you know uh)\b/gi, '')
    .trim();
}
```

**Note on transcript fallback:** If `youtube-transcript` fails (no captions, private video, etc.), the API returns a 422 error — the template engine does NOT run in this case. We cannot fabricate a post about a video we cannot read. The user is directed to Idea mode instead.

### Transcript Caching

```typescript
const cached = await supabaseAdmin
  .from('transcript_cache')
  .select('transcript, created_at')
  .eq('video_id', videoId)
  .single();

const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

if (cached.data && cached.data.created_at > sevenDaysAgo) {
  return cached.data.transcript;
}

const result = await getTranscript(videoId);
if (result.success && result.transcript) {
  await supabaseAdmin.from('transcript_cache').upsert({
    video_id: videoId,
    transcript: result.transcript,
    created_at: new Date().toISOString()
  }, { onConflict: 'video_id' });
}
```

---

## 10. Rate Limiting — Secure & Free

```typescript
// /lib/rate-limit.ts

const DAILY_LIMITS = {
  free: 5,
  pro: 200,
  admin: Infinity
} as const;

export async function checkRateLimit(
  userId: string,
  role: 'free' | 'pro' | 'admin',
  supabaseAdmin: any
): Promise<{ allowed: boolean; remaining: number; resetAt: string; reason?: string }> {
  const todayUTC = new Date().toISOString().split('T')[0];
  const limit = DAILY_LIMITS[role];
  
  if (limit === Infinity) {
    return { allowed: true, remaining: Infinity, resetAt: '' };
  }

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('daily_count, last_request_date')
    .eq('id', userId)
    .single();

  const isNewDay = !profile?.last_request_date || profile.last_request_date < todayUTC;
  const currentCount = isNewDay ? 0 : (profile?.daily_count || 0);

  if (currentCount >= limit) {
    const tomorrowMidnightUTC = new Date();
    tomorrowMidnightUTC.setUTCDate(tomorrowMidnightUTC.getUTCDate() + 1);
    tomorrowMidnightUTC.setUTCHours(0, 0, 0, 0);
    
    return {
      allowed: false,
      remaining: 0,
      resetAt: tomorrowMidnightUTC.toISOString(),
      reason: role === 'free'
        ? `You've used all ${limit} free generations today. Upgrade to Pro for 200/day.`
        : `You've reached the daily limit of ${limit} generations.`
    };
  }

  return {
    allowed: true,
    remaining: limit - currentCount - 1,
    resetAt: ''
  };
}

export async function incrementUsage(userId: string, supabaseAdmin: any): Promise<void> {
  const todayUTC = new Date().toISOString().split('T')[0];
  
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('daily_count, last_request_date')
    .eq('id', userId)
    .single();

  const isNewDay = !profile?.last_request_date || profile.last_request_date < todayUTC;
  const newCount = isNewDay ? 1 : (profile.daily_count || 0) + 1;

  await supabaseAdmin
    .from('user_profiles')
    .update({ daily_count: newCount, last_request_date: todayUTC })
    .eq('id', userId);
}
```

**Rate limiting applies to both AI and template output.** If the template engine runs, the daily count is still incremented. The user used one of their generations.

---

## 11. Database Schema

Run this entire block in Supabase SQL Editor.

```sql
-- ═══════════════════════════════════════════════════════
-- TABLE: user_profiles
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id                   UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name            TEXT,
  email                TEXT,
  identity             TEXT DEFAULT '',
  niche                TEXT DEFAULT '',
  audience             TEXT DEFAULT '',
  role                 TEXT DEFAULT 'free' CHECK (role IN ('free', 'pro', 'admin')),
  is_admin             BOOLEAN DEFAULT FALSE,
  onboarded            BOOLEAN DEFAULT FALSE,
  daily_count          INTEGER DEFAULT 0,
  last_request_date    TEXT DEFAULT '',
  subscription_status  TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('inactive', 'active', 'expired')),
  subscription_expiry  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- TABLE: posts
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.posts (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content      TEXT NOT NULL,
  platform     TEXT NOT NULL CHECK (platform IN ('linkedin', 'twitter', 'reddit')),
  source_type  TEXT NOT NULL CHECK (source_type IN ('idea', 'youtube')),
  source       TEXT DEFAULT 'ai' CHECK (source IN ('ai', 'template')),  -- NEW in v4.1
  video_url    TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- TABLE: payments
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.payments (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount          INTEGER NOT NULL,
  method          TEXT NOT NULL CHECK (method IN ('easypaisa', 'jazzcash', 'bank')),
  sender_details  TEXT NOT NULL,
  proof_image_url TEXT NOT NULL,
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- TABLE: transcript_cache
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.transcript_cache (
  video_id    TEXT PRIMARY KEY,
  transcript  TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- TABLE: post_templates (NEW in v4.1)
-- ═══════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.post_templates (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  platform     TEXT NOT NULL CHECK (platform IN ('linkedin', 'twitter', 'reddit', 'all')),
  tone         TEXT NOT NULL CHECK (tone IN ('professional', 'casual', 'bold', 'all')),
  type         TEXT NOT NULL CHECK (type IN ('insight', 'storytelling', 'list', 'controversial', 'lesson')),
  hook_slot    BOOLEAN DEFAULT TRUE,
  body         TEXT NOT NULL,
  cta_options  TEXT[] NOT NULL,
  active       BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON public.posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_templates_platform_tone ON public.post_templates(platform, tone);

-- ═══════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcript_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_templates ENABLE ROW LEVEL SECURITY;

-- user_profiles
CREATE POLICY "Users read own profile"
  ON public.user_profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users update own onboarding fields"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- posts
CREATE POLICY "Users read own posts"
  ON public.posts FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users delete own posts"
  ON public.posts FOR DELETE USING (auth.uid() = user_id);

-- payments
CREATE POLICY "Users read own payments"
  ON public.payments FOR SELECT USING (auth.uid() = user_id);

-- post_templates: readable by all authenticated users (server reads via service role)
-- No direct user writes allowed

-- ═══════════════════════════════════════════════════════
-- TRIGGER: Auto-create profile on signup
-- ═══════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ═══════════════════════════════════════════════════════
-- TRIGGER: Auto-approve payment → upgrade user
-- ═══════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.handle_payment_approval()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.user_profiles
    SET role = 'pro', subscription_status = 'active',
        subscription_expiry = NOW() + INTERVAL '30 days'
    WHERE id = NEW.user_id;
    NEW.reviewed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payment_approval ON public.payments;
CREATE TRIGGER trg_payment_approval
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.handle_payment_approval();
```

After running the schema, seed the template library using the INSERT block in §6.

---

## 12. Authentication & Security

### JWT Verification Pattern (Every API Route)

```typescript
// /lib/auth.ts
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function verifyRequest(request: Request): Promise<{
  success: boolean; userId?: string; error?: string; statusCode?: number;
}> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, error: 'Missing authorization header', statusCode: 401 };
  }

  const jwt = authHeader.split(' ')[1];
  if (!jwt || jwt.length < 10) {
    return { success: false, error: 'Invalid token format', statusCode: 401 };
  }

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(jwt);
    if (error || !user) {
      return { success: false, error: 'Session expired. Please log in again.', statusCode: 401 };
    }
    return { success: true, userId: user.id };
  } catch {
    return { success: false, error: 'Authentication failed', statusCode: 401 };
  }
}
```

### Admin Verification

```typescript
export async function requireAdmin(userId: string, supabaseAdmin: any): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from('user_profiles')
    .select('is_admin')
    .eq('id', userId)
    .single();
  return data?.is_admin === true;
}
```

### Security Headers (next.config.js)

```javascript
const nextConfig = {
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
  productionBrowserSourceMaps: false,
};

module.exports = nextConfig;
```

### Input Validation (Zod)

```typescript
import { z } from 'zod';

const GenerateSchema = z.object({
  mode: z.enum(['idea', 'youtube']),
  content: z.string()
    .min(3, 'Too short — give me something to work with.')
    .max(5000, 'Input too long. Maximum 5,000 characters.'),
  platform: z.enum(['linkedin', 'twitter', 'reddit']),
  tone: z.enum(['professional', 'casual', 'creative']),
  length: z.enum(['short', 'medium', 'long']),
  emojis: z.boolean(),
});
```

---

## 13. API Contract — All Routes

### POST /api/generate

**Auth:** Required (Bearer JWT)

**Request:**
```json
{
  "mode": "idea" | "youtube",
  "content": "string",
  "platform": "linkedin" | "twitter" | "reddit",
  "tone": "professional" | "casual" | "creative",
  "length": "short" | "medium" | "long",
  "emojis": true | false
}
```

**Success 200 (AI):**
```json
{
  "post": "Full post text...",
  "source": "ai",
  "platform": "linkedin",
  "generated_at": "2025-01-15T10:30:00Z",
  "usage": { "remaining_today": 4, "limit": 5, "resets_at": null }
}
```

**Success 200 (Template Fallback):**
```json
{
  "post": "Full post text...",
  "source": "template",
  "fallback_reason": "AI temporarily unavailable",
  "platform": "linkedin",
  "generated_at": "2025-01-15T10:30:00Z",
  "usage": { "remaining_today": 4, "limit": 5, "resets_at": null }
}
```

**Errors:**
- `400` — Invalid input (validation failed)
- `401` — Not authenticated / expired session
- `404` — User profile not found
- `422` — YouTube video has no captions / invalid YouTube URL
- `429` — Daily limit exceeded
- `503` — Both Groq AND template engine failed (extremely rare)

### GET /api/posts

**Auth:** Required

**Success 200:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "content": "...",
      "platform": "linkedin",
      "source_type": "idea",
      "source": "ai",
      "created_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

### POST /api/posts

**Auth:** Required

**Request:**
```json
{
  "content": "Full post text",
  "platform": "linkedin",
  "source_type": "idea",
  "source": "ai" | "template",
  "video_url": null
}
```

**Success 201:** `{ "post": { "id": "uuid", "content": "...", "created_at": "..." } }`

**Errors:** `403` — Post limit reached (free: 50 posts max)

### DELETE /api/posts/[id]

**Auth:** Required. Returns `200 { deleted: true }` or `404 / 403`.

### POST /api/payments

**Auth:** Required

```json
{
  "amount": 1000,
  "method": "easypaisa",
  "sender_details": "+92 300 1234567",
  "proof_image_url": "https://xxx.supabase.co/..."
}
```

**Errors:** `400` (missing fields), `409` (duplicate pending payment)

### GET /api/admin/payments · PATCH /api/admin/payments/[id]

Admin-only. Same as v4.0.

### GET /api/health

No auth. Returns `{ status: "alive", time: "..." }`.

---

## 14. Admin System

Same as v4.0, with one addition: the Admin dashboard should show a `source` badge ("AI" or "Template") on generated posts in any future analytics view, so you can monitor fallback rate.

The fallback rate is a health signal: if `source === "template"` becomes frequent, Groq quota may need a review or upgrade.

### Admin Route Server-Side Check

```typescript
export async function GET(request: Request) {
  const auth = await verifyRequest(request);
  if (!auth.success) return Response.json({ error: auth.error }, { status: auth.statusCode });

  const isAdmin = await requireAdmin(auth.userId!, supabaseAdmin);
  if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });

  // Proceed...
}
```

---

## 15. Payments Flow

Same as v4.0. No changes in this version.

```
1. User → /upgrade → makes Easypaisa/JazzCash payment
2. Uploads screenshot → Supabase Storage
3. Submits form → POST /api/payments
4. Admin reviews → PATCH /api/admin/payments/{id} { action: "approve" }
5. DB trigger → role = 'pro', subscription_expiry = now + 30 days
6. User → 200 generations/day
```

---

## 16. Edge Case Registry

### Authentication Edge Cases

| Case | How to Handle |
|---|---|
| JWT expired mid-session | Catch 401 → `supabase.auth.refreshSession()` → retry once → if still 401, redirect to login |
| User deletes account | API returns 401 on subsequent requests |
| Two tabs, one logs out | On 401, clear state and redirect |
| User signs up, closes before onboarding | Middleware: if `!onboarded`, redirect to `/onboarding` |

### Generation Edge Cases

| Case | How to Handle |
|---|---|
| Groq quota exceeded | Template engine runs automatically — user gets output |
| Groq returns empty response | Treat as failure → template engine runs |
| Template engine fails | 503 with message "Both AI systems unavailable" (extremely rare) |
| Both engines produce output but it's very short | Add minimum length check (< 20 chars) → treat as failure |
| User submits empty textarea | Frontend blocks — disable Generate button |
| User submits only whitespace | Zod catches → 400 |
| Very long YouTube video (2h+) | 422 — checked in transcript pipeline |

### Transcript Edge Cases

| Case | How to Handle |
|---|---|
| Video has captions disabled | 422 — direct user to Idea mode. Template engine does NOT run. |
| Video is private | 422 — check the link |
| Video is mostly music | 422 — cleaned transcript < 100 chars |
| Same video by 100 users | Cache hit — only 1 fetch |
| Transcript is non-English | Pass to Groq anyway — handles multilingual. Template fallback will still use the parsed input variables. |

### Template Engine Edge Cases

| Case | How to Handle |
|---|---|
| No matching template in DB | Fallback chain: exact match → platform-only → 'all' → hardcoded in-memory |
| Input is very vague (1-2 words) | Parser returns the word as `topic`, uses generic benefit/reason strings |
| Input is non-English | Parser extracts what it can. Output quality is lower but still produces something. |
| Template DB table is empty | Last-resort hardcoded template in the `fetchTemplate()` function |
| Supabase is down | Template fetch throws → catch → use in-memory template |

### Rate Limiting Edge Cases

| Case | How to Handle |
|---|---|
| User at limit, tries to generate | 429 → frontend shows upgrade modal |
| Template output still counts as usage | Yes — daily_count is incremented regardless of source |
| Midnight UTC reset | `last_request_date < todayUTC` → reset to 0 |
| Race condition (two simultaneous requests) | Acceptable for MVP — use atomic update in V2 |

### Payment Edge Cases

| Case | How to Handle |
|---|---|
| Duplicate payment | 409 if pending payment exists |
| Payment proof is HEIC | Add `image/heic` to storage bucket MIME types |
| Amount entered as "1,000" | Strip commas: `parseInt(amount.toString().replace(/,/g, ''))` |
| Admin trigger fails | Manual "Grant Pro" button in admin UI as backup |

---

## 17. Frontend Responsibilities

### What the Frontend Does

- Renders all UI screens
- Handles Supabase Auth (login, signup, logout, session management)
- Passes JWT to every API call
- Shows loading states, error toasts, success feedback
- Shows subtle `source === "template"` notice on template-generated posts
- Uploads images to Supabase Storage (payment proofs)
- Manages local UI state

### What the Frontend Does NOT Do

- Does NOT verify JWTs
- Does NOT check user roles (except to show/hide UI elements for UX)
- Does NOT enforce rate limits
- Does NOT call Groq or the template engine directly
- Does NOT use the service role key

### Frontend Notice for Template Output

```typescript
// In the result section component
{result.source === 'template' && (
  <p className="text-xs text-amber-600 mt-2">
    Generated with template assist — AI is temporarily busy. 
    Try regenerating in a moment.
  </p>
)}
```

### Fresh JWT on Every Request

```typescript
// /lib/api.ts
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    window.location.href = '/login';
    throw new Error('No session');
  }

  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    await supabase.auth.signOut();
    window.location.href = '/login?reason=session-expired';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    const err = new Error(errorData.error || 'Request failed') as any;
    err.status = response.status;
    err.data = errorData;
    throw err;
  }

  return response.json();
}
```

### AbortController Pattern

```typescript
const abortControllerRef = useRef<AbortController | null>(null);

const handleGenerate = async () => {
  abortControllerRef.current?.abort();
  abortControllerRef.current = new AbortController();

  try {
    const result = await apiRequest('/api/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: abortControllerRef.current.signal,
    });
    setGeneratedPost(result.post);
    setPostSource(result.source); // 'ai' or 'template'
  } catch (err: any) {
    if (err.name === 'AbortError') return;
    if (err.status === 429) {
      setIsUpgradeModalOpen(true);
      return;
    }
    showToast(err.message || 'Generation failed. Please try again.');
  }
};
```

---

## 18. Deployment — Zero Cost Setup

### Step 1: Supabase (20 minutes)

1. supabase.com → New Project → Region: `ap-south-1` (Mumbai — best for Pakistan)
2. SQL Editor → paste full schema from §11 → Run
3. SQL Editor → paste template seed INSERT block from §6 → Run
4. Storage → New Bucket: `payment-proofs` (private, 10MB, allowed: jpg/png/webp/heic)
5. Auth → URL Configuration → Site URL: `https://your-app.vercel.app`
6. Auth → Additional redirect URLs: `https://your-app.vercel.app/**`

### Step 2: Groq API Key (5 minutes)

1. console.groq.com → Create account (free)
2. API Keys → Create API key → save it

### Step 3: GitHub (5 minutes)

1. Create repo `penvox`
2. Push Next.js project
3. Confirm `.env.local` is in `.gitignore`

### Step 4: Vercel (10 minutes)

1. vercel.com → New Project → Import from GitHub
2. Environment variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...         ← NEXT_PUBLIC is safe (anon key)
SUPABASE_SERVICE_ROLE_KEY=eyJ...             ← NO NEXT_PUBLIC_ prefix
GROQ_API_KEY=gsk_...                         ← NO NEXT_PUBLIC_ prefix
```

### Step 5: Set Yourself as Admin

```sql
UPDATE public.user_profiles
SET is_admin = TRUE, role = 'admin'
WHERE email = 'hamzabukhari07@gmail.com';
```

### Step 6: Supabase Keep-Alive Cron

`app/api/ping/route.ts`:
```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/user_profiles?select=id&limit=1`, {
      headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}` }
    });
    return NextResponse.json({ status: 'alive', db_ok: response.ok, time: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
```

`vercel.json`:
```json
{
  "crons": [{ "path": "/api/ping", "schedule": "0 12 * * 1,4" }]
}
```

---

## 19. Environment Variables

| Variable | Where | Used In | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel | Frontend + API | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel | Frontend only | Safe to expose |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel | API routes only | NEVER in frontend |
| `GROQ_API_KEY` | Vercel | API routes only | NEVER in frontend |

**Variables that should NOT exist:**
```
GEMINI_API_KEY        ← removed
OPENROUTER_API_KEY    ← removed
SUPADATA_API_KEY      ← removed
OLLAMA_HOST           ← removed
NEXT_PUBLIC_GROQ_KEY  ← security hole, never do this
TEMPLATE_API_KEY      ← not needed, template engine is in-process
```

---

## 20. Launch Checklist

### Security

- [ ] `SUPABASE_SERVICE_ROLE_KEY` is NOT prefixed with `NEXT_PUBLIC_`
- [ ] `GROQ_API_KEY` is NOT prefixed with `NEXT_PUBLIC_`
- [ ] `.env.local` is in `.gitignore`
- [ ] No API keys hardcoded in any source file
- [ ] Admin check is server-side only
- [ ] RLS enabled on all tables including `post_templates`

### Functionality

- [ ] Signup → onboarding flow works end-to-end
- [ ] Idea mode → real AI-generated post (check `source === "ai"` in response)
- [ ] YouTube mode → real transcript → real AI-generated post
- [ ] Regenerate button produces different output
- [ ] Save → Library → Delete flow works
- [ ] Rate limiting: 6th generation shows upgrade modal
- [ ] Pro users get 200/day after payment approval

### Fallback System

- [ ] `post_templates` table exists and has at least 15 rows
- [ ] Template seed data was run successfully
- [ ] Template engine test: temporarily pass an invalid Groq key → generation should still return output with `source: "template"`
- [ ] Frontend shows amber "template assist" notice when `source === "template"`
- [ ] Template output does not contain unfilled `{placeholder}` text
- [ ] Restore valid Groq key after testing

### Edge Cases

- [ ] Invalid YouTube URL shows inline error (not a toast)
- [ ] Video with no captions shows user-friendly error (does NOT trigger template engine)
- [ ] Offline state shows network banner
- [ ] Session expiry redirects to login with message
- [ ] Duplicate payment submission returns 409

### Infrastructure

- [ ] Supabase keep-alive cron is configured
- [ ] Admin account set in DB
- [ ] Test on mobile (iOS Safari — Supabase auth quirks)

---

## 21. Upgrade Path

### When You Get 10 Paying Users (~$50/month)

- Add **Upstash Redis**: replace DB-based rate limiting with Redis sliding window (eliminates the race condition edge case)
- Add **Resend** (free: 3,000 emails/month): payment approval notifications

### When You Hit 100 DAU (~$200/month)

- Upgrade **Supabase to Pro** ($25/month): eliminates DB pausing, removes keep-alive cron
- Add **Sentry free tier**: track fallback rate and template engine errors properly
- Expand template library to 50+ templates: add more voices, more types

### When You Hit 1,000 DAU (~$2,000/month)

- Move to **FastAPI on Railway** for streaming, custom models, better AI control
- Integrate **compromise.js or natural.js** for proper NLP-based parsing in the template engine
- Add **Whisper** for videos without captions
- Consider **Groq paid tier** if free quota is consistently hit

---

## Summary

| Decision | Choice | Reason |
|---|---|---|
| AI model | Groq `llama-3.1-8b-instant` (free) | Real AI, 14,400 req/day, 300ms |
| Fallback | Template engine (in-process TypeScript) | No blank output, no extra cost, no extra API |
| Template storage | Supabase `post_templates` table | Updatable without code deploy |
| Hook system | Separate module, platform-aware | Used by both Groq prompt and template engine |
| Output labeling | `source: "ai"` or `source: "template"` | Honest with users, useful for monitoring |
| Backend | Next.js API routes on Vercel | No separate server, free, sufficient for MVP |
| Transcript | `youtube-transcript` npm | Free, no API key |
| Rate limiting | DB-based daily count | Applies to both AI and template output |
| Auth | Supabase Auth | Free, secure |
| Admin | DB `is_admin`, server-side only | Cannot be bypassed |
| Payments | Manual review via admin dashboard | Zero cost, works for Pakistani payment methods |

---

*Penvox PRD v4.1 · Zero-Budget · Real AI First · Template Fallback Second · Never Blank*
*Architecture principle: Groq is the engine. The template system is the safety net. The user never sees a blank screen.*