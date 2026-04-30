-- =============================================
-- Penvox v4.1 Database Migration
-- Run this in Supabase SQL Editor
-- =============================================

-- 1. Add 'source' column to posts table (tracks AI vs Template)
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'ai';
COMMENT ON COLUMN public.posts.source IS 'Generation source: ai or template';

-- 2. Add last_request_date for cleaner daily reset tracking
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS last_request_date TEXT DEFAULT '';

-- 3. Create post_templates table for the template fallback engine
CREATE TABLE IF NOT EXISTS public.post_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'twitter', 'reddit', 'all')),
    tone TEXT NOT NULL CHECK (tone IN ('professional', 'casual', 'witty', 'inspirational', 'educational', 'all')),
    type TEXT NOT NULL DEFAULT 'post',
    hook_slot BOOLEAN DEFAULT TRUE,
    body TEXT NOT NULL,
    cta_options TEXT[] NOT NULL DEFAULT '{}',
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Index for fast template lookups
CREATE INDEX IF NOT EXISTS idx_post_templates_platform_tone 
ON public.post_templates(platform, tone) WHERE active = TRUE;

-- 5. RLS for post_templates (read-only for authenticated users)
ALTER TABLE public.post_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active templates" ON public.post_templates;
CREATE POLICY "Anyone can read active templates" ON public.post_templates
FOR SELECT USING (active = TRUE AND auth.role() = 'authenticated');

-- 6. Seed initial templates
INSERT INTO public.post_templates (platform, tone, body, cta_options, hook_slot) VALUES
-- LinkedIn Professional
('linkedin', 'professional', 
 E'{hook}\n\nHere''s what I''ve learned:\n\n→ It changes how you approach {topic}\n→ The results speak for themselves\n→ The key is consistency\n\nMost people overlook this. Don''t be one of them.\n\nWhat''s your experience with {topic}?',
 ARRAY['What''s your take?', 'Share your experience below 👇', 'Tag someone who needs this.'],
 TRUE),

('linkedin', 'professional',
 E'I''ve been {mainVerb} {topic} recently, and I have to share something.\n\nThe biggest mistake people make is thinking it''s complicated.\n\nIt''s not.\n\nThree things that actually matter:\n\n1. Start before you feel ready\n2. Focus on fundamentals, not trends\n3. Measure what matters\n\nTag someone who needs to hear this.',
 ARRAY['Agree or disagree?', 'What would you add?'],
 FALSE),

-- LinkedIn Casual  
('linkedin', 'casual',
 E'okay so I just discovered something about {topic} and I had to share 😅\n\n{hook}\n\nhonestly didn''t expect it to be this good\n\nanyone else been sleeping on this??',
 ARRAY['anyone?? 👀', 'drop your thoughts below'],
 TRUE),

-- Twitter Professional
('twitter', 'professional',
 E'{topic} is more important than most people realize.\n\n{benefit}\n\nThe difference between those who get it and those who don''t: attention to detail.',
 ARRAY['Bookmark this.', 'RT if you agree.'],
 FALSE),

-- Twitter Witty
('twitter', 'witty',
 E'{topic}: underrated.\nComplaining about {topic}: overrated.\n\n{benefit}\n\nMath checks out.',
 ARRAY['I said what I said.', 'Fight me.'],
 FALSE),

-- Reddit Professional
('reddit', 'professional',
 E'I''ve been {mainVerb} {topic} for a while now and wanted to share some observations.\n\n{hook}\n\nThe main thing I''ve noticed: {benefit}\n\nHas anyone else found this? I''m curious whether this is a common experience or specific to my situation.\n\nHappy to share more details if useful.',
 ARRAY['Happy to answer questions.', 'Would love to hear your experience.'],
 TRUE),

-- Reddit Educational
('reddit', 'educational',
 E'Spent a lot of time learning about {topic}. Here''s what actually matters (cut through the noise version):\n\n**The basics no one explains clearly:**\n{hook}\n\n**What actually makes the difference:**\n{benefit}\n\n**What to ignore:**\nMost of the advanced stuff until you have the fundamentals solid.\n\nHappy to answer questions.',
 ARRAY['AMA in the comments.', 'What did I miss?'],
 TRUE)

ON CONFLICT DO NOTHING;

-- 7. Verify migration
DO $$
BEGIN
  RAISE NOTICE 'Penvox v4.1 migration complete.';
  RAISE NOTICE 'Tables updated: posts (source column), user_profiles (last_request_date), post_templates (new)';
END $$;
