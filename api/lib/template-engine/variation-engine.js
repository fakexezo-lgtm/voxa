/**
 * Variation engine — synonym swapping to prevent repetitive output.
 * 40% swap probability per eligible word.
 */

const SYNONYM_MAP = {
  // Verbs
  'improve': ['enhance', 'elevate', 'boost', 'strengthen', 'refine'],
  'create': ['build', 'craft', 'design', 'develop', 'produce'],
  'learn': ['discover', 'uncover', 'master', 'grasp', 'understand'],
  'start': ['begin', 'launch', 'kick off', 'initiate', 'dive into'],
  'use': ['leverage', 'utilize', 'apply', 'employ', 'harness'],
  'think': ['consider', 'reflect on', 'ponder', 'evaluate', 'examine'],
  'help': ['assist', 'support', 'empower', 'enable', 'guide'],
  'change': ['transform', 'shift', 'evolve', 'reshape', 'revolutionize'],
  'grow': ['expand', 'scale', 'develop', 'flourish', 'advance'],
  'share': ['reveal', 'discuss', 'highlight', 'present', 'showcase'],

  // Adjectives
  'important': ['essential', 'critical', 'vital', 'crucial', 'key'],
  'good': ['excellent', 'outstanding', 'solid', 'remarkable', 'great'],
  'bad': ['poor', 'subpar', 'weak', 'inadequate', 'problematic'],
  'big': ['significant', 'major', 'substantial', 'considerable', 'massive'],
  'simple': ['straightforward', 'easy', 'uncomplicated', 'clear', 'direct'],
  'hard': ['challenging', 'difficult', 'tough', 'demanding', 'complex'],
  'fast': ['rapid', 'quick', 'swift', 'speedy', 'accelerated'],
  'new': ['fresh', 'novel', 'innovative', 'cutting-edge', 'modern'],

  // Transition words
  'however': ['that said', 'on the flip side', 'but here\'s the thing', 'yet'],
  'therefore': ['as a result', 'consequently', 'because of this', 'so'],
  'also': ['additionally', 'on top of that', 'what\'s more', 'plus'],
  'but': ['however', 'yet', 'still', 'though'],

  // Common phrases
  'in my experience': ['from what I\'ve seen', 'in my journey', 'based on my work'],
  'the key is': ['the secret is', 'what matters most is', 'the game-changer is'],
  'bottom line': ['the takeaway', 'the core lesson', 'what it comes down to'],
};

const SWAP_PROBABILITY = 0.4;

/**
 * Apply synonym variations to text.
 * @param {string} text - Input text
 * @returns {string} Text with random synonym swaps
 */
export function applyVariations(text) {
  if (!text) return text;

  let result = text;

  for (const [original, synonyms] of Object.entries(SYNONYM_MAP)) {
    // Only swap with 40% probability to keep things natural
    if (Math.random() > SWAP_PROBABILITY) continue;

    const regex = new RegExp(`\\b${escapeRegex(original)}\\b`, 'gi');
    if (regex.test(result)) {
      const replacement = synonyms[Math.floor(Math.random() * synonyms.length)];
      // Only replace the first occurrence to avoid over-variation
      result = result.replace(regex, (match) => {
        // Preserve original casing
        if (match[0] === match[0].toUpperCase()) {
          return replacement.charAt(0).toUpperCase() + replacement.slice(1);
        }
        return replacement;
      });
    }
  }

  return result;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
