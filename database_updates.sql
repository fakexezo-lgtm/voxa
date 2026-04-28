-- Create usage_logs table with IP and token tracking
CREATE TABLE IF NOT EXISTS public.usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ip_address TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tokens_input INTEGER DEFAULT 0,
    tokens_output INTEGER DEFAULT 0,
    cost DECIMAL(10, 6) DEFAULT 0,
    request_type TEXT, -- 'text', 'youtube', 'image'
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    model_used TEXT
);
ALTER TABLE public.usage_logs ADD COLUMN IF NOT EXISTS model_used TEXT;

-- Create system_config table for dynamic limits
CREATE TABLE IF NOT EXISTS public.system_config (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT
);

-- Insert default limits
INSERT INTO public.system_config (key, value, description) 
VALUES 
('limits', '{
    "free_daily_limit": 5, 
    "pro_monthly_limit": 1000, 
    "pro_youtube_monthly": 20, 
    "cooldown_seconds": 20,
    "hourly_limit": 10,
    "global_rpm_limit": 60,
    "ip_hourly_limit": 50
}', 'System limits for different tiers')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Update user_profiles with new tracking columns
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS hourly_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_hourly_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update the specific user to be admin
-- Update the specific user to be admin
UPDATE public.user_profiles 
SET is_admin = TRUE, role = 'admin' 
WHERE id IN (SELECT id FROM auth.users WHERE email = 'hamzabukhari07@gmail.com');

-- Create AI Cache Table
CREATE TABLE IF NOT EXISTS public.ai_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    input_hash TEXT UNIQUE NOT NULL,
    output JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_cache_hash ON public.ai_cache(input_hash);

-- Usage Cap & Scaling
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS monthly_usage_cap INTEGER DEFAULT 5000;

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_usage_logs_user_id ON public.usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_timestamp ON public.usage_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_usage_logs_ip ON public.usage_logs(ip_address);

-- Enable RLS
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Users can view own usage logs" ON public.usage_logs;
CREATE POLICY "Users can view own usage logs" ON public.usage_logs 
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view system config" ON public.system_config;
CREATE POLICY "Anyone can view system config" ON public.system_config 
FOR SELECT USING (auth.role() = 'authenticated');

-- Protect is_admin: Only allow system/service_role to update it
-- In Supabase, you can use a trigger to prevent updates to is_admin from non-superusers
CREATE OR REPLACE FUNCTION public.protect_admin_flag()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'UPDATE') THEN
    IF (OLD.is_admin IS DISTINCT FROM NEW.is_admin AND current_setting('role') != 'service_role') THEN
      RAISE EXCEPTION 'Only admins can change the admin flag';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_protect_admin_flag ON public.user_profiles;
CREATE TRIGGER tr_protect_admin_flag
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_admin_flag();

-- Global Usage tracking
CREATE TABLE IF NOT EXISTS public.global_usage (
    id INTEGER PRIMARY KEY DEFAULT 1,
    requests_this_minute INTEGER DEFAULT 0,
    last_minute_reset TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
INSERT INTO public.global_usage (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- RPC for atomic increment
CREATE OR REPLACE FUNCTION public.increment_global_rpm()
RETURNS void AS $$
BEGIN
  UPDATE public.global_usage 
  SET requests_this_minute = requests_this_minute + 1 
  WHERE id = 1;
END;
$$ LANGUAGE plpgsql;

-- Automated log cleanup (Supabase pg_cron)
-- This requires pg_cron to be enabled in Supabase extensions
-- SELECT cron.schedule('cleanup-logs', '0 0 * * *', $$ DELETE FROM public.usage_logs WHERE timestamp < NOW() - INTERVAL '30 days' $$);
