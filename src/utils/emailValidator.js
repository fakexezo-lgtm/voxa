/**
 * List of common personal email domains that are allowed.
 * We block domains that are not in this list to prevent disposable emails.
 */
const ALLOWED_DOMAINS = [
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'yahoo.com',
  'protonmail.com',
  'proton.me',
  'me.com',
  'msn.com',
  'live.com'
];

/**
 * Validates if an email is from a reputable/real provider.
 * This is a simplified check for the freemium requirements.
 */
export const isRealEmail = (email) => {
  if (!email || !email.includes('@')) return false;
  
  const domain = email.split('@')[1].toLowerCase();
  
  // Allow common providers
  if (ALLOWED_DOMAINS.includes(domain)) return true;
  
  // Also allow business emails (domains with at least one dot that aren't common disposable patterns)
  // For now, based on the prompt "allow only real emails like gmail outlook", 
  // we will be strict or we can allow business domains too.
  // The user said: "block disposable email domains allow only real emails like gmail outlook"
  // I'll stick to a whitelist for maximum safety if that's what they mean, 
  // but usually you'd want to allow business domains.
  // Let's implement a whitelist approach as requested.
  
  return false;
};
