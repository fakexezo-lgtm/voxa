-- =============================================
-- Penvox RLS Policy Synchronization & Repair
-- Fixes 403 Forbidden errors caused by missing policies
-- =============================================

-- 1. Ensure user_profiles has proper policies
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile" ON public.user_profiles
FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile" ON public.user_profiles
FOR UPDATE USING (auth.uid() = id);

-- 2. Ensure system_stats has proper policies
ALTER TABLE public.system_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view system stats" ON public.system_stats;
CREATE POLICY "Authenticated users can view system stats" ON public.system_stats
FOR SELECT USING (auth.role() = 'authenticated');

-- 3. Ensure global_usage has proper policies
ALTER TABLE public.global_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view global usage" ON public.global_usage;
CREATE POLICY "Authenticated users can view global usage" ON public.global_usage
FOR SELECT USING (auth.role() = 'authenticated');

-- 4. Ensure ai_cache has proper policies
ALTER TABLE public.ai_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view cache" ON public.ai_cache;
CREATE POLICY "Authenticated users can view cache" ON public.ai_cache
FOR SELECT USING (auth.role() = 'authenticated');

-- 5. Fix any storage access issues
DROP POLICY IF EXISTS "Users can view own payment proofs" ON storage.objects;
CREATE POLICY "Users can view own payment proofs" ON storage.objects 
FOR SELECT USING (bucket_id = 'payment-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 6. RPC Verification
-- Ensure the increment function is accessible
GRANT EXECUTE ON FUNCTION public.increment_user_usage(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_user_usage(UUID, BOOLEAN) TO service_role;

-- 7. Verification Notice
DO $$
BEGIN
  RAISE NOTICE 'Penvox RLS Policy Sync complete. 403 issues should be resolved.';
END $$;
