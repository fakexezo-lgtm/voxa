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
        if (error.code === 'PGRST116' || error.status === 406) {
          console.warn("[Penvox Auth] Profile not found or schema mismatch (406), using fallback");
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
        if (!profileData.role) profileData.role = 'free';
        
        // Always enforce admin flag from email
        if (isAdminEmail(userEmail)) {
          profileData.is_admin = true;
          profileData.role = 'admin';
        }

        const now = new Date();
        const todayUTC = now.toISOString().split('T')[0];
        const thisMonth = now.toISOString().substring(0, 7);
        const lastUTC = profileData.last_request_time ? new Date(profileData.last_request_time).toISOString().split('T')[0] : null;
        const lastMonth = profileData.last_month || '';
        
        if (lastUTC && lastUTC !== todayUTC) {
          profileData.daily_count = 0;
          profileData.youtube_daily_count = 0;
        }
        
        if (lastMonth && lastMonth !== thisMonth) {
          profileData.monthly_count = 0;
          profileData.youtube_monthly_count = 0;
        }
      } else {
        // No data and no error - should not happen with single() but handled for safety
        const admin = isAdminEmail(userEmail);
        profileData = {
          id: userId,
          email: userEmail,
          role: admin ? 'admin' : 'free',
          is_admin: admin,
          daily_count: 0,
          onboarding_completed: admin ? true : false,
        };
      }

      setProfile(profileData);
      setCachedProfile(profileData);
    } catch (err) {
      console.error('[Penvox Auth] fetchProfile error:', err);
      if (currentFetchId === fetchIdRef.current) {
        const admin = isAdminEmail(userEmail);
        const fallback = {
          id: userId,
          email: userEmail,
          role: admin ? 'admin' : 'free',
          is_admin: admin,
          daily_count: 0,
          onboarding_completed: admin ? true : false,
        };
        setProfile(fallback);
        setCachedProfile(fallback);
      }
    }
  }, []);

  useEffect(() => {
    const safetyTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 5000);

    // Single source of truth for auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Penvox Auth] Event:', event);

      if (session?.user) {
        setIsAuthenticated(true);
        setUser(session.user);
        
        // Handle session mismatch — clear profile only if user changed
        if (profile && profile.id !== session.user.id) {
          setProfile(null);
          setCachedProfile(null);
        }

        try {
          await fetchProfile(session.user.id, session.user.email);
        } catch (err) {
          console.error('[Penvox Auth] Profile fetch failed:', err);
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setProfile(null);
        setCachedProfile(null);
        setIsLoading(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [fetchProfile]);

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
