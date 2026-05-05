import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../utils/supabase';

const AuthContext = createContext();
const PROFILE_CACHE_KEY = 'penvox_profile_cache';
const ADMIN_EMAIL = 'hamzabukhari07@gmail.com';

export const useAuth = () => useContext(AuthContext);

// Helper: read cached profile from localStorage
const getCachedProfile = () => {
  try {
    const cached = localStorage.getItem(PROFILE_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      // Cache is valid for 1 hour max
      if (parsed._cachedAt && (Date.now() - parsed._cachedAt) < 3600000) {
        const { _cachedAt, ...profile } = parsed;
        return profile;
      }
    }
  } catch (e) { /* ignore */ }
  return null;
};

// Helper: write profile to localStorage cache
const setCachedProfile = (profile) => {
  try {
    if (profile) {
      localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify({ ...profile, _cachedAt: Date.now() }));
    } else {
      localStorage.removeItem(PROFILE_CACHE_KEY);
    }
  } catch (e) { /* ignore */ }
};

// Helper: check if email is admin
const isAdminEmail = (email) => email === ADMIN_EMAIL;

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  // Start with cached profile so UI is correct immediately on reload
  const [profile, setProfile] = useState(() => getCachedProfile());

  const fetchIdRef = useRef(0);

  const fetchProfile = useCallback(async (userId, userEmail) => {
    const currentFetchId = ++fetchIdRef.current;

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Discard stale fetch
      if (currentFetchId !== fetchIdRef.current) {
        return;
      }

      let profileData;
      if (error) {
        // Handle 406 (Not Acceptable) - often schema cache or missing column
        if (error.status === 406 || error.code === 'PGRST116') {
          console.warn("[Penvox Auth] Profile fetch fallback triggered (Status 406/404)");
        } else {
          console.error('[Penvox Auth] Profile fetch error:', error);
        }
        
        const admin = isAdminEmail(userEmail);
        profileData = {
          id: userId,
          email: userEmail,
          role: admin ? 'admin' : 'free',
          is_admin: admin,
          daily_count: 0,
          onboarding_completed: admin ? true : false,
        };
      } else if (data) {
        profileData = { ...data };
        
        // SYNC MISSING DATA: Ensure email and name are present
        if (!profileData.email || profileData.full_name === 'Anonymous' || !profileData.full_name) {
          const { data: authUser } = await supabase.auth.getUser();
          const meta = authUser?.user?.user_metadata;
          const updates = {};
          
          if (!profileData.email) updates.email = userEmail;
          if (!profileData.full_name || profileData.full_name === 'Anonymous') {
            updates.full_name = meta?.full_name || meta?.name || userEmail.split('@')[0];
          }

          if (Object.keys(updates).length > 0) {
            console.log("[Penvox Auth] Syncing missing profile data...", updates);
            supabase.from('user_profiles').update(updates).eq('id', userId).then(() => {
                setProfile(prev => ({ ...prev, ...updates }));
            }).catch(e => console.warn("Sync failed:", e));
          }
        }

        if (!profileData.role) profileData.role = 'free';
        
        // Always enforce admin flag from email
        if (isAdminEmail(userEmail)) {
          profileData.is_admin = true;
          profileData.role = 'admin';
        }

        // Date reset logic...
        const now = new Date();
        const todayUTC = now.toISOString().split('T')[0];
        const lastUTC = profileData.last_request_time ? new Date(profileData.last_request_time).toISOString().split('T')[0] : null;
        
        if (lastUTC && lastUTC !== todayUTC) {
          profileData.daily_count = 0;
          profileData.youtube_daily_count = 0;
        }
      } else {
        const admin = isAdminEmail(userEmail);
        profileData = { id: userId, email: userEmail, role: admin ? 'admin' : 'free', is_admin: admin, daily_count: 0 };
      }

      setProfile(profileData);
      setCachedProfile(profileData);
    } catch (err) {
      console.error('[Penvox Auth] Critical fetch error:', err);
    } finally {
      if (currentFetchId === fetchIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // HARD FAILSAFE: Never let the app stay loading more than 4 seconds
    const safetyTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 4000);

    const recoverSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          console.log("[Penvox Auth] Recovering session on reload...");
          setIsAuthenticated(true);
          setUser(session.user);
          await fetchProfile(session.user.id, session.user.email);
        }
      } catch (err) {
        console.warn("[Penvox Auth] Session recovery failed:", err);
      } finally {
        setIsLoading(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Penvox Auth] Auth Event:', event);

      if (session?.user) {
        setIsAuthenticated(true);
        setUser(session.user);
        
        if (!profile || profile.id !== session.user.id) {
          await fetchProfile(session.user.id, session.user.email);
        }
        setIsLoading(false);
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setProfile(null);
        setIsLoading(false);
      }
    });

    recoverSession();

    return () => {
      subscription?.unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [fetchProfile, profile]);

  const refetchProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user.id, user.email);
    }
  }, [user, fetchProfile]);

  // Wrap setProfile to also update cache
  const setProfileAndCache = useCallback((updater) => {
    setProfile(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setCachedProfile(next);
      return next;
    });
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signup = async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        redirectTo: `${window.location.origin}/verify-success`
      }
    });
    if (error) throw error;
    return data;
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const verifyOtp = async (email, token) => {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
    if (error) throw error;
    return data;
  };

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/app/generate`
      }
    });
    if (error) throw error;
  };

  const logout = async () => {
    setIsAuthenticated(false);
    setUser(null);
    setProfile(null);
    setCachedProfile(null);
    setIsLoading(false);

    Object.keys(localStorage).forEach(key => {
      if (key.includes('supabase.auth.token') || key.includes('sb-')) {
        localStorage.removeItem(key);
      }
    });

    supabase.auth.signOut().catch(console.error);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated, isLoading, user, profile,
      setProfile: setProfileAndCache,
      refetchProfile,
      login, signup, loginWithGoogle, resetPassword, verifyOtp, updatePassword, logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};
