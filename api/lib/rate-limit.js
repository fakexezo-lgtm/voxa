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
 * 
 * IMPORTANT: This function NEVER throws. It always returns a result.
 * On any internal error, it fails OPEN (allows the request).
 */
export async function checkRateLimit(userId, userEmail, mode = 'idea', userFullName = null) {
  try {
    // 1. Admin bypass (check email FIRST, before any DB query)
    const isAdmin = userEmail === 'hamzabukhari07@gmail.com';
    if (isAdmin) {
      return { allowed: true, role: 'admin', isAdmin: true, isFree: false };
    }

    // 2. Fetch user profile
    let profile = null;
    try {
      const { data, error } = await supabaseAdmin
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // New user — create profile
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
          last_month: new Date().toISOString().substring(0, 7)
        };
        await supabaseAdmin.from('user_profiles').insert(newProfile).catch(() => {});
        profile = newProfile;
      } else if (error) {
        console.error('[Penvox Rate] Profile fetch error:', error.message);
        // Fail open — allow the request
        return { allowed: true, role: 'free', isAdmin: false, usage: {} };
      } else {
        profile = data;
      }
    } catch (err) {
      console.error('[Penvox Rate] Profile query crashed:', err.message);
      return { allowed: true, role: 'free', isAdmin: false, usage: {} };
    }

    if (!profile) {
      return { allowed: true, role: 'free', isAdmin: false, usage: {} };
    }

    // 3. Admin check from profile
    if (profile.role === 'admin' || profile.is_admin === true) {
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

    let currentDaily = profile.daily_count || 0;
    let currentMonthly = profile.monthly_count || 0;
    let currentYTDay = profile.youtube_daily_count || 0;
    let currentYTMonth = profile.youtube_monthly_count || 0;

    // Reset Daily counters
    if (lastUTC && lastUTC !== todayUTC) {
      currentDaily = 0;
      currentYTDay = 0;
    }

    // Reset Monthly counters
    if (lastMonth !== thisMonth) {
      currentMonthly = 0;
      currentYTMonth = 0;
    }

    // 6. Global YouTube Usage Check (wrapped in try/catch — non-critical)
    if (mode === 'youtube') {
      try {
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
      } catch (err) {
        // system_stats table might not exist — skip this check, don't block the user
        console.warn('[Penvox Rate] system_stats query failed, skipping global limit:', err.message);
      }
    }

    // 7. Post Limit Check
    if (currentDaily >= roleLimits.posts_per_day) {
      return { 
        allowed: false, 
        error: 'DAILY_POST_LIMIT', 
        message: 'You reached daily limit',
        usage: { daily: currentDaily, daily_limit: roleLimits.posts_per_day }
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

  } catch (err) {
    // ULTIMATE SAFETY NET — never crash, always allow
    console.error('[Penvox Rate] CRITICAL: Rate limit check crashed entirely:', err.message);
    return { allowed: true, role: 'free', isAdmin: false, usage: {} };
  }
}

/**
 * Increment usage counters after success.
 * Uses atomic RPC to avoid race conditions.
 * NEVER throws — errors are logged and swallowed.
 */
export async function incrementUsage(userId, mode = 'idea') {
  try {
    const { error } = await supabaseAdmin.rpc('increment_user_usage', {
      target_user_id: userId,
      is_youtube: mode === 'youtube'
    });

    if (error) {
      console.error('[Penvox Usage] RPC increment failed:', error.message);
      // Fallback: try direct update
      try {
        await supabaseAdmin
          .from('user_profiles')
          .update({
            daily_count: supabaseAdmin.rpc ? undefined : 1,
            last_request_time: new Date().toISOString(),
            last_month: new Date().toISOString().substring(0, 7)
          })
          .eq('id', userId);
      } catch (fallbackErr) {
        console.error('[Penvox Usage] Fallback update also failed:', fallbackErr.message);
      }
    }
  } catch (err) {
    console.error('[Penvox Usage] Unexpected error in increment:', err.message);
  }
}
