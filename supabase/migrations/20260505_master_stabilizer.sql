-- =============================================
-- Penvox MASTER PRODUCTION STABILIZER
-- Resolves 406 Errors, Dashboard Hangs, and "Anonymous" User issues
-- =============================================

-- 1. Ensure user_profiles has ALL required columns
DO $$ 
BEGIN
    -- Core Identity
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='email') THEN
        ALTER TABLE public.user_profiles ADD COLUMN email TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='full_name') THEN
        ALTER TABLE public.user_profiles ADD COLUMN full_name TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='role') THEN
        ALTER TABLE public.user_profiles ADD COLUMN role TEXT DEFAULT 'free';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='is_admin') THEN
        ALTER TABLE public.user_profiles ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;
    END IF;

    -- Usage Tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='daily_count') THEN
        ALTER TABLE public.user_profiles ADD COLUMN daily_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='monthly_count') THEN
        ALTER TABLE public.user_profiles ADD COLUMN monthly_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='youtube_daily_count') THEN
        ALTER TABLE public.user_profiles ADD COLUMN youtube_daily_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='youtube_monthly_count') THEN
        ALTER TABLE public.user_profiles ADD COLUMN youtube_monthly_count INTEGER DEFAULT 0;
    END IF;

    -- Time Tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='last_request_time') THEN
        ALTER TABLE public.user_profiles ADD COLUMN last_request_time TIMESTAMP WITH TIME ZONE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='last_month') THEN
        ALTER TABLE public.user_profiles ADD COLUMN last_month TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='onboarding_completed') THEN
        ALTER TABLE public.user_profiles ADD COLUMN onboarding_completed BOOLEAN DEFAULT FALSE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_profiles' AND column_name='created_at') THEN
        ALTER TABLE public.user_profiles ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- 2. Ensure system_stats table exists
CREATE TABLE IF NOT EXISTS public.system_stats (
    id TEXT PRIMARY KEY,
    global_youtube_usage INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Reset RLS and Permissions to ensure no 406/403
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile" ON public.user_profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile" ON public.user_profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Anyone can view stats" ON public.system_stats;
CREATE POLICY "Anyone can view stats" ON public.system_stats FOR SELECT USING (TRUE);

-- 4. Grant explicit API access
GRANT ALL ON public.user_profiles TO postgres, service_role;
GRANT SELECT, UPDATE ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_profiles TO anon;

GRANT ALL ON public.payments TO postgres, service_role;
GRANT SELECT, INSERT ON public.payments TO authenticated;

GRANT SELECT ON public.system_stats TO anon, authenticated;

-- 5. Force PostgREST cache reload (by touching a dummy comment)
COMMENT ON TABLE public.user_profiles IS 'Penvox User Profiles - Updated at 2026-05-05';

-- 6. RPC fix (Final)
CREATE OR REPLACE FUNCTION public.increment_user_usage(target_user_id UUID, is_youtube BOOLEAN DEFAULT FALSE)
RETURNS VOID AS $$
BEGIN
    UPDATE public.user_profiles
    SET 
        daily_count = daily_count + 1,
        youtube_daily_count = CASE WHEN is_youtube THEN youtube_daily_count + 1 ELSE youtube_daily_count END,
        last_request_time = NOW()
    WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
