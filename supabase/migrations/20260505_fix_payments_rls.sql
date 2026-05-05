-- =============================================
-- Penvox Production Fix: Payments RLS & Usage RPC
-- =============================================

-- 1. Ensure payments table has correct SELECT policy for users
-- Sometimes "Users can view own payments" fails if auth.uid() isn't perfectly cast or if RLS is stuck
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own payments" ON public.payments;
CREATE POLICY "Users can view own payments" ON public.payments 
FOR SELECT USING (auth.uid() = user_id);

-- 2. Fix potential recursive call or permission issue in is_admin()
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN AS $$
BEGIN
    -- Check JWT email first (fastest, no DB hit)
    IF (auth.jwt() ->> 'email' = 'hamzabukhari07@gmail.com') THEN
        RETURN TRUE;
    END IF;

    -- Then check profile
    RETURN EXISTS (
        SELECT 1 FROM public.user_profiles 
        WHERE id = auth.uid() AND (role = 'admin' OR is_admin = true)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Fix usage increment function to be more robust
-- Explicitly handle cases where row might not exist yet
CREATE OR REPLACE FUNCTION public.increment_user_usage(target_user_id UUID, is_youtube BOOLEAN DEFAULT FALSE)
RETURNS VOID AS $$
DECLARE
    now_ts TIMESTAMPTZ := NOW();
    today_date TEXT := (now_ts AT TIME ZONE 'UTC')::DATE::TEXT;
    this_month TEXT := TO_CHAR(now_ts AT TIME ZONE 'UTC', 'YYYY-MM');
BEGIN
    -- Update existing profile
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

    -- If no row was updated, it means profile doesn't exist.
    -- We don't insert here because rate-limit.js already handles creation.
    
    -- Update global stats if youtube
    IF is_youtube THEN
        UPDATE public.system_stats 
        SET global_youtube_usage = global_youtube_usage + 1,
            updated_at = now_ts
        WHERE id = 'main';
        
        -- Ensure the row exists
        IF NOT FOUND THEN
            INSERT INTO public.system_stats (id, global_youtube_usage, updated_at)
            VALUES ('main', 1, now_ts)
            ON CONFLICT (id) DO UPDATE 
            SET global_youtube_usage = public.system_stats.global_youtube_usage + 1,
                updated_at = EXCLUDED.updated_at;
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Final permissions
GRANT EXECUTE ON FUNCTION public.increment_user_usage(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_user_usage(UUID, BOOLEAN) TO service_role;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
