/**
 * Template Engine Orchestrator
 * Fallback content generation when Groq AI is unavailable.
 * Produces honest, source-labeled output using templates + hooks + variations.
 */

import { parseInput } from './input-parser.js';
import { selectHook } from './hook-selector.js';
import { applyVariations } from './variation-engine.js';

// ─────────────────────────────────────────────
// IN-MEMORY TEMPLATE LIBRARY (hardcoded fallback)
// ─────────────────────────────────────────────

const TEMPLATES = {
  linkedin: {
    professional: [
      `{hook}\n\nHere's what I've learned:\n\n→ It changes how you approach {topic}\n→ The results speak for themselves\n→ The key is consistency\n\nMost people overlook this. Don't be one of them.\n\nWhat's your experience with {topic}?`,
      `I've been {mainVerb} {topic} recently, and I have to share something.\n\nThe biggest mistake people make is thinking it's complicated.\n\nIt's not.\n\nThree things that actually matter:\n\n1. Start before you feel ready\n2. Focus on fundamentals, not trends\n3. Measure what matters\n\nTag someone who needs to hear this.`,
      `{benefit}\n\nThis is the kind of insight that takes years to learn.\n\nThe lesson? {topic} rewards those who pay attention.\n\nI'm still learning. But this changed my perspective.\n\nWhat's one thing {topic} has taught you?`,
    ],
    casual: [
      `okay so I just discovered something about {topic} and I had to share 😅\n\n{hook}\n\nhonestly didn't expect it to be this good\n\nanyone else been sleeping on this??`,
      `real talk about {topic}:\n\n{benefit}\n\nno fluff, no fancy words — just what actually works\n\ndrop a comment if you've had a similar experience 👇`,
    ],
    witty: [
      `Hot take: {topic} is the most underrated thing in your industry.\n\nEveryone's busy chasing the shiny new thing while ignoring the fundamentals.\n\n{hook}\n\nRevolutionary concept, I know.\n\n(Save this for when your colleagues finally catch up.)`,
    ],
    inspirational: [
      `{hook}\n\nThis is the moment people underestimate.\n\nThe truth about {topic}:\nIt doesn't require a perfect plan.\nIt doesn't require the right time.\nIt doesn't require everything to be in order.\n\nIt requires you to start.\n\nWho needed to read this today? 👇`,
    ],
    educational: [
      `Everything you need to know about {topic} in 60 seconds:\n\nThe basics:\n→ {hook}\n→ The core principle is simple: {benefit}\n→ Start here, not at the advanced stuff\n\nCommon mistakes to avoid:\n→ Overcomplicating the fundamentals\n→ Skipping the boring parts\n→ Comparing your chapter 1 to someone's chapter 20\n\nSave this for later. You'll need it.`,
    ],
  },
  twitter: {
    professional: [
      `{topic} is more important than most people realize.\n\n{benefit}\n\nThe difference between those who get it and those who don't: attention to detail.`,
      `Unpopular opinion: {hook}\n\nThe data backs this up.\nThe results back this up.\n\nAct accordingly.`,
    ],
    casual: [
      `genuinely obsessed with {topic} rn\n\n{benefit}\n\nsend help 😭`,
    ],
    witty: [
      `{topic}: underrated.\nComplaining about {topic}: overrated.\n\n{benefit}\n\nMath checks out.`,
      `Hot take: {hook}\n\nI said what I said.`,
    ],
    inspirational: [
      `{hook}\n\nSmall actions. Big results.\n\nDon't overthink it. Start.`,
    ],
    educational: [
      `{topic} in 4 bullet points:\n\n• {hook}\n• {benefit}\n• Consistency matters more than intensity\n• Start before you feel ready\n\nThread incoming 🧵`,
    ],
  },
  reddit: {
    professional: [
      `I've been {mainVerb} {topic} for a while now and wanted to share some observations.\n\n{hook}\n\nThe main thing I've noticed: {benefit}\n\nHas anyone else found this? I'm curious whether this is a common experience or specific to my situation.\n\nHappy to share more details if useful.`,
    ],
    casual: [
      `anyone else into {topic}?\n\njust discovered that {hook} and honestly my mind is a bit blown\n\n{benefit}\n\nis this common knowledge and i've just been living under a rock??`,
    ],
    witty: [
      `{topic}: a journey\n\nDay 1: this seems straightforward\nDay 3: wait what\nDay 7: {hook}\nDay 14: {benefit}\n\n10/10 would recommend the confusion phase`,
    ],
    inspirational: [
      `something {topic} taught me that I didn't expect:\n\n{hook}\n\n{benefit}\n\nnot sure if this resonates with anyone here but felt like sharing. these things don't get talked about enough imo.`,
    ],
    educational: [
      `Spent a lot of time learning about {topic}. Here's what actually matters (cut through the noise version):\n\n**The basics no one explains clearly:**\n{hook}\n\n**What actually makes the difference:**\n{benefit}\n\n**What to ignore:**\nMost of the advanced stuff until you have the fundamentals solid.\n\nHappy to answer questions. This community helped me a lot when I was starting out.`,
    ],
  },
};

/**
 * Generate a single post using the template engine.
 * @param {string} idea - Raw user input
 * @param {string} platform - 'linkedin' | 'twitter' | 'reddit'
 * @param {string} tone - 'professional' | 'casual' | 'witty' | 'inspirational' | 'educational'
 * @param {boolean} emojis - Whether to include emojis
 * @returns {string} Generated post content
 */
function generateSinglePost(idea, platform, tone, emojis) {
  const vars = parseInput(idea);
  const hook = selectHook(platform, vars.topic);

  // Select template
  const platformTemplates = TEMPLATES[platform] || TEMPLATES.linkedin;
  const safeTone = (tone || 'professional').toLowerCase();
  const toneTemplates = platformTemplates[safeTone] || platformTemplates.professional;

  // Deterministic-ish index based on input hash, but with randomness
  const hashIndex = Math.abs(idea.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0));
  const randomOffset = Math.floor(Math.random() * toneTemplates.length);
  const index = (hashIndex + randomOffset) % toneTemplates.length;
  const template = toneTemplates[index];

  // Fill variables
  let post = template
    .replace(/{topic}/g, vars.topic)
    .replace(/{benefit}/g, vars.benefit)
    .replace(/{reason}/g, vars.reason)
    .replace(/{mainVerb}/g, vars.mainVerb)
    .replace(/{adjective}/g, vars.adjective)
    .replace(/{hook}/g, hook);

  // Apply synonym variations for uniqueness
  post = applyVariations(post);

  // Strip emojis if disabled
  if (!emojis) {
    post = post.replace(/[\u{1F300}-\u{1FFFF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
  }

  return post;
}

/**
 * Generate posts for all 3 platforms using the template engine.
 * @param {string} idea - User input
 * @param {string} tone - Selected tone
 * @param {boolean} emojis - Emoji toggle
 * @returns {{ linkedin: string, twitter: string, reddit: string }}
 */
export function generateTemplatePost(idea, tone = 'professional', emojis = true) {
  return {
    linkedin: generateSinglePost(idea, 'linkedin', tone, emojis),
    twitter: generateSinglePost(idea, 'twitter', tone, emojis),
    reddit: generateSinglePost(idea, 'reddit', tone, emojis),
  };
}
