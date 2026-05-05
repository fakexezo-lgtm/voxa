-- Fix missing columns in user_profiles to prevent 500 errors in generation API
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS last_month TEXT DEFAULT '',
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;

-- Ensure system_stats row exists for global usage tracking
INSERT INTO public.system_stats (id, global_youtube_usage) 
VALUES ('main', 0) 
ON CONFLICT (id) DO NOTHING;

-- Grant permissions (just in case)
GRANT SELECT, UPDATE ON public.user_profiles TO authenticated;
GRANT SELECT, UPDATE ON public.user_profiles TO service_role;
GRANT SELECT ON public.system_stats TO authenticated;
GRANT ALL ON public.system_stats TO service_role;
