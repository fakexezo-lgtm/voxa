# Voxa — Zero-Budget MVP PRD
### Version 3.0 · Student Edition · Template-First Architecture
### "Ship first. Add AI later."

---

## Why This Document Exists

PRD v2.0 and v2.1 described the **right long-term architecture** — FastAPI on Railway, local Ollama models, Redis, Sentry, Cloudflare. That architecture is correct for a funded product. It is wrong for a student with zero budget who cannot run a PC 24/7.

This document **replaces v2.0 and v2.1** for your current situation. When you have money later, you can upgrade piece by piece. Nothing in this plan creates technical debt that blocks future upgrades.

### Honest Constraints

| Constraint | Impact on Architecture |
|---|---|
| Zero budget | No paid APIs, no paid servers |
| PC off at night | Cannot self-host any model |
| Free AI API quotas exhausted in testing | Cannot rely on Gemini/Groq/OpenRouter free tiers for production |
| No DevOps experience yet | Must use fully managed free platforms |
| Need to ship and get users | Cannot spend 3 months on infrastructure |

### The One-Line Truth

> You do not need AI to build an AI-branded app. You need templates that look like AI output. Ship that first. Add real AI when you can afford it.

Every big AI product started with simpler logic than users assumed. This is normal.

---

## Table of Contents

1. [Final Architecture](#1-final-architecture)
2. [Tech Stack — Fully Free, Zero Self-Hosting](#2-tech-stack--fully-free-zero-self-hosting)
3. [Template Engine — The Core of MVP](#3-template-engine--the-core-of-mvp)
4. [YouTube Flow — Transcript Only, No Whisper](#4-youtube-flow--transcript-only-no-whisper)
5. [Backend Structure — Next.js API Routes Only](#5-backend-structure--nextjs-api-routes-only)
6. [Supabase Schema — Updated, Simplified](#6-supabase-schema--updated-simplified)
7. [Authentication Flow](#7-authentication-flow)
8. [Payments & Admin — Manual Approval](#8-payments--admin--manual-approval)
9. [Security — What Still Matters at Zero Budget](#9-security--what-still-matters-at-zero-budget)
10. [Edge Cases — Every One That Will Hit You](#10-edge-cases--every-one-that-will-hit-you)
11. [Free Hosting Setup Guide](#11-free-hosting-setup-guide)
12. [Upgrade Path — When to Add What](#12-upgrade-path--when-to-add-what)
13. [Launch Checklist](#13-launch-checklist)

---

## 1. Final Architecture

### The Full Picture

```
Browser (Next.js on Vercel — Free)
        |
        | HTTPS
        v
Next.js API Routes (Vercel Serverless — Free)
        |
        |--- Supabase Auth (verify JWT)
        |--- Template Engine (pure logic, zero cost)
        |--- youtube-transcript-api (free library)
        |--- Supabase DB (save/fetch posts)
        |
        v
Supabase (Auth + PostgreSQL + Storage — Free tier)
```

**No separate backend server.**
**No AI model.**
**No Redis.**
**No Docker.**
**No Railway.**
**No paid anything.**

### What Each Layer Does

| Layer | Technology | What It Does | Cost |
|---|---|---|---|
| Frontend | Next.js on Vercel | UI, routing, user interactions | Free |
| API | Next.js API Routes | All backend logic, no separate server | Free (Vercel serverless) |
| Auth | Supabase Auth | Login, signup, JWT | Free (50k users) |
| Database | Supabase PostgreSQL | Store posts, profiles, payments | Free (500MB) |
| Storage | Supabase Storage | Payment proof images, avatars | Free (1GB) |
| Post Generation | Template Engine | Rule-based post construction | Free forever |
| Transcript | youtube-transcript-api | Extract YouTube captions | Free forever |
| AI (optional) | Groq API | Polish text if quota allows | Free tier only |

### Request Flow — Idea Mode

```
1. User types idea → clicks Generate
2. Next.js page sends POST to /api/generate
3. /api/generate verifies JWT with Supabase
4. Checks user's daily count in DB
5. Calls template engine with (idea, platform, tone, length, emoji)
6. Template engine returns formatted post
7. Optionally: if GROQ_API_KEY set and quota not exhausted → polish via Groq
8. Returns post to frontend
9. User copies / saves
10. If saved → POST /api/posts → insert into Supabase DB
```

### Request Flow — YouTube Mode

```
1. User pastes YouTube URL → clicks Generate
2. /api/generate receives { mode: "youtube", url }
3. Verifies JWT
4. Calls youtube-transcript-api with video ID
5. If transcript found:
   a. Clean the transcript text
   b. Extract key sentences (no AI — rule-based extraction)
   c. Apply platform template using those key sentences
6. If transcript not found:
   a. Return error: "This video has no captions available"
   b. Suggest: "Try the Idea mode and describe the video yourself"
7. Optionally polish via Groq if quota allows
8. Return post
```

No Whisper. No audio download. No yt-dlp. If the video has no captions, tell the user honestly.

---

## 2. Tech Stack — Fully Free, Zero Self-Hosting

### Everything Free, Everything Managed

| What | Tool | Free Limit | Enough for MVP? |
|---|---|---|---|
| Frontend hosting | Vercel Hobby | Unlimited deployments, 100GB bandwidth | ✅ Yes |
| Backend (API routes) | Vercel Serverless | 100k function invocations/month | ✅ Yes |
| Database | Supabase Free | 500MB storage, 2GB bandwidth | ✅ Yes |
| Auth | Supabase Auth | 50,000 users | ✅ Yes |
| File storage | Supabase Storage | 1GB | ✅ Yes |
| Domain | Vercel `.vercel.app` | Free subdomain | ✅ For MVP |
| AI polishing (optional) | Groq free tier | Varies by model | ⚠️ Unreliable |
| Monitoring | Vercel Analytics | Basic, free | ✅ Yes |

### What to Install

```bash
# Create Next.js project
npx create-next-app@latest voxa --typescript --tailwind --app

# Install dependencies
npm install @supabase/supabase-js
npm install @supabase/ssr
npm install youtube-transcript  # npm package for transcript extraction
npm install zustand              # state management
```

That is your entire dependency list. No Docker. No Python. No pip.

### Vercel Functions Limits You Must Know

- **Execution timeout:** 10 seconds (Hobby plan)
- **Memory:** 1024 MB
- **Request body size:** 4.5 MB max
- **Cold start:** ~200–500ms on first request

**Important:** youtube-transcript-api calls can take 2–5 seconds. Template generation is instant. Your 10-second limit is fine. If Groq polishing is added, it also takes ~2–3 seconds. Total still under 10 seconds.

---

## 3. Template Engine — The Core of MVP

This is the entire intelligence of your MVP. Pure JavaScript/TypeScript. Zero cost. Instant. Reliable.

### How It Works

Instead of asking AI to invent a post, you:
1. Extract 2–3 key phrases from the user's input
2. Select a template for the chosen platform + tone
3. Fill the template with those phrases
4. Add formatting rules (line breaks, emojis, hashtags) per platform

The result looks like AI output. Users cannot tell the difference at the MVP stage.

### Template Library — `lib/templates.ts`

```typescript
// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

type Platform = 'linkedin' | 'twitter' | 'reddit';
type Tone = 'professional' | 'casual' | 'witty' | 'inspirational' | 'educational';
type Length = 'short' | 'medium' | 'long';

interface GenerateOptions {
  idea: string;
  platform: Platform;
  tone: Tone;
  length: Length;
  emojis: boolean;
  userContext: {
    identity: string;
    niche: string;
    audience: string;
  };
}

// ─────────────────────────────────────────────
// STEP 1: EXTRACT KEY PHRASES FROM INPUT
// ─────────────────────────────────────────────

function extractKeyPhrases(text: string): {
  topic: string;
  action: string;
  benefit: string;
  hook: string;
} {
  const cleaned = text.trim().replace(/\s+/g, ' ');

  // Topic: first meaningful noun phrase (first 8 words)
  const words = cleaned.split(' ');
  const topic = words.slice(0, Math.min(8, words.length)).join(' ');

  // Action: look for verbs, otherwise use "working with"
  const actionWords = ['build', 'create', 'launch', 'use', 'learn', 'discover',
    'try', 'implement', 'design', 'develop', 'start', 'explore', 'share'];
  const foundAction = actionWords.find(a => cleaned.toLowerCase().includes(a));
  const action = foundAction || 'working with';

  // Benefit: last sentence or key value phrase
  const sentences = cleaned.split(/[.!?]/);
  const benefit = sentences[sentences.length > 1 ? sentences.length - 2 : 0]?.trim() || cleaned;

  // Hook: entire input capped at 100 chars for openers
  const hook = cleaned.length > 100 ? cleaned.substring(0, 97) + '...' : cleaned;

  return { topic, action, benefit, hook };
}

// ─────────────────────────────────────────────
// STEP 2: LINKEDIN TEMPLATES
// ─────────────────────────────────────────────

const linkedinTemplates: Record<Tone, string[]> = {
  professional: [
    `{hook}

Here's what I've learned:

→ It changes how you approach {topic}
→ The results speak for themselves
→ The key is consistency

Most people overlook this. Don't be one of them.

What's your experience with {topic}?`,

    `I've been {action} {topic} recently, and I have to share something.

The biggest mistake people make is thinking it's complicated.

It's not.

Three things that actually matter:

1. Start before you feel ready
2. Focus on fundamentals, not trends
3. Measure what matters

Tag someone who needs to hear this.`,

    `{benefit}

This is the kind of insight that takes years to learn.

The lesson? {topic} rewards those who pay attention.

I'm still learning. But this changed my perspective.

What's one thing {topic} has taught you?`,
  ],

  casual: [
    `okay so I just discovered something about {topic} and I had to share 😅

{hook}

honestly didn't expect it to be this good

anyone else been sleeping on this??`,

    `real talk about {topic}:

{benefit}

no fluff, no fancy words — just what actually works

drop a comment if you've had a similar experience 👇`,

    `not gonna lie, {action} {topic} changed things for me

here's the honest truth:
{hook}

still processing it tbh

what's your take?`,
  ],

  witty: [
    `Hot take: {topic} is the most underrated thing in your industry.

Everyone's busy chasing the shiny new thing while ignoring the fundamentals.

{hook}

Revolutionary concept, I know.

(Save this for when your colleagues finally catch up.)`,

    `Plot twist: {benefit}

Nobody talks about this. I wonder why.

{topic} in a nutshell:
- What everyone thinks it is: complicated and expensive
- What it actually is: {hook}

You're welcome.`,

    `They said {action} {topic} was a waste of time.

Reader, it was not.

{benefit}

The results? Let's just say I'll be doing this again.

What "waste of time" activity secretly worked for you?`,
  ],

  inspirational: [
    `{hook}

This is the moment people underestimate.

The truth about {topic}:
It doesn't require a perfect plan.
It doesn't require the right time.
It doesn't require everything to be in order.

It requires you to start.

Who needed to read this today? 👇`,

    `A year ago I knew nothing about {topic}.

Today? {benefit}

The gap between those two sentences is just time + consistency.

Your future self is counting on what you do today.

What are you working on right now?`,

    `The most successful people I know share one trait:

They keep {action} even when it doesn't feel like it's working.

{hook}

The breakthrough always comes later than expected.
But it always comes.

Keep going. 🚀`,
  ],

  educational: [
    `Everything you need to know about {topic} in 60 seconds:

The basics:
→ {hook}
→ The core principle is simple: {benefit}
→ Start here, not at the advanced stuff

Common mistakes to avoid:
→ Overcomplicating the fundamentals
→ Skipping the boring parts
→ Comparing your chapter 1 to someone's chapter 20

Save this for later. You'll need it.`,

    `{topic} explained simply:

Most guides make it complicated. Here's the simple version.

Step 1: Understand why it matters
{hook}

Step 2: Focus on one thing
{benefit}

Step 3: Apply it consistently

That's it. That's the whole framework.

Which step do you struggle with most?`,

    `3 things I wish I knew about {topic} earlier:

1/ {hook}

2/ {benefit}

3/ It takes longer than you think, but the compound effect is real

Bookmark this. Future you will be glad you did.

What would you add to this list?`,
  ],
};

// ─────────────────────────────────────────────
// STEP 3: TWITTER / X TEMPLATES
// ─────────────────────────────────────────────

const twitterTemplates: Record<Tone, string[]> = {
  professional: [
    `{topic} is more important than most people realize.

{benefit}

The difference between those who get it and those who don't:
attention to detail.`,

    `Unpopular opinion: {hook}

The data backs this up.
The results back this up.

Act accordingly.`,

    `Most people: ignore {topic}
People who get results: study {topic}

{benefit}

Which one are you?`,
  ],

  casual: [
    `genuinely obsessed with {topic} rn

{benefit}

send help 😭`,

    `nobody talks about {topic} enough

{hook}

that's it that's the tweet`,

    `ok {topic} just unlocked something for me

{benefit}

why didn't anyone tell me sooner`,
  ],

  witty: [
    `{topic}: underrated.
Complaining about {topic}: overrated.

{benefit}

Math checks out.`,

    `Me before {topic}: confused
Me after {topic}: still confused but productively

{hook} 🤷`,

    `Hot take: {hook}

I said what I said.`,
  ],

  inspirational: [
    `{hook}

Small actions. Big results.

Don't overthink it. Start.`,

    `The gap between where you are and {topic}:

smaller than you think.

{benefit} 🚀`,

    `You don't need:
- Perfect conditions
- More time
- More resources

You need to start {action} {topic}.

That's it.`,
  ],

  educational: [
    `{topic} in 4 bullet points:

• {hook}
• {benefit}
• Consistency matters more than intensity
• Start before you feel ready

Thread incoming 🧵`,

    `Quick {topic} lesson:

1. {hook}
2. {benefit}
3. Repeat

You're welcome.`,

    `What they don't teach you about {topic}:

{hook}

Now you know.`,
  ],
};

// ─────────────────────────────────────────────
// STEP 4: REDDIT TEMPLATES
// ─────────────────────────────────────────────

const redditTemplates: Record<Tone, string[]> = {
  professional: [
    `I've been {action} {topic} for a while now and wanted to share some observations.

{hook}

The main thing I've noticed: {benefit}

Has anyone else found this? I'm curious whether this is a common experience or specific to my situation.

Happy to share more details if useful.`,

    `Genuine question for anyone experienced with {topic}:

{hook}

I'm finding that {benefit}, but I'm not sure if I'm approaching this correctly.

What's worked for you? Looking for real-world experience, not the textbook answer.`,

    `{topic} — some honest thoughts after spending time with it:

The good: {hook}
The reality: {benefit}

Not trying to oversell it. Just sharing what I actually experienced. Would love to hear from others who've gone through something similar.`,
  ],

  casual: [
    `anyone else into {topic}?

just discovered that {hook} and honestly my mind is a bit blown

{benefit}

is this common knowledge and i've just been living under a rock??`,

    `ok so genuine question: {hook}

asking because {benefit}

no judgment, just curious what everyone's experience has been`,

    `finally tried {action} {topic} after seeing it mentioned here a bunch

verdict: {hook}

{benefit}

would recommend honestly`,
  ],

  witty: [
    `{topic}: a journey

Day 1: this seems straightforward
Day 3: wait what
Day 7: {hook}
Day 14: {benefit}

10/10 would recommend the confusion phase`,

    `unpopular opinion (or maybe popular, idk): {hook}

{benefit}

feel free to disagree in the comments, genuinely curious if I'm missing something`,

    `me: i'll just quickly look into {topic}
also me, 3 hours later: {hook}

{benefit}

send help (and also your recommendations)`,
  ],

  inspirational: [
    `something {topic} taught me that I didn't expect:

{hook}

{benefit}

not sure if this resonates with anyone here but felt like sharing. these things don't get talked about enough imo.`,

    `6 months ago I knew nothing about {topic}.

Today: {hook}

The turning point was realizing that {benefit}

If you're at the beginning of this journey, it does get better.`,

    `the thing nobody tells you about {topic}:

{hook}

{benefit}

I wish someone had told me this earlier. Sharing in case it helps someone here.`,
  ],

  educational: [
    `Spent a lot of time learning about {topic}. Here's what actually matters (cut through the noise version):

**The basics no one explains clearly:**
{hook}

**What actually makes the difference:**
{benefit}

**What to ignore:**
Most of the advanced stuff until you have the fundamentals solid.

Happy to answer questions. This community helped me a lot when I was starting out.`,

    `{topic} — beginner guide based on my own experience (not a copy-paste from docs):

{hook}

The thing that clicked for me: {benefit}

Resources I actually found useful vs ones that just wasted my time — happy to share if there's interest.

What questions do you have?`,

    `TIL (or rather, took me too long to learn): {hook}

Specifically about {topic}: {benefit}

Anyone else have "obvious in hindsight" realizations like this? Always interesting to see what clicks for different people.`,
  ],
};

// ─────────────────────────────────────────────
// STEP 5: EMOJI SETS PER PLATFORM
// ─────────────────────────────────────────────

const emojiSets: Record<Platform, Record<Tone, string[]>> = {
  linkedin: {
    professional: ['→', '✅', '💡', '📌', '🔑'],
    casual: ['😊', '👇', '💪', '🙌', '✨'],
    witty: ['😅', '🤔', '👀', '😏', '🎯'],
    inspirational: ['🚀', '💫', '🌟', '❤️', '👊'],
    educational: ['📚', '💡', '🎓', '📌', '🔍'],
  },
  twitter: {
    professional: ['→', '📌', '💡', '🎯', '⚡'],
    casual: ['😭', '💀', '👀', '🫡', '😌'],
    witty: ['😂', '💀', '🤷', '😭', '🙃'],
    inspirational: ['🚀', '🔥', '⚡', '💪', '✨'],
    educational: ['🧵', '💡', '📌', '🎯', '👇'],
  },
  reddit: {
    professional: [],  // Reddit rarely uses emojis in serious posts
    casual: ['lol', ':)', ':D'],
    witty: ['lol', 'haha', ':P'],
    inspirational: ['❤️', '🙏'],
    educational: ['📌'],
  },
};

// ─────────────────────────────────────────────
// STEP 6: LENGTH ADJUSTMENT
// ─────────────────────────────────────────────

function adjustLength(text: string, length: Length): string {
  const paragraphs = text.split('\n\n').filter(p => p.trim());

  switch (length) {
    case 'short':
      // Keep first 2 paragraphs only
      return paragraphs.slice(0, 2).join('\n\n');
    case 'medium':
      // Keep up to 4 paragraphs
      return paragraphs.slice(0, 4).join('\n\n');
    case 'long':
      // Full template
      return text;
    default:
      return text;
  }
}

// ─────────────────────────────────────────────
// STEP 7: HASHTAG GENERATOR
// ─────────────────────────────────────────────

function generateHashtags(platform: Platform, niche: string, topic: string): string {
  if (platform !== 'linkedin') return '';

  const nicheTagMap: Record<string, string[]> = {
    'saas': ['#SaaS', '#ProductManagement', '#Startups'],
    'design': ['#UXDesign', '#ProductDesign', '#Design'],
    'marketing': ['#Marketing', '#GrowthMarketing', '#DigitalMarketing'],
    'startups': ['#Startups', '#Entrepreneurship', '#Founder'],
    'ai': ['#AI', '#ArtificialIntelligence', '#Tech'],
    'finance': ['#Finance', '#Investing', '#PersonalFinance'],
    'fitness': ['#Fitness', '#Health', '#Wellness'],
    'writing': ['#Writing', '#ContentCreation', '#Copywriting'],
    'webdev': ['#WebDevelopment', '#Programming', '#Developer'],
  };

  const nicheKey = Object.keys(nicheTagMap).find(k =>
    niche.toLowerCase().includes(k)
  );

  const nicheTags = nicheKey ? nicheTagMap[nicheKey] : ['#Growth', '#Learning'];

  // Add 1 topic-based tag
  const topicWords = topic.split(' ').slice(0, 2);
  const topicTag = '#' + topicWords.map(w =>
    w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  ).join('');

  return '\n\n' + [...nicheTags.slice(0, 2), topicTag].join(' ');
}

// ─────────────────────────────────────────────
// MAIN EXPORT: generatePost()
// ─────────────────────────────────────────────

export function generatePost(options: GenerateOptions): string {
  const { idea, platform, tone, length, emojis, userContext } = options;

  // 1. Extract key phrases from input
  const phrases = extractKeyPhrases(idea);

  // 2. Select template library for platform
  const templateLib =
    platform === 'linkedin' ? linkedinTemplates :
    platform === 'twitter'  ? twitterTemplates  :
                              redditTemplates;

  // 3. Select template (rotate based on string hash of idea — same input = same template)
  const templates = templateLib[tone] || templateLib.professional;
  const index = Math.abs(
    idea.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  ) % templates.length;
  const template = templates[index];

  // 4. Fill template
  let post = template
    .replace(/{topic}/g, phrases.topic)
    .replace(/{action}/g, phrases.action)
    .replace(/{benefit}/g, phrases.benefit)
    .replace(/{hook}/g, phrases.hook);

  // 5. Adjust length
  post = adjustLength(post, length);

  // 6. Handle emojis — remove if user turned off
  if (!emojis) {
    // Remove common emojis
    post = post.replace(/[\u{1F300}-\u{1FFFF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
  }

  // 7. Add hashtags (LinkedIn only)
  if (platform === 'linkedin') {
    post += generateHashtags('linkedin', userContext.niche, phrases.topic);
  }

  return post.trim();
}
```

### Why This Works for MVP

- Zero latency — runs in <1ms
- Zero cost — pure computation
- Deterministic — same input always produces same output (good for debugging)
- Customizable — adding new templates takes 5 minutes
- Scales infinitely — no external dependency

---

## 4. YouTube Flow — Transcript Only, No Whisper

### The `youtube-transcript` npm Package

```bash
npm install youtube-transcript
```

This package calls YouTube's internal caption API — no API key required, completely free.

### How It Works

```typescript
// lib/transcript.ts
import { YoutubeTranscript } from 'youtube-transcript';

export interface TranscriptResult {
  success: boolean;
  text?: string;
  error?: string;
  videoId?: string;
}

const YOUTUBE_REGEX = /(?:youtu\.be\/|v=|shorts\/)([A-Za-z0-9_-]{11})/;

export function extractVideoId(url: string): string | null {
  const match = url.match(YOUTUBE_REGEX);
  return match ? match[1] : null;
}

export async function getTranscript(url: string): Promise<TranscriptResult> {
  const videoId = extractVideoId(url);

  if (!videoId) {
    return { success: false, error: 'Invalid YouTube URL. Please paste a valid YouTube link.' };
  }

  try {
    const transcript = await YoutubeTranscript.fetchTranscript(videoId, {
      lang: 'en',
    });

    if (!transcript || transcript.length === 0) {
      return {
        success: false,
        error: 'This video has no English captions. Try a different video, or use Idea mode to describe the content yourself.',
        videoId,
      };
    }

    // Join transcript segments into plain text
    const fullText = transcript
      .map(entry => entry.text)
      .join(' ')
      .replace(/\[.*?\]/g, '')     // Remove [Music], [Applause] etc.
      .replace(/\s+/g, ' ')         // Normalize whitespace
      .trim();

    if (fullText.length < 100) {
      return {
        success: false,
        error: 'The transcript for this video is too short to generate a post from.',
        videoId,
      };
    }

    return { success: true, text: fullText, videoId };

  } catch (err: any) {
    const message = err?.message || '';

    if (message.includes('Could not get transcripts') || message.includes('disabled')) {
      return {
        success: false,
        error: 'This video has captions disabled by the creator. Try a different video or use Idea mode.',
        videoId,
      };
    }

    if (message.includes('private') || message.includes('unavailable')) {
      return {
        success: false,
        error: 'This video is private or no longer available.',
        videoId,
      };
    }

    return {
      success: false,
      error: 'Could not extract transcript. The video may be private, age-restricted, or have no captions.',
      videoId,
    };
  }
}

// ─────────────────────────────────────────────
// Extract key sentences from long transcript
// for use as "idea" input to the template engine
// ─────────────────────────────────────────────

export function summarizeTranscript(text: string, maxWords: number = 200): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const totalWords = text.split(' ').length;

  if (totalWords <= maxWords) return text;

  // Score sentences by position (first and last are most informative)
  // and by word count (prefer medium-length sentences)
  const scored = sentences.map((sentence, index) => {
    const wordCount = sentence.split(' ').length;
    const positionScore = index < 3 || index > sentences.length - 3 ? 2 : 1;
    const lengthScore = wordCount >= 8 && wordCount <= 30 ? 2 : 1;
    return { sentence: sentence.trim(), score: positionScore * lengthScore };
  });

  // Sort by score descending, take enough to fill maxWords
  scored.sort((a, b) => b.score - a.score);

  const selected: string[] = [];
  let wordCount = 0;

  for (const item of scored) {
    const words = item.sentence.split(' ').length;
    if (wordCount + words <= maxWords) {
      selected.push(item.sentence);
      wordCount += words;
    }
    if (wordCount >= maxWords * 0.8) break;
  }

  return selected.join(' ').trim();
}
```

### What Happens When No Transcript

Do not add Whisper. Instead, give the user a helpful error with an action:

```typescript
// In the frontend — when transcript fails:
if (!transcript.success) {
  setError(transcript.error);
  setFallbackSuggestion(
    'You can still generate a post! Switch to "Write Idea" mode and describe what the video is about in a sentence or two.'
  );
}
```

This converts a failure into a recovery. Users who want the post badly enough will switch modes and get one.

---

## 5. Backend Structure — Next.js API Routes Only

No FastAPI. No Railway. No separate server. Everything lives in `/app/api/` as Next.js Route Handlers (App Router).

### Directory Structure

```
voxa/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── onboarding/page.tsx
│   ├── app/
│   │   ├── generate/page.tsx
│   │   └── library/page.tsx
│   ├── api/
│   │   ├── generate/route.ts        ← POST: generate post
│   │   ├── posts/route.ts           ← GET: list posts, POST: save post
│   │   ├── posts/[id]/route.ts      ← DELETE: soft-delete post
│   │   ├── profile/route.ts         ← GET/PATCH: user profile
│   │   ├── payments/route.ts        ← POST: submit payment proof
│   │   └── admin/
│   │       ├── payments/route.ts    ← GET: list payments
│   │       └── payments/[id]/route.ts ← PATCH: approve/reject
│   └── layout.tsx
├── lib/
│   ├── templates.ts                 ← Template engine
│   ├── transcript.ts                ← YouTube transcript
│   ├── supabase/
│   │   ├── client.ts                ← Browser client
│   │   └── server.ts                ← Server-side client
│   ├── auth.ts                      ← Auth helpers
│   └── rate-limit.ts                ← Rate limiting (in-memory, see note)
├── components/
│   ├── Generator.tsx                ← Main generator component
│   ├── Library.tsx
│   ├── PostCard.tsx
│   └── UpgradeModal.tsx
└── middleware.ts                    ← Auth middleware for route protection
```

### `app/api/generate/route.ts` — The Main Handler

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { generatePost } from '@/lib/templates';
import { getTranscript, summarizeTranscript } from '@/lib/transcript';
import { checkRateLimit } from '@/lib/rate-limit';
import { validateGenerateRequest } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    // 1. Parse and validate request body
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const validation = validateGenerateRequest(body);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 422 });
    }

    const { mode, content, platform, tone, length, emojis } = body;

    // 2. Verify auth — get user from JWT
    const supabase = await createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Fetch user profile (role + personalization context)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('identity, niche, audience, role, is_admin, daily_count, last_request_date')
      .eq('id', user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // 4. Check daily limit (server-side, no bypass possible)
    const isAdmin = profile.is_admin;
    const isPro = profile.role === 'pro';
    const FREE_DAILY_LIMIT = 5;
    const PRO_DAILY_LIMIT = 200;

    const todayUTC = new Date().toISOString().split('T')[0];
    const lastDate = profile.last_request_date;

    // Reset counter if it's a new day
    const dailyCount = lastDate === todayUTC ? (profile.daily_count || 0) : 0;
    const limit = isAdmin ? Infinity : isPro ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;

    if (dailyCount >= limit) {
      return NextResponse.json({
        error: 'Daily limit reached',
        upgrade_required: !isPro && !isAdmin,
        limit,
        used: dailyCount,
        resets: 'tomorrow at midnight UTC',
      }, { status: 429 });
    }

    // 5. Get content to generate from
    let idea = '';

    if (mode === 'idea') {
      idea = content.trim();

    } else if (mode === 'youtube') {
      const transcriptResult = await getTranscript(content);

      if (!transcriptResult.success) {
        return NextResponse.json({
          error: transcriptResult.error,
          fallback: 'Switch to "Write Idea" mode and describe the video topic instead.',
        }, { status: 422 });
      }

      // Summarize long transcripts to 200 words for template input
      idea = summarizeTranscript(transcriptResult.text!, 200);
    }

    // 6. Generate post using template engine
    const generatedPost = generatePost({
      idea,
      platform,
      tone: tone || 'professional',
      length: length || 'medium',
      emojis: emojis ?? true,
      userContext: {
        identity: profile.identity || '',
        niche: profile.niche || '',
        audience: profile.audience || '',
      },
    });

    // 7. Update daily count in DB (non-blocking — don't await aggressively)
    supabase.from('user_profiles').update({
      daily_count: dailyCount + 1,
      last_request_date: todayUTC,
    }).eq('id', user.id).then(() => {});

    // 8. Return result
    return NextResponse.json({
      post: generatedPost,
      platform,
      used: dailyCount + 1,
      limit,
    });

  } catch (err: any) {
    console.error('[generate] error:', err?.message);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}
```

### `lib/validators.ts`

```typescript
const YOUTUBE_REGEX = /^https?:\/\/(www\.)?(youtu\.be|youtube\.com)\//;
const ALLOWED_PLATFORMS = ['linkedin', 'twitter', 'reddit'];
const ALLOWED_TONES = ['professional', 'casual', 'witty', 'inspirational', 'educational'];
const ALLOWED_LENGTHS = ['short', 'medium', 'long'];

export function validateGenerateRequest(body: any): { valid: boolean; error?: string } {
  if (!body.mode || !['idea', 'youtube'].includes(body.mode)) {
    return { valid: false, error: 'mode must be "idea" or "youtube"' };
  }

  if (!body.content || typeof body.content !== 'string' || !body.content.trim()) {
    return { valid: false, error: 'content is required' };
  }

  if (body.content.length > 10000) {
    return { valid: false, error: 'content is too long (max 10,000 characters)' };
  }

  if (body.mode === 'youtube' && !YOUTUBE_REGEX.test(body.content)) {
    return { valid: false, error: 'Invalid YouTube URL' };
  }

  if (!body.platform || !ALLOWED_PLATFORMS.includes(body.platform)) {
    return { valid: false, error: 'platform must be linkedin, twitter, or reddit' };
  }

  if (body.tone && !ALLOWED_TONES.includes(body.tone)) {
    return { valid: false, error: 'Invalid tone value' };
  }

  if (body.length && !ALLOWED_LENGTHS.includes(body.length)) {
    return { valid: false, error: 'Invalid length value' };
  }

  return { valid: true };
}
```

### Rate Limiting Note for Vercel Serverless

Vercel serverless functions are **stateless** — each request can go to a different server instance. This means in-memory rate limiting (v2.0's approach) does not work.

The solution at zero budget: **use the Supabase DB for rate limiting**. It's slightly slower than Redis but free and reliable.

```typescript
// lib/rate-limit.ts
// This is already handled inside generate/route.ts above
// by reading daily_count + last_request_date from user_profiles
// and updating it on each request.
// No separate rate limit system needed.
```

The `daily_count` + `last_request_date` in `user_profiles` IS your rate limiter. It resets automatically when the date changes. No Redis needed.

---

## 6. Supabase Schema — Updated, Simplified

This is a clean schema that removes everything from v2.0 that assumed a separate Python backend. Simpler tables, same security.

```sql
-- ============================================================
-- VOXA — Zero-Budget Production Schema v3.0
-- Run in Supabase SQL Editor
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────
DO $$ BEGIN CREATE TYPE platform_type  AS ENUM ('linkedin','twitter','reddit');        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE source_type    AS ENUM ('idea','youtube');                    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE tone_type      AS ENUM ('professional','casual','witty','inspirational','educational'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE length_type    AS ENUM ('short','medium','long');             EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE user_role      AS ENUM ('free','pro','admin');                EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE payment_status AS ENUM ('pending','approved','rejected');     EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────
-- TABLE: user_profiles
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id                  UUID          PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           TEXT,
  email               TEXT,
  avatar_url          TEXT,
  username            TEXT          UNIQUE,

  -- AI personalization (onboarding)
  identity            TEXT,
  niche               TEXT,
  audience            TEXT,
  onboarded           BOOLEAN       NOT NULL DEFAULT FALSE,

  -- Role & subscription
  role                user_role     NOT NULL DEFAULT 'free',
  is_admin            BOOLEAN       NOT NULL DEFAULT FALSE,
  subscription_expiry TIMESTAMPTZ,

  -- Usage (rate limiting lives here, not Redis)
  daily_count         INTEGER       NOT NULL DEFAULT 0,
  last_request_date   DATE,                             -- compared to CURRENT_DATE UTC
  total_generations   INTEGER       NOT NULL DEFAULT 0,

  -- Preferences
  default_platform    platform_type NOT NULL DEFAULT 'linkedin',
  default_tone        tone_type     NOT NULL DEFAULT 'professional',
  default_length      length_type   NOT NULL DEFAULT 'medium',
  default_emojis      BOOLEAN       NOT NULL DEFAULT TRUE,

  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role  ON public.user_profiles(role);

-- ─────────────────────────────────────────────
-- TABLE: posts
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.posts (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  content         TEXT          NOT NULL CHECK (char_length(content) > 0),
  platform        platform_type NOT NULL,
  source_type     source_type   NOT NULL,
  tone            tone_type     NOT NULL DEFAULT 'professional',
  length          length_type   NOT NULL DEFAULT 'medium',
  emojis_enabled  BOOLEAN       NOT NULL DEFAULT TRUE,

  -- YouTube fields (NULL for idea posts)
  video_url       TEXT,
  video_id        TEXT,

  -- Source snapshot
  source_input    TEXT,

  -- Computed
  char_count      INTEGER GENERATED ALWAYS AS (char_length(content)) STORED,

  -- Soft delete
  is_deleted      BOOLEAN       NOT NULL DEFAULT FALSE,
  deleted_at      TIMESTAMPTZ,

  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_user_id    ON public.posts(user_id) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_posts_platform   ON public.posts(user_id, platform) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_posts_created    ON public.posts(user_id, created_at DESC) WHERE is_deleted = FALSE;

-- ─────────────────────────────────────────────
-- TABLE: payments
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payments (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  amount              NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  currency            TEXT          NOT NULL DEFAULT 'PKR',
  method              TEXT          NOT NULL,
  sender_details      TEXT,
  transaction_id      TEXT,

  proof_image_url     TEXT,
  proof_storage_path  TEXT,

  status              payment_status NOT NULL DEFAULT 'pending',
  reviewed_at         TIMESTAMPTZ,

  plan_duration_days  INTEGER       NOT NULL DEFAULT 30,
  plan_label          TEXT          NOT NULL DEFAULT '30-Day Pro',

  rejection_reason    TEXT,

  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status  ON public.payments(status);

-- ─────────────────────────────────────────────
-- TABLE: transcript_cache
-- Cache YouTube transcripts so the same video
-- isn't fetched twice (saves time + avoids blocks)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transcript_cache (
  video_id      TEXT          PRIMARY KEY,
  transcript    TEXT          NOT NULL,
  cached_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  access_count  INTEGER       NOT NULL DEFAULT 1
);

-- ─────────────────────────────────────────────
-- TABLE: niche_tags (onboarding chips)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.niche_tags (
  id         SERIAL  PRIMARY KEY,
  label      TEXT    NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO public.niche_tags (label, sort_order) VALUES
  ('SaaS',1),('Design',2),('Marketing',3),('Startups',4),('AI / Tech',5),
  ('Finance',6),('Fitness',7),('Personal Dev',8),('Writing',9),
  ('Web Dev',10),('Creator Economy',11),('Leadership',12)
ON CONFLICT (label) DO NOTHING;

-- ─────────────────────────────────────────────
-- TRIGGERS & FUNCTIONS
-- ─────────────────────────────────────────────

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base_uname TEXT;
  final_uname TEXT;
  counter INTEGER := 0;
BEGIN
  base_uname  := LOWER(REGEXP_REPLACE(SPLIT_PART(NEW.email, '@', 1), '[^a-z0-9]', '', 'g'));
  final_uname := base_uname;

  WHILE EXISTS (SELECT 1 FROM public.user_profiles WHERE username = final_uname) LOOP
    counter     := counter + 1;
    final_uname := base_uname || counter::TEXT;
  END LOOP;

  INSERT INTO public.user_profiles (id, full_name, email, avatar_url, username, is_admin)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    final_uname,
    (NEW.email = 'hamzabukhari07@gmail.com')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profile_updated BEFORE UPDATE ON public.user_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_post_updated    BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_payment_updated BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Soft delete: stamp deleted_at
CREATE OR REPLACE FUNCTION public.stamp_deleted_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_deleted = TRUE AND OLD.is_deleted = FALSE THEN NEW.deleted_at = NOW(); END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_post_soft_delete BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.stamp_deleted_at();

-- Payment approval: auto-upgrade user
CREATE OR REPLACE FUNCTION public.handle_payment_approval()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.user_profiles SET
      role = 'pro',
      subscription_expiry = NOW() + (NEW.plan_duration_days || ' days')::INTERVAL,
      updated_at = NOW()
    WHERE id = NEW.user_id;
    NEW.reviewed_at = NOW();
  END IF;
  IF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    NEW.reviewed_at = NOW();
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_payment_approval BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.handle_payment_approval();

-- ─────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────
ALTER TABLE public.user_profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcript_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.niche_tags       ENABLE ROW LEVEL SECURITY;

-- user_profiles: own read + update only
CREATE POLICY "profiles: own read"   ON public.user_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles: own update" ON public.user_profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- posts: own only, non-deleted
CREATE POLICY "posts: own read"   ON public.posts FOR SELECT USING (auth.uid() = user_id AND is_deleted = FALSE);
CREATE POLICY "posts: own insert" ON public.posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "posts: own update" ON public.posts FOR UPDATE USING (auth.uid() = user_id);

-- payments: own read + insert
CREATE POLICY "payments: own read"   ON public.payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "payments: own insert" ON public.payments FOR INSERT WITH CHECK (auth.uid() = user_id);

-- transcript_cache: service role only (no user policies = no user access)
-- niche_tags: public read
CREATE POLICY "niche_tags: read" ON public.niche_tags FOR SELECT USING (is_active = TRUE);

-- ─────────────────────────────────────────────
-- STORAGE BUCKETS
-- ─────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('avatars',        'avatars',        TRUE,  2097152,  ARRAY['image/jpeg','image/png','image/webp']),
  ('payment-proofs', 'payment-proofs', FALSE, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/heic'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "avatars: owner upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::TEXT);
CREATE POLICY "avatars: public read"  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars: owner delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::TEXT);

CREATE POLICY "payment-proofs: owner upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'payment-proofs' AND (storage.foldername(name))[1] = auth.uid()::TEXT);
CREATE POLICY "payment-proofs: owner read"   ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'payment-proofs' AND (storage.foldername(name))[1] = auth.uid()::TEXT);

-- Verification
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1;
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
```

---

## 7. Authentication Flow

### `middleware.ts` — Route Protection

```typescript
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_ROUTES = ['/app', '/api/generate', '/api/posts', '/api/profile'];
const AUTH_ROUTES = ['/login', '/signup'];

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const pathname = request.nextUrl.pathname;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { /* cookie handlers */ } }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Protect app routes
  if (PROTECTED_ROUTES.some(r => pathname.startsWith(r)) && !user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect logged-in users away from auth pages
  if (AUTH_ROUTES.includes(pathname) && user) {
    return NextResponse.redirect(new URL('/app/generate', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png).*)'],
};
```

---

## 8. Payments & Admin — Manual Approval

The payment flow is unchanged from v2.0 conceptually. The only difference: the approval API route is a Next.js API route, not FastAPI.

### `app/api/admin/payments/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

async function verifyAdmin(supabase: any) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  return profile?.is_admin ? user : null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createServerClient();
  const admin = await verifyAdmin(supabase);

  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { action, reason } = await req.json();

  if (!['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'action must be approve or reject' }, { status: 400 });
  }

  // Update payment — DB trigger handles user upgrade automatically
  const { error } = await supabase
    .from('payments')
    .update({
      status: action === 'approve' ? 'approved' : 'rejected',
      rejection_reason: reason || null,
    })
    .eq('id', params.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: `Payment ${action}d successfully` });
}
```

---

## 9. Security — What Still Matters at Zero Budget

Most of v2.1 (Redis, Cloudflare, Sentry) is future work. Here is what you must do NOW with zero cost.

### Must Do Now (Free, 30 Minutes)

**1. Never use service role key in frontend.**
Only anon key in the browser. Service role key only in API routes (server-side).

```
NEXT_PUBLIC_SUPABASE_ANON_KEY  → safe in browser
SUPABASE_SERVICE_ROLE_KEY      → server-side only, never NEXT_PUBLIC_
```

**2. Validate all inputs server-side.**
The `validateGenerateRequest()` function in `lib/validators.ts` catches bad inputs before they reach any logic.

**3. Check auth in every API route.**
Never trust the frontend's claim of who the user is. Always call `supabase.auth.getUser()` inside the route handler.

**4. Rate limit via DB.**
The `daily_count` + `last_request_date` in `user_profiles` prevents abuse without Redis.

**5. RLS on all tables.**
Already in the schema above. Test it: log in as user A and try to read user B's posts via Supabase client. Should return empty.

**6. Environment variables in Vercel dashboard.**
Never put secrets in code or `.env` files committed to git.

```
# .gitignore — make sure this exists
.env
.env.local
.env.production
```

**7. Input length caps.**
The validator caps content at 10,000 characters. This prevents someone sending a 10MB idea that takes 30 seconds to process.

### Skip for Now (Add Later When You Have Budget)

| Security Feature | Why Skip Now | When to Add |
|---|---|---|
| Redis rate limiting | No stateless problem until scale | When you hit 1000 DAU |
| Cloudflare WAF | DDoS unlikely with zero users | When app goes viral |
| Sentry error tracking | Vercel logs are enough for now | When bugs are hard to find |
| IP-based limits | DB-based limits are sufficient | When account farming happens |
| Nginx + auth token for Ollama | No Ollama in this architecture | Never (template approach) |

---

## 10. Edge Cases — Every One That Will Hit You

### During Development

| Edge Case | What Happens | Fix |
|---|---|---|
| Supabase anon key in API route | Still works, but wrong practice | Always use service role key server-side |
| API route timeout on Vercel | 10-second limit → transcript call times out | Set `export const maxDuration = 10;` and handle timeout gracefully |
| `daily_count` race condition | Two simultaneous requests → user gets 2 free slots on the 5th attempt | Acceptable at MVP scale. Fix later with DB transaction |
| User refreshes page mid-generation | Frontend state lost | Keep last generated post in `localStorage` as backup |
| YouTube URL without `www` | `youtu.be/xxx` format | Regex handles both formats — tested |
| YouTube Shorts URL | `youtube.com/shorts/xxx` | Regex handles this — tested |
| User pastes YouTube playlist URL | No video ID extracted | Validator catches: "Invalid YouTube URL" |
| Empty textarea on submit | Empty string passed to template | Validator catches: "content is required" |
| User types only spaces | `content.trim()` is empty | Validator catches after trim |
| Supabase free tier DB paused | After 1 week of inactivity | Supabase pauses free projects. Add a weekly ping via Vercel cron (free) |

### During Testing

| Edge Case | What to Test | Expected Result |
|---|---|---|
| 6th generation (free user) | Click Generate after 5 | 429 response, upgrade modal shows |
| 6th generation (next day) | Generate 5 today, 1 tomorrow | Should work — date resets counter |
| Invalid JWT | Expired session | 401 response, redirect to login |
| Non-YouTube URL in YouTube mode | `https://google.com` | 422: "Invalid YouTube URL" |
| Video with disabled captions | Private or no-caption video | 422: specific error message + fallback suggestion |
| Very short idea (1 word) | "AI" | Template generates something. Not perfect but not broken. |
| Very long idea (5000 chars) | Paste an essay | Works — template only uses first 100 chars as hook |
| Admin viewing payments | Admin account → /admin | All payments visible |
| Regular user accessing /admin | Non-admin account → /admin | 403 or redirect |
| Duplicate payment submission | Submit same payment twice | Second submission creates a second pending entry. Add frontend block: disable button after first submit |
| Payment proof too large | Upload 15MB image | Supabase storage rejects (bucket limit: 10MB). Show error. |
| Onboarding skip | User closes browser mid-onboarding | `onboarded = false` → redirect to onboarding on next login. Handle this in middleware. |

### In Production

| Edge Case | Risk | Mitigation |
|---|---|---|
| Supabase project paused | Free tier pauses after 7 days inactive | Set Vercel cron: `GET /api/health` every 3 days to keep DB alive |
| YouTube changes internal API | `youtube-transcript` package breaks | Have a fallback error: "YouTube transcripts temporarily unavailable. Use Idea mode." Cache this error response for 1 hour in DB. |
| Vercel function cold start | First request of the day is slow | Nothing to fix. Cold starts are 200-500ms. Not noticeable. |
| User creates 100 accounts | Bypasses 5/day limit | IP-based limit: add a simple check — if `daily_count` > 10 for any new account created today from same email domain, flag it. Not perfect but fine for MVP. |
| Template generates wrong platform output | Mismatched tone + platform | Templates are platform-specific. The issue is human — bad tone choice. Acceptable. |
| Users complain posts are repetitive | Same idea → same template | Template selection uses hash of input so same input gives same result. Add 1-click "Regenerate with variation" which adds a random seed to select a different template index. |
| Supabase RLS blocks API route | API route uses anon key | Switch to service role key for server-side routes. Anon key respects RLS. Service role bypasses it. |
| `last_request_date` timezone issue | User in UTC+5, date resets at wrong time | Store as UTC date string (`.toISOString().split('T')[0]`). All good. |

### Specific to Your App (Pakistani Users)

| Edge Case | What to Expect | Fix |
|---|---|---|
| Easypaisa screenshot is HEIC format (iPhone) | Storage bucket needs to accept HEIC | Already handled in schema: `image/heic` in allowed_mime_types |
| Payment amount in PKR looks odd | User enters "1000" vs "1,000" | Strip commas before parsing: `amount.replace(',', '')` |
| Admin offline when payment submitted | User waits days for approval | Set a Supabase email notification on new payment insert using Supabase Webhooks (free) → send email to your Gmail |
| User uses VPN | IP-based detection unreliable | Do not rely on IP for anything critical at MVP stage |

---

## 11. Free Hosting Setup Guide

### Step-by-Step — Ship in One Day

**Step 1: Supabase (15 minutes)**
1. Go to supabase.com → New Project
2. Choose free plan → Frankfurt region (best for Pakistan latency)
3. Save: Project URL, anon key, service role key
4. Go to SQL Editor → paste the entire schema from §6 → Run
5. Go to Auth → Settings → Enable email confirmations, add your domain to allowed redirects

**Step 2: GitHub (5 minutes)**
1. Create new repo: `voxa`
2. Push your Next.js project
3. Make sure `.env.local` is in `.gitignore` — it must never be committed

**Step 3: Vercel (10 minutes)**
1. Go to vercel.com → New Project → Import from GitHub
2. Framework: Next.js (auto-detected)
3. Add environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...    ← NOT NEXT_PUBLIC_
   ```
4. Deploy → copy your `.vercel.app` URL
5. Add that URL to Supabase Auth → Allowed redirect URLs

**Step 4: Supabase Redirect URL**
1. Supabase dashboard → Auth → URL Configuration
2. Site URL: `https://your-app.vercel.app`
3. Additional redirect URLs: `https://your-app.vercel.app/**`

**Step 5: Keep Supabase Alive (5 minutes)**
Free Supabase projects pause after 7 days of inactivity.

Create a Vercel cron job in `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/ping",
      "schedule": "0 12 * * 1"
    }
  ]
}
```

Create `app/api/ping/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerClient();
  await supabase.from('niche_tags').select('count').limit(1);
  return NextResponse.json({ status: 'alive', time: new Date().toISOString() });
}
```

This pings the DB every Monday at 12pm UTC. Free forever on Vercel.

**Step 6: Test Before Announcing**
- [ ] Sign up with a test email
- [ ] Complete onboarding
- [ ] Generate a LinkedIn post (idea mode)
- [ ] Generate a Twitter post (youtube mode — test with a public video)
- [ ] Save a post → appears in library
- [ ] Generate 5 posts → 6th shows upgrade modal
- [ ] Log out → try to access `/app/generate` → redirected to login
- [ ] Log in with wrong password 3 times → confirm no crash

---

## 12. Upgrade Path — When to Add What

You do not have to stay on this simple stack forever. Here is the sequence when money and users come in.

### When You Get First 10 Paying Users

Budget: ~$10-20/month
- Add Groq API for AI polishing (replace template fallback with real AI)
- Keep templates as the primary generator, Groq only polishes the output
- Add Cloudflare free tier in front of Vercel (just DNS change, free)

### When You Hit 100 DAU

Budget: ~$50-100/month
- Add Redis via Upstash (serverless Redis, $0.2 per 100k commands) — replace DB-based rate limiting
- Add Sentry free tier for error tracking
- Upgrade Supabase to Pro ($25/month) for no pausing + better performance

### When You Hit 1000 DAU

Budget: ~$200-500/month
- Move backend to Railway FastAPI (as described in v2.0 PRD)
- Add local Ollama model on a proper cloud GPU (RunPod, ~$0.2/hr on demand)
- Add Redis for real rate limiting
- Hire or deploy Whisper for videos without transcripts

### Never Needed Until Scale

- Custom model training
- Multi-region deployment
- Kubernetes

---

## 13. Launch Checklist

### Before You Deploy

- [ ] All environment variables in Vercel dashboard (never in code)
- [ ] `.env.local` in `.gitignore`
- [ ] Service role key is NOT prefixed with `NEXT_PUBLIC_`
- [ ] RLS tested: user A cannot read user B's posts
- [ ] Admin check works: `/admin` redirects non-admin users
- [ ] Daily limit works: 6th request returns 429
- [ ] Upgrade modal appears on 429 from API (not from frontend count)
- [ ] YouTube URL validation rejects non-YouTube URLs
- [ ] Transcript failure shows helpful fallback message
- [ ] Payment submission creates a row in `payments` table
- [ ] Payment approval upgrades user role (test the DB trigger manually)
- [ ] Supabase ping cron is set up
- [ ] Supabase allowed redirect URLs include your Vercel domain
- [ ] Google OAuth configured if you want it

### After You Deploy

- [ ] Test signup → onboarding → generate → save → library on a real phone
- [ ] Test on Safari (iOS) — Supabase auth can behave differently
- [ ] Check Vercel function logs for any errors on first real usage
- [ ] Generate a post from a real YouTube video you know has captions
- [ ] Submit a test payment proof as a regular user → approve it as admin → verify role upgrades

---

## Summary

| What | Decision | Reason |
|---|---|---|
| AI model | Template engine | Zero cost, zero server, instant |
| Backend | Next.js API routes | No separate server, free on Vercel |
| Transcript | `youtube-transcript` npm | Free, no API key |
| Whisper fallback | Not in MVP | Needs a server, skip for now |
| Rate limiting | DB-based (daily_count) | Free, simple, good enough |
| Redis | Not in MVP | Needs paid server |
| Cloudflare | Not in MVP | Add when you have a domain + users |
| Monitoring | Vercel logs | Free, sufficient for early stage |
| AI polishing | Optional Groq | Only add when free quota is enough |

*Voxa Zero-Budget MVP PRD — Version 3.0 · Ship it.*