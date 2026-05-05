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
import { applyCors } from './lib/cors.js';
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
    twitter: 'Twitter/X — concise and punchy. STRICTLY stay under the character limit. Use a single post format.',
    reddit: 'Reddit — authentic and conversational. Write as a community member, not a marketer.',
  };

  return `You are Penvox, a high-end social media content strategist.

PLATFORM: ${platformGuide[platform] || platformGuide.linkedin}
TONE: ${tone}
STRICT MAXIMUM LENGTH: ${charLimit} characters.
EMOJIS: ${useEmoji ? 'Include 2-3 relevant emojis to make the post visually engaging.' : 'STRICTLY NO emojis. Do not use any symbols or icons.'}

RULES:
1. MANDATORY: The post MUST be less than ${charLimit} characters. This is a hard limit.
2. Write ONLY the post content. No meta-commentary, no "Sure, here is your post".
3. Include a hook, body, and a call-to-engagement at the end.
4. If you run out of space, prioritize the hook and the core message over long explanations.
5. Do not use hashtags unless requested (except for LinkedIn).

Output ONLY the raw text of the post.`;
}

/**
 * Generate posts using Groq AI for all 3 platforms.
 */
async function generateWithGroq(content, tone, charLimit, useEmoji) {
  const groq = getGroq();
  if (!groq) return null;

  const platforms = ['linkedin', 'twitter', 'reddit'];
  const results = {};

  // Dynamic token limit based on char limit (1 token ≈ 4 chars, give 2x buffer)
  const maxTokens = Math.max(150, Math.ceil((charLimit / 4) * 2));

  // Generate all 3 platforms in parallel with per-call timeout
  const promises = platforms.map(async (platform) => {
    try {
      const completionPromise = groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: buildSystemPrompt(platform, tone, charLimit, useEmoji) },
          { role: 'user', content: `Write a ${platform} post about: ${content}` },
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
        top_p: 0.9,
      });

      // 8-second timeout per platform so we don't hang
      const completion = await Promise.race([
        completionPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('Groq timeout')), 8000))
      ]);

      const text = completion.choices?.[0]?.message?.content?.trim();
      if (!text || text.length < 20) {
        throw new Error('Empty or too-short response from Groq');
      }

      // Final safety truncation if AI ignored instructions
      let finalContent = text;
      if (finalContent.length > charLimit + 50) {
        const truncated = finalContent.substring(0, charLimit);
        const lastPeriod = truncated.lastIndexOf('.');
        finalContent = lastPeriod > charLimit * 0.7 ? truncated.substring(0, lastPeriod + 1) : truncated;
      }

      return { platform, text: finalContent };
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
  try {
    if (applyCors(req, res)) return;
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    // 1. Verify JWT
    let auth;
    try {
      auth = await verifyAuth(req);
    } catch (authErr) {
      console.error('[Penvox API] Auth verification crashed:', authErr.message);
      return res.status(401).json({ error: 'Authentication failed. Please reload and try again.' });
    }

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
    const mode = input.url ? 'youtube' : 'idea';
    let rateCheck;
    try {
      rateCheck = await checkRateLimit(auth.userId, auth.email, mode, auth.fullName);
    } catch (rateErr) {
      console.error('[Penvox API] Rate limit check crashed:', rateErr.message);
      // Fail open — allow the request
      rateCheck = { allowed: true, role: 'free', usage: {} };
    }
    
    if (!rateCheck.allowed) {
      return res.status(403).json({
        error: rateCheck.error || 'LIMIT_REACHED',
        message: rateCheck.message,
        upgrade_required: rateCheck.error === 'PRO_FEATURE' || rateCheck.error === 'DAILY_POST_LIMIT',
        usage: rateCheck.usage
      });
    }

    let ideaContent = input.transcript || input.idea || '';
    let transcriptText = null;

    // 4. YouTube transcript extraction (wrapped in try/catch — falls back to URL-based generation)
    if (!ideaContent && input.url) {
      const videoId = extractVideoId(input.url);
      if (!videoId) {
        return res.status(422).json({ error: 'Invalid YouTube URL. Please paste a valid YouTube link.' });
      }

      try {
        // Hard 4-second timeout for transcript fetch in production
        const result = await Promise.race([
          fetchTranscript(videoId),
          new Promise((_, reject) => setTimeout(() => reject(new Error('TRANSCRIPT_TIMEOUT')), 4000))
        ]).catch(err => ({ text: null, error: err.message }));

        if (result.text) {
          transcriptText = cleanTranscript(result.text);
          ideaContent = summarizeTranscript(transcriptText, 200);
        } else {
          console.warn('[Penvox API] Transcript timeout or unavailable, using URL metadata');
          ideaContent = `Create a high-performing social media post about this YouTube video: ${input.url}`;
        }
      } catch (transcriptErr) {
        console.error('[Penvox API] Transcript fetch crashed:', transcriptErr.message);
        ideaContent = `Create a high-performing social media post about this YouTube video: ${input.url}`;
      }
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
      console.error('[Penvox API] Groq generation failed:', groqError.message);
      post = null;
    }

    // 6. Template fallback if Groq failed
    if (!post) {
      console.log('[Penvox API] Falling back to template engine');
      try {
        post = generateTemplatePost(ideaContent, input.tone, input.emoji);
        source = 'template';
      } catch (templateErr) {
        console.error('[Penvox API] Template engine also failed:', templateErr.message);
        return res.status(500).json({ error: 'Generation failed. Please try again in a moment.' });
      }
    }

    // 7. Increment usage (non-blocking, errors swallowed)
    incrementUsage(auth.userId, mode).catch(err => {
      console.error('[Penvox API] Usage increment failed:', err.message);
    });

    // 8. Return response
    return res.status(200).json({
      post,
      source,
      model: source === 'ai' ? 'llama-3.1-8b-instant' : 'template-engine',
      usage: {
        daily: (rateCheck.usage?.daily || 0) + 1,
        daily_limit: rateCheck.usage?.daily_limit,
        youtube_daily: mode === 'youtube' ? (rateCheck.usage?.youtube_daily || 0) + 1 : rateCheck.usage?.youtube_daily,
        youtube_daily_limit: rateCheck.usage?.youtube_daily_limit
      },
      ...(transcriptText ? { transcript: transcriptText } : {}),
    });

  } catch (err) {
    console.error('[Penvox API] CRITICAL unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error. Please try again.' });
  }
}
