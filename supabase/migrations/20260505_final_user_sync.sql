-- =============================================
-- Penvox FINAL STABILIZER & USER DATA SYNC
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Sync all "Anonymous" users from Auth metadata
UPDATE public.user_profiles p
SET 
    full_name = COALESCE(p.full_name, (u.raw_user_meta_data->>'full_name'), (u.raw_user_meta_data->>'name'), split_part(u.email, '@', 1)),
    email = COALESCE(p.email, u.email)
FROM auth.users u
WHERE p.id = u.id 
AND (p.full_name IS NULL OR p.full_name = 'Anonymous' OR p.email IS NULL);

-- 2. Fix the 406 Error on Payments Table
-- Ensure column types are standard and permissions are explicit
ALTER TABLE public.payments ALTER COLUMN user_id SET DATA TYPE UUID;

-- 3. Grant Explicit Select to Authenticated Users (Fixes 406/403)
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.user_profiles TO authenticated;

-- 4. Force PostgREST Cache Refresh
-- Touching the table with a comment usually triggers a reload
COMMENT ON TABLE public.payments IS 'Penvox Payments Table - Stabilized 2026-05-05';
COMMENT ON TABLE public.user_profiles IS 'Penvox Profiles Table - Stabilized 2026-05-05';

-- 5. Finalize RLS for Payments
DROP POLICY IF EXISTS "Users can view own payments" ON public.payments;
CREATE POLICY "Users can view own payments" ON public.payments 
FOR SELECT USING (auth.uid() = user_id);
