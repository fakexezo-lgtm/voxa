-- 1. User Profiles (assuming it exists, but we need to ensure the usage fields are present)
-- We will add the required fields to `user_profiles` or create it if it doesn't exist.
-- Assuming `user_profiles` is linked to `auth.users`.

CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'free',
    daily_count INTEGER DEFAULT 0,
    monthly_count INTEGER DEFAULT 0,
    youtube_count INTEGER DEFAULT 0,
    last_daily_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_monthly_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_request_time TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- In case the table already exists, add the columns safely
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'free',
ADD COLUMN IF NOT EXISTS daily_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS monthly_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS youtube_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_daily_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS last_monthly_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS last_request_time TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Global Usage Table
CREATE TABLE IF NOT EXISTS public.global_usage (
    id INTEGER PRIMARY KEY DEFAULT 1,
    global_daily_requests INTEGER DEFAULT 0,
    global_monthly_youtube INTEGER DEFAULT 0,
    last_daily_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_monthly_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO public.global_usage (id) VALUES (1) ON CONFLICT DO NOTHING;

-- 3. YouTube Transcripts Cache
CREATE TABLE IF NOT EXISTS public.youtube_transcripts (
    video_id TEXT PRIMARY KEY,
    transcript TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. RLS Policies
-- IMPORTANT: Without these policies, the frontend will not be able to fetch the daily_count on page reload.
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile" ON public.user_profiles 
FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile" ON public.user_profiles 
FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile" ON public.user_profiles 
FOR INSERT WITH CHECK (auth.uid() = id);
