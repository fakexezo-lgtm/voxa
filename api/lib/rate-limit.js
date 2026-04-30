import { supabaseAdmin } from './supabase-admin.js';

const FREE_DAILY_LIMIT = 5;

/**
 * Check rate limit for a user. Returns usage info and whether request is allowed.
 */
export async function checkRateLimit(userId, userEmail) {
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error && error.code === 'PGRST116') {
    // Profile doesn't exist — create one
    await supabaseAdmin.from('user_profiles').insert({
      id: userId,
      role: 'free',
      daily_count: 0,
      last_request_time: new Date().toISOString(),
    });
    return {
      allowed: true,
      remaining: FREE_DAILY_LIMIT,
      used: 0,
      role: 'free',
      isAdmin: false,
      isFree: true,
    };
  }

  if (error) {
    console.error('[Penvox Rate] Profile fetch error:', error.message);
    // Fail open for now — but log it
    return { allowed: true, remaining: FREE_DAILY_LIMIT, used: 0, role: 'free', isAdmin: false, isFree: true };
  }

  const isAdmin = userEmail === 'hamzabukhari07@gmail.com' || profile.role === 'admin' || profile.is_admin === true;

  // Check pro subscription expiry
  let effectiveRole = profile.role || 'free';
  if (!isAdmin && effectiveRole === 'pro' && profile.subscription_expiry) {
    if (new Date() > new Date(profile.subscription_expiry)) {
      effectiveRole = 'free'; // Expired pro → treat as free
    }
  }

  const isFree = !isAdmin && effectiveRole === 'free';

  // Reset daily count if new day (UTC)
  const todayUTC = new Date().toISOString().split('T')[0];
  const lastUTC = profile.last_request_time
    ? new Date(profile.last_request_time).toISOString().split('T')[0]
    : null;
  let dailyCount = profile.daily_count || 0;
  if (lastUTC && lastUTC !== todayUTC) {
    dailyCount = 0; // New day — reset
  }

  // Admin bypass
  if (isAdmin) {
    return { allowed: true, remaining: Infinity, used: dailyCount, role: 'admin', isAdmin: true, isFree: false };
  }

  if (isFree && dailyCount >= FREE_DAILY_LIMIT) {
    return {
      allowed: false,
      remaining: 0,
      used: dailyCount,
      role: effectiveRole,
      isAdmin: false,
      isFree: true,
      limit: FREE_DAILY_LIMIT,
    };
  }

  return {
    allowed: true,
    remaining: isFree ? FREE_DAILY_LIMIT - dailyCount : Infinity,
    used: dailyCount,
    role: effectiveRole,
    isAdmin: false,
    isFree,
  };
}

/**
 * Increment usage count after successful generation.
 */
export async function incrementUsage(userId) {
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('daily_count, last_request_time')
    .eq('id', userId)
    .single();

  const todayUTC = new Date().toISOString().split('T')[0];
  const lastUTC = profile?.last_request_time
    ? new Date(profile.last_request_time).toISOString().split('T')[0]
    : null;

  const currentCount = (lastUTC && lastUTC !== todayUTC) ? 0 : (profile?.daily_count || 0);
  const nextCount = currentCount + 1;

  await supabaseAdmin
    .from('user_profiles')
    .update({
      daily_count: nextCount,
      last_request_time: new Date().toISOString(),
    })
    .eq('id', userId);

  return nextCount;
}
