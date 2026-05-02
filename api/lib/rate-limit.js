import { supabaseAdmin } from './supabase-admin.js';

// LIMIT CONFIGURATION
export const LIMITS = {
  free: {
    posts_per_day: 5,
    youtube_per_day: 0,
    youtube_per_month: 0
  },
  pro: {
    posts_per_day: 50,
    youtube_per_day: 2,
    youtube_per_month: 10
  }
};

const SUPADATA_MONTHLY_LIMIT = 100;
const SUPADATA_SAFETY_THRESHOLD = 90;

/**
 * Check rate limit for a user.
 * mode: 'idea' or 'youtube'
 */
export async function checkRateLimit(userId, userEmail, mode = 'idea', userFullName = null) {
  // 1. Fetch user profile
  let { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  // 2. Handle new user creation
  if (error && error.code === 'PGRST116') {
    const newProfile = {
      id: userId,
      email: userEmail,
      full_name: userFullName,
      role: 'free',
      daily_count: 0,
      monthly_count: 0,
      youtube_daily_count: 0,
      youtube_monthly_count: 0,
      last_request_time: new Date().toISOString(),
      last_month: new Date().toISOString().substring(0, 7) // YYYY-MM
    };
    await supabaseAdmin.from('user_profiles').insert(newProfile);
    profile = newProfile;
  } else if (error) {
    console.error('[Penvox Rate] Profile fetch error:', error.message);
    return { allowed: true, role: 'free', isAdmin: false }; // Fail open
  }

  // 3. Admin Check
  const isAdmin = userEmail === 'hamzabukhari07@gmail.com' || profile.role === 'admin' || profile.is_admin === true;
  if (isAdmin) {
    return { allowed: true, role: 'admin', isAdmin: true, isFree: false };
  }

  // 4. Role & Expiry Check
  let effectiveRole = profile.role || 'free';
  if (effectiveRole === 'pro' && profile.subscription_expiry) {
    if (new Date() > new Date(profile.subscription_expiry)) {
      effectiveRole = 'free';
    }
  }
  const isFree = effectiveRole === 'free';
  const roleLimits = LIMITS[effectiveRole] || LIMITS.free;

  // 5. Date Logic (Daily & Monthly Resets)
  const now = new Date();
  const todayUTC = now.toISOString().split('T')[0];
  const thisMonth = now.toISOString().substring(0, 7);
  
  const lastUTC = profile.last_request_time ? new Date(profile.last_request_time).toISOString().split('T')[0] : null;
  const lastMonth = profile.last_month || '';

  let updates = {};
  let currentDaily = profile.daily_count || 0;
  let currentMonthly = profile.monthly_count || 0;
  let currentYTDay = profile.youtube_daily_count || 0;
  let currentYTMonth = profile.youtube_monthly_count || 0;

  // Reset Daily
  if (lastUTC && lastUTC !== todayUTC) {
    currentDaily = 0;
    currentYTDay = 0;
    updates.daily_count = 0;
    updates.youtube_daily_count = 0;
    updates.last_request_time = now.toISOString();
  }

  // Reset Monthly
  if (lastMonth !== thisMonth) {
    currentMonthly = 0;
    currentYTMonth = 0;
    updates.monthly_count = 0;
    updates.youtube_monthly_count = 0;
    updates.last_month = thisMonth;
  }

  // Lazy sync email/name
  if ((!profile.email || !profile.full_name) && userEmail) {
    if (!profile.email) updates.email = userEmail;
    if (!profile.full_name && userFullName) updates.full_name = userFullName;
  }

  if (Object.keys(updates).length > 0) {
    await supabaseAdmin.from('user_profiles').update(updates).eq('id', userId);
  }

  // 6. Global YouTube Usage Check
  if (mode === 'youtube') {
    const { data: globalStats } = await supabaseAdmin
      .from('system_stats')
      .select('global_youtube_usage')
      .eq('id', 'main')
      .single();
    
    if (globalStats && globalStats.global_youtube_usage >= SUPADATA_SAFETY_THRESHOLD) {
      return { 
        allowed: false, 
        error: 'GLOBAL_LIMIT', 
        message: 'YouTube temporarily unavailable try later' 
      };
    }
  }

  // 7. Post Limit Check
  if (currentDaily >= roleLimits.posts_per_day) {
    return { 
      allowed: false, 
      error: 'DAILY_POST_LIMIT', 
      message: 'You reached daily limit' 
    };
  }

  // 8. YouTube Limit Check
  if (mode === 'youtube') {
    if (isFree) {
      return { 
        allowed: false, 
        error: 'PRO_FEATURE', 
        message: 'YouTube available in Pro plan' 
      };
    }
    
    if (currentYTDay >= roleLimits.youtube_per_day) {
      return { 
        allowed: false, 
        error: 'DAILY_YT_LIMIT', 
        message: 'YouTube daily limit reached. Please wait until tomorrow.' 
      };
    }
    
    if (currentYTMonth >= roleLimits.youtube_per_month) {
      return { 
        allowed: false, 
        error: 'MONTHLY_YT_LIMIT', 
        message: 'YouTube monthly limit reached. Please wait until next month.' 
      };
    }
  }

  return {
    allowed: true,
    role: effectiveRole,
    isFree,
    isAdmin: false,
    usage: {
      daily: currentDaily,
      daily_limit: roleLimits.posts_per_day,
      youtube_daily: currentYTDay,
      youtube_daily_limit: roleLimits.youtube_per_day,
      youtube_monthly: currentYTMonth,
      youtube_monthly_limit: roleLimits.youtube_per_month
    }
  };
}

/**
 * Increment usage counters after success.
 */
export async function incrementUsage(userId, mode = 'idea') {
  // Fetch latest to avoid race conditions (simplified for serverless)
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (!profile) return;

  const isYoutube = mode === 'youtube';
  const updates = {
    daily_count: (profile.daily_count || 0) + 1,
    monthly_count: (profile.monthly_count || 0) + 1,
    last_request_time: new Date().toISOString()
  };

  if (isYoutube) {
    updates.youtube_daily_count = (profile.youtube_daily_count || 0) + 1;
    updates.youtube_monthly_count = (profile.youtube_monthly_count || 0) + 1;
    
    // Increment global usage
    await supabaseAdmin.rpc('increment_global_youtube');
    // OR if RPC not available:
    // await supabaseAdmin.from('system_stats').update({ 
    //   global_youtube_usage: supabaseAdmin.sql`global_youtube_usage + 1` 
    // }).eq('id', 'main');
  }

  await supabaseAdmin.from('user_profiles').update(updates).eq('id', userId);
}
