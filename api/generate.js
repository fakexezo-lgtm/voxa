/**
 * POST /api/generate
 * 
 * Penvox v4.1 — Main Generation Endpoint
 * 
 * Flow:
 * 1. Verify JWT
 * 2. Validate input (Zod)
 * 3. Check rate limit
 * 4. Extract transcript (if YouTube mode)
 * 5. Try Groq AI (primary engine)
 * 6. On Groq failure → Template fallback
 * 7. Increment usage
 * 8. Return { post, source: "ai" | "template", usage }
 */

import { z } from 'zod';
import Groq from 'groq-sdk';
import { verifyAuth } from './lib/auth.js';
import { checkRateLimit, incrementUsage } from './lib/rate-limit.js';
import { extractVideoId, fetchTranscript, cleanTranscript, summarizeTranscript } from './lib/transcript.js';
import { generateTemplatePost } from './lib/template-engine/index.js';

// Input validation schema
const GenerateSchema = z.object({
  idea: z.string().max(5000).optional(),
  // Use a regex for URL to be more lenient with formats like youtu.be or missing https
  url: z.string().max(500).optional().refine(val => {
    if (!val) return true;
    try { new URL(val.includes('://') ? val : `https://${val}`); return true; } 
    catch { return false; }
  }, { message: "Invalid URL format" }),
  transcript: z.string().max(10000).optional(),
  tone: z.enum(['Professional', 'Casual', 'Witty', 'Inspirational', 'Educational', 'Controversial']).default('Professional'),
  emoji: z.boolean().default(true),
  chars: z.coerce.number().min(50).max(2000).default(250),
}).refine(data => data.idea || data.url || data.transcript, {
  message: 'Please provide an idea, YouTube URL, or transcript',
});

// Groq client — lazy init (only if key exists)
let groqClient = null;
function getGroq() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

/**
 * Build the system prompt for Groq based on platform and tone.
 */
function buildSystemPrompt(platform, tone, charLimit, useEmoji) {
  const platformGuide = {
    linkedin: 'LinkedIn — professional networking. Use line breaks for readability. Include a call-to-action question at the end.',
    twitter: 'Twitter/X — concise and punchy. Max 280 chars ideally. Use threads format if needed.',
    reddit: 'Reddit — authentic and conversational. Write as a community member, not a marketer. Include "Edit:" or "TL;DR" if appropriate.',
  };

  return `You are Penvox, an expert social media content creator.

PLATFORM: ${platformGuide[platform] || platformGuide.linkedin}
TONE: ${tone}
TARGET LENGTH: ~${charLimit} characters
EMOJIS: ${useEmoji ? 'Use sparingly and naturally' : 'Do NOT use any emojis'}

RULES:
- Write ONLY the post content. No explanations, no "Here's your post:", no meta-commentary.
- Make it feel human-written, not AI-generated.
- Include a strong opening hook that stops the scroll.
- Match the platform's native writing style.
- Be specific and actionable, not generic.
- End with engagement (question, CTA, or thought-provoker).

Output ONLY the post text. Nothing else.`;
}

/**
 * Generate posts using Groq AI for all 3 platforms.
 */
async function generateWithGroq(content, tone, charLimit, useEmoji) {
  const groq = getGroq();
  if (!groq) return null;

  const platforms = ['linkedin', 'twitter', 'reddit'];
  const results = {};

  // Generate all 3 platforms in parallel
  const promises = platforms.map(async (platform) => {
    try {
      const completion = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: buildSystemPrompt(platform, tone, charLimit, useEmoji) },
          { role: 'user', content: `Create a ${platform} post about: ${content}` },
        ],
        temperature: 0.8,
        max_tokens: 1024,
        top_p: 0.9,
      });

      const text = completion.choices?.[0]?.message?.content?.trim();
      if (!text || text.length < 20) {
        throw new Error('Empty or too-short response from Groq');
      }
      return { platform, text };
    } catch (err) {
      console.error(`[Penvox Groq] ${platform} generation failed:`, err.message);
      return { platform, text: null, error: err.message };
    }
  });

  const settled = await Promise.all(promises);

  let allFailed = true;
  for (const result of settled) {
    if (result.text) {
      results[result.platform] = result.text;
      allFailed = false;
    }
  }

  if (allFailed) return null;

  // Fill any missing platforms with template fallback
  if (!results.linkedin || !results.twitter || !results.reddit) {
    const templateFallback = generateTemplatePost(content, tone, useEmoji);
    if (!results.linkedin) results.linkedin = templateFallback.linkedin;
    if (!results.twitter) results.twitter = templateFallback.twitter;
    if (!results.reddit) results.reddit = templateFallback.reddit;
  }

  return results;
}

// ─────────────────────────────────────────────
// HANDLER
// ─────────────────────────────────────────────

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, x-client-info, apikey');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // 1. Verify JWT
  const auth = await verifyAuth(req);
  if (!auth.success) {
    return res.status(auth.statusCode).json({ error: auth.error });
  }

  // 2. Validate input
  let input;
  try {
    input = GenerateSchema.parse(req.body);
  } catch (err) {
    const messages = err.errors?.map(e => e.message).join(', ') || 'Invalid input';
    return res.status(422).json({ error: messages });
  }

  // 3. Check rate limit
  const rateCheck = await checkRateLimit(auth.userId, auth.email);
  if (!rateCheck.allowed) {
    return res.status(429).json({
      error: 'Daily limit reached. Please upgrade to Pro for unlimited access.',
      upgrade_required: true,
      limit: rateCheck.limit,
      used: rateCheck.used,
    });
  }

  try {
    let ideaContent = input.transcript || input.idea || '';
    let transcriptText = null;

    // 4. YouTube transcript extraction
    if (!ideaContent && input.url) {
      const videoId = extractVideoId(input.url);
      if (!videoId) {
        return res.status(422).json({ error: 'Invalid YouTube URL. Please paste a valid YouTube link.' });
      }

      const result = await fetchTranscript(videoId);
      if (result.error || !result.text) {
        return res.status(422).json({
          error: 'CAPTIONS_UNAVAILABLE',
          message: 'Captions are unavailable for this video. Try pasting the transcript manually or describe the video content.',
        });
      }

      transcriptText = cleanTranscript(result.text);
      ideaContent = summarizeTranscript(transcriptText, 200);
    }

    if (!ideaContent || ideaContent.trim().length < 3) {
      return res.status(422).json({ error: 'Content is required. Please provide an idea or YouTube link.' });
    }

    // 5. Try Groq AI (primary engine)
    let post = null;
    let source = 'ai';

    try {
      post = await generateWithGroq(ideaContent, input.tone, input.chars, input.emoji);
    } catch (groqError) {
      console.error('[Penvox] Groq generation failed entirely:', groqError.message);
      post = null;
    }

    // 6. Template fallback if Groq failed
    if (!post) {
      console.log('[Penvox] Falling back to template engine');
      post = generateTemplatePost(ideaContent, input.tone, input.emoji);
      source = 'template';
    }

    // 7. Increment usage
    const newCount = await incrementUsage(auth.userId);

    // 8. Return response
    return res.status(200).json({
      post,
      source,
      model: source === 'ai' ? 'llama-3.1-8b-instant' : 'template-engine',
      used: newCount,
      remaining: rateCheck.isFree ? Math.max(0, 5 - newCount) : 'unlimited',
      ...(transcriptText ? { transcript: transcriptText } : {}),
    });

  } catch (err) {
    console.error('[Penvox API] Unexpected error:', err);
    return res.status(500).json({ error: 'Internal server error. Please try again.' });
  }
}
