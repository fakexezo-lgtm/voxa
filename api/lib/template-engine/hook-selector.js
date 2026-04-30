/**
 * Platform-aware hook library.
 * 30+ opening hooks organized by platform and style.
 */

const hooks = {
  linkedin: {
    authority: [
      "I've spent {years} years in {industry} and this is the one thing nobody talks about:",
      "After working with 50+ teams, I noticed one pattern that separates the best from the rest:",
      "The most successful people I know all do this one thing differently:",
      "I made a mistake early in my career that taught me everything about {topic}:",
      "Here's what {topic} taught me that no course ever could:",
    ],
    curiosity: [
      "Most people get {topic} completely wrong. Here's why:",
      "What if everything you know about {topic} is backwards?",
      "I almost didn't share this, but {topic} changed my perspective entirely:",
      "The uncomfortable truth about {topic} that nobody wants to admit:",
      "Stop scrolling. This might change how you think about {topic}:",
    ],
    story: [
      "Two years ago, I knew nothing about {topic}. Today, it's my superpower.",
      "A conversation with a stranger completely changed my view on {topic}.",
      "I was about to quit. Then {topic} happened.",
      "The worst advice I ever received was about {topic}. Here's why:",
    ],
    data: [
      "80% of professionals struggle with {topic}. The other 20% do this:",
      "Research shows that {topic} can improve results by up to 3x. Here's how:",
      "Only 1 in 10 people actually understand {topic}. Be the one who does.",
    ],
  },
  twitter: {
    hot_take: [
      "Hot take: {topic} is more important than talent.",
      "Unpopular opinion: {topic} > everything else.",
      "Nobody wants to hear this but {topic} is the real game changer.",
      "Controversial: {topic} matters more than you think.",
    ],
    thread_starter: [
      "{topic} explained in 60 seconds:",
      "Everything I learned about {topic} (a thread):",
      "The complete guide to {topic} 🧵",
      "{topic} — what nobody tells you:",
    ],
    punchy: [
      "{topic}. That's the tweet.",
      "The secret? {topic}. Full stop.",
      "Learn {topic}. Thank me later.",
      "You don't need more tools. You need {topic}.",
    ],
  },
  reddit: {
    discussion: [
      "I've been exploring {topic} for a while and wanted to share some insights with the community.",
      "Curious what everyone thinks about {topic} — here's my experience so far.",
      "Has anyone else noticed this about {topic}? Would love to hear different perspectives.",
      "Sharing my honest experience with {topic} — the good, the bad, and the unexpected.",
    ],
    help: [
      "After struggling with {topic}, I finally figured it out. Here's what I wish someone told me.",
      "PSA for anyone dealing with {topic} — this actually works.",
      "Spent months researching {topic}. Here's the no-BS summary.",
    ],
    story: [
      "My journey with {topic} — from complete beginner to comfortable practitioner.",
      "How {topic} completely changed my approach (and what I'd do differently).",
    ],
  },
};

/**
 * Select a random platform-appropriate hook.
 * @param {string} platform - 'linkedin' | 'twitter' | 'reddit'
 * @param {string} topic - Topic to inject into the hook
 * @returns {string} A formatted hook string
 */
export function selectHook(platform, topic) {
  const platformHooks = hooks[platform] || hooks.linkedin;
  const allCategories = Object.values(platformHooks);
  const allHooks = allCategories.flat();

  if (allHooks.length === 0) return topic;

  const index = Math.floor(Math.random() * allHooks.length);
  let hook = allHooks[index];

  // Replace placeholders
  hook = hook.replace(/{topic}/g, topic);
  hook = hook.replace(/{years}/g, String(Math.floor(Math.random() * 8) + 3));
  hook = hook.replace(/{industry}/g, 'this space');

  return hook;
}

/**
 * Select a hook from a specific category.
 */
export function selectHookByCategory(platform, category, topic) {
  const platformHooks = hooks[platform] || hooks.linkedin;
  const categoryHooks = platformHooks[category];
  if (!categoryHooks || categoryHooks.length === 0) {
    return selectHook(platform, topic);
  }

  const index = Math.floor(Math.random() * categoryHooks.length);
  return categoryHooks[index].replace(/{topic}/g, topic);
}
