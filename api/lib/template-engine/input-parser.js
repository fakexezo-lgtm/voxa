/**
 * Heuristic input parser — extracts structured variables from raw user input.
 * No external dependencies, pure string analysis.
 */

const ACTION_WORDS = [
  'build', 'create', 'launch', 'use', 'learn', 'discover', 'try',
  'implement', 'design', 'develop', 'start', 'explore', 'share',
  'improve', 'optimize', 'automate', 'scale', 'grow', 'master',
  'leverage', 'integrate', 'deploy', 'analyze', 'transform',
];

const BENEFIT_MARKERS = [
  'helps', 'improves', 'saves', 'reduces', 'increases', 'boosts',
  'enables', 'allows', 'makes', 'simplifies', 'streamlines',
  'enhances', 'accelerates', 'eliminates', 'solves',
];

/**
 * Parse raw user input into structured template variables.
 * @param {string} text - Raw user input (idea or summarized transcript)
 * @returns {{ topic, benefit, reason, mainVerb, adjective, hook }}
 */
export function parseInput(text) {
  if (!text || typeof text !== 'string') {
    return { topic: 'this topic', benefit: 'great results', reason: 'it works', mainVerb: 'explore', adjective: 'powerful', hook: '' };
  }

  const cleaned = text.trim().replace(/\s+/g, ' ');
  const words = cleaned.split(' ');
  const lowerText = cleaned.toLowerCase();
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);

  // Extract topic: first 6-8 meaningful words
  const topic = words.slice(0, Math.min(8, words.length)).join(' ');

  // Find action verb
  const foundAction = ACTION_WORDS.find(a => lowerText.includes(a));
  const mainVerb = foundAction || 'working with';

  // Find benefit sentence (sentence containing a benefit marker)
  let benefit = '';
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    if (BENEFIT_MARKERS.some(m => lower.includes(m))) {
      benefit = sentence.trim();
      break;
    }
  }
  if (!benefit) {
    // Fallback: use the last sentence as benefit
    benefit = sentences[sentences.length > 1 ? sentences.length - 1 : 0]?.trim() || cleaned;
  }

  // Find reason: sentence with "because", "since", "so that", "in order to"
  let reason = '';
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    if (/\b(because|since|so that|in order to|the reason)\b/.test(lower)) {
      reason = sentence.trim();
      break;
    }
  }
  if (!reason) {
    reason = benefit; // Fallback to benefit
  }

  // Extract adjective (common descriptive words)
  const adjectives = ['powerful', 'simple', 'effective', 'innovative', 'practical', 'essential', 'game-changing', 'underrated', 'incredible', 'proven'];
  const foundAdj = adjectives.find(a => lowerText.includes(a));
  const adjective = foundAdj || 'powerful';

  // Hook: the opening line (truncated if too long)
  const hook = cleaned.length > 120 ? cleaned.substring(0, 117) + '...' : cleaned;

  return { topic, benefit, reason, mainVerb, adjective, hook };
}
