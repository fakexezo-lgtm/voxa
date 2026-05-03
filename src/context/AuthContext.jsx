import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../utils/supabase';

const AuthContext = createContext();
const PROFILE_CACHE_KEY = 'penvox_profile_cache';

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
        console.log('[Penvox Auth] Stale fetch discarded');
        return;
      }


      let profileData;

      if (error || !data) {
        if (error && error.code !== 'PGRST116') {
          console.error('[Penvox Auth] Profile query error:', error.message, error.code);
          // If it's an auth error and we have cache, keep using cache
          if (profile) {
            console.log('[Penvox Auth] Keeping cached profile due to query error');
            return;
          }
        }
        profileData = { role: 'free', daily_count: 0 };
      } else {
        profileData = { ...data };
        if (!profileData.role) profileData.role = 'free';
        if (typeof profileData.daily_count !== 'number') profileData.daily_count = 0;

        // NEW: Check if it's a new day or month and reset count visually if so (UTC consistent)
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
      }

      // Admin bypass removed. DB trigger handles admin role now.

      setProfile(profileData);
      setCachedProfile(profileData);
    } catch (err) {
      console.error('[Penvox Auth] fetchProfile error:', err);
      if (currentFetchId === fetchIdRef.current && !profile) {
        // Only set default if we have nothing (no cache either)
        setProfile({ role: 'free', daily_count: 0 });
      }
    }
  }, [profile]);

  useEffect(() => {
    // Safety timeout — never stay stuck on loading forever
    const safetyTimeout = setTimeout(() => {
      setIsLoading(prev => {
        if (prev) console.warn('[Penvox Auth] Safety timeout — ending loading state');
        return false;
      });
    }, 5000);

    // Task 1 & 8: Wait for session before rendering
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (session?.user) {
          setIsAuthenticated(true);
          setUser(session.user);
          // Wait for profile fetch before ending initial loading state
          await fetchProfile(session.user.id, session.user.email);
        } else {
          setIsAuthenticated(false);
          setUser(null);
          setProfile(null);
          setCachedProfile(null);
        }
      } catch (err) {
        console.error('[Penvox Auth] Init auth error:', err);
      } finally {
        setIsLoading(false);
        clearTimeout(safetyTimeout);
      }
    };

    initAuth();

    // Task 6: Add auth listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Penvox Auth] onAuthStateChange event:', event, 'UserID:', session?.user?.id);

      if (session?.user) {
        setIsAuthenticated(true);
        setUser(session.user);
        
        // Safety: If cached profile doesn't match session user, clear it to force fresh fetch
        if (profile && profile.id !== session.user.id) {
          setProfile(null);
          setCachedProfile(null);
          setIsLoading(true);
        } else if (!profile) {
          setIsLoading(true);
        }

        await fetchProfile(session.user.id, session.user.email);
        setIsLoading(false);
      } else if (event === 'SIGNED_OUT') {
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
