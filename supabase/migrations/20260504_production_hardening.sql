-- =============================================
-- Penvox Production Security Hardening
-- =============================================

-- 1. Fix Payment Proofs Privacy
-- Remove the public-access policy and replace with restricted owner/admin policy
DROP POLICY IF EXISTS "Anyone can view payment proofs" ON storage.objects;
CREATE POLICY "Users can view own payment proofs" ON storage.objects 
FOR SELECT USING (bucket_id = 'payment-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Ensure admins can still see all proofs
DROP POLICY IF EXISTS "Admins can view all payment proofs" ON storage.objects;
CREATE POLICY "Admins can view all payment proofs" ON storage.objects 
FOR SELECT USING (bucket_id = 'payment-proofs' AND public.is_admin());

-- 2. Schema Definition for system_stats (Ensure it exists)
CREATE TABLE IF NOT EXISTS public.system_stats (
    id TEXT PRIMARY KEY DEFAULT 'main',
    global_youtube_usage INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.system_stats (id, global_youtube_usage) 
VALUES ('main', 0) 
ON CONFLICT (id) DO NOTHING;

-- 3. Enable RLS on Internal Tables
ALTER TABLE public.ai_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- 4. Restrict Internal Tables to Admins/Service Role Only
-- ai_cache: Only select allowed for authenticated, insert/update for service_role only (implied by no policy)
DROP POLICY IF EXISTS "Authenticated users can query cache" ON public.ai_cache;
CREATE POLICY "Authenticated users can query cache" ON public.ai_cache 
FOR SELECT USING (auth.role() = 'authenticated');

-- system_stats: Read-only for authenticated, update for admins/service_role
DROP POLICY IF EXISTS "Anyone can view system stats" ON public.system_stats;
CREATE POLICY "Anyone can view system stats" ON public.system_stats 
FOR SELECT USING (auth.role() = 'authenticated');

-- global_usage: Read-only for authenticated
DROP POLICY IF EXISTS "Anyone can view global usage" ON public.global_usage;
CREATE POLICY "Anyone can view global usage" ON public.global_usage 
FOR SELECT USING (auth.role() = 'authenticated');

-- 5. Atomic Usage Increment RPC
-- Prevents race conditions in daily/monthly limits
CREATE OR REPLACE FUNCTION public.increment_user_usage(target_user_id UUID, is_youtube BOOLEAN DEFAULT FALSE)
RETURNS VOID AS $$
DECLARE
    now_ts TIMESTAMPTZ := NOW();
    today_date TEXT := (now_ts AT TIME ZONE 'UTC')::DATE::TEXT;
    this_month TEXT := TO_CHAR(now_ts AT TIME ZONE 'UTC', 'YYYY-MM');
BEGIN
    UPDATE public.user_profiles
    SET 
        daily_count = CASE 
            WHEN last_request_time::DATE::TEXT != today_date THEN 1 
            ELSE daily_count + 1 
        END,
        monthly_count = CASE 
            WHEN last_month != this_month THEN 1 
            ELSE monthly_count + 1 
        END,
        youtube_daily_count = CASE 
            WHEN is_youtube AND last_request_time::DATE::TEXT != today_date THEN 1
            WHEN is_youtube THEN youtube_daily_count + 1
            ELSE youtube_daily_count
        END,
        youtube_monthly_count = CASE 
            WHEN is_youtube AND last_month != this_month THEN 1
            WHEN is_youtube THEN youtube_monthly_count + 1
            ELSE youtube_monthly_count
        END,
        last_request_time = now_ts,
        last_month = this_month
    WHERE id = target_user_id;

    -- Update global stats if youtube
    IF is_youtube THEN
        UPDATE public.system_stats 
        SET global_youtube_usage = global_youtube_usage + 1,
            updated_at = now_ts
        WHERE id = 'main';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Verification
DO $$
BEGIN
  RAISE NOTICE 'Penvox production hardening complete.';
END $$;
