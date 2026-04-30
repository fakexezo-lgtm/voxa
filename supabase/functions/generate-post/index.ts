import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { YoutubeTranscript } from 'npm:youtube-transcript'

export const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const FREE_DAILY_LIMIT = 5;

// ─────────────────────────────────────────────
// TEMPLATE ENGINE
// ─────────────────────────────────────────────

type Platform = 'linkedin' | 'twitter' | 'reddit';
type Tone = 'professional' | 'casual' | 'witty' | 'inspirational' | 'educational';

function extractKeyPhrases(text: string) {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  const words = cleaned.split(' ');
  const topic = words.slice(0, Math.min(8, words.length)).join(' ');
  const actionWords = ['build', 'create', 'launch', 'use', 'learn', 'discover', 'try', 'implement', 'design', 'develop', 'start', 'explore', 'share'];
  const foundAction = actionWords.find(a => cleaned.toLowerCase().includes(a));
  const action = foundAction || 'working with';
  const sentences = cleaned.split(/[.!?]/);
  const benefit = sentences[sentences.length > 1 ? sentences.length - 2 : 0]?.trim() || cleaned;
  const hook = cleaned.length > 100 ? cleaned.substring(0, 97) + '...' : cleaned;
  return { topic, action, benefit, hook };
}

const linkedinTemplates: Record<string, string[]> = {
  professional: [
    `{hook}\n\nHere's what I've learned:\n\n→ It changes how you approach {topic}\n→ The results speak for themselves\n→ The key is consistency\n\nMost people overlook this. Don't be one of them.\n\nWhat's your experience with {topic}?`,
    `I've been {action} {topic} recently, and I have to share something.\n\nThe biggest mistake people make is thinking it's complicated.\n\nIt's not.\n\nThree things that actually matter:\n\n1. Start before you feel ready\n2. Focus on fundamentals, not trends\n3. Measure what matters\n\nTag someone who needs to hear this.`,
    `{benefit}\n\nThis is the kind of insight that takes years to learn.\n\nThe lesson? {topic} rewards those who pay attention.\n\nI'm still learning. But this changed my perspective.\n\nWhat's one thing {topic} has taught you?`
  ],
  casual: [
    `okay so I just discovered something about {topic} and I had to share 😅\n\n{hook}\n\nhonestly didn't expect it to be this good\n\nanyone else been sleeping on this??`,
    `real talk about {topic}:\n\n{benefit}\n\nno fluff, no fancy words — just what actually works\n\ndrop a comment if you've had a similar experience 👇`
  ],
  witty: [
    `Hot take: {topic} is the most underrated thing in your industry.\n\nEveryone's busy chasing the shiny new thing while ignoring the fundamentals.\n\n{hook}\n\nRevolutionary concept, I know.\n\n(Save this for when your colleagues finally catch up.)`
  ],
  inspirational: [
    `{hook}\n\nThis is the moment people underestimate.\n\nThe truth about {topic}:\nIt doesn't require a perfect plan.\nIt doesn't require the right time.\nIt doesn't require everything to be in order.\n\nIt requires you to start.\n\nWho needed to read this today? 👇`
  ],
  educational: [
    `Everything you need to know about {topic} in 60 seconds:\n\nThe basics:\n→ {hook}\n→ The core principle is simple: {benefit}\n→ Start here, not at the advanced stuff\n\nCommon mistakes to avoid:\n→ Overcomplicating the fundamentals\n→ Skipping the boring parts\n→ Comparing your chapter 1 to someone's chapter 20\n\nSave this for later. You'll need it.`
  ]
};

const twitterTemplates: Record<string, string[]> = {
  professional: [
    `{topic} is more important than most people realize.\n\n{benefit}\n\nThe difference between those who get it and those who don't: attention to detail.`,
    `Unpopular opinion: {hook}\n\nThe data backs this up.\nThe results back this up.\n\nAct accordingly.`
  ],
  casual: [
    `genuinely obsessed with {topic} rn\n\n{benefit}\n\nsend help 😭`
  ],
  witty: [
    `{topic}: underrated.\nComplaining about {topic}: overrated.\n\n{benefit}\n\nMath checks out.`,
    `Hot take: {hook}\n\nI said what I said.`
  ],
  inspirational: [
    `{hook}\n\nSmall actions. Big results.\n\nDon't overthink it. Start.`
  ],
  educational: [
    `{topic} in 4 bullet points:\n\n• {hook}\n• {benefit}\n• Consistency matters more than intensity\n• Start before you feel ready\n\nThread incoming 🧵`
  ]
};

const redditTemplates: Record<string, string[]> = {
  professional: [
    `I've been {action} {topic} for a while now and wanted to share some observations.\n\n{hook}\n\nThe main thing I've noticed: {benefit}\n\nHas anyone else found this? I'm curious whether this is a common experience or specific to my situation.\n\nHappy to share more details if useful.`
  ],
  casual: [
    `anyone else into {topic}?\n\njust discovered that {hook} and honestly my mind is a bit blown\n\n{benefit}\n\nis this common knowledge and i've just been living under a rock??`
  ],
  witty: [
    `{topic}: a journey\n\nDay 1: this seems straightforward\nDay 3: wait what\nDay 7: {hook}\nDay 14: {benefit}\n\n10/10 would recommend the confusion phase`
  ],
  inspirational: [
    `something {topic} taught me that I didn't expect:\n\n{hook}\n\n{benefit}\n\nnot sure if this resonates with anyone here but felt like sharing. these things don't get talked about enough imo.`
  ],
  educational: [
    `Spent a lot of time learning about {topic}. Here's what actually matters (cut through the noise version):\n\n**The basics no one explains clearly:**\n{hook}\n\n**What actually makes the difference:**\n{benefit}\n\n**What to ignore:**\nMost of the advanced stuff until you have the fundamentals solid.\n\nHappy to answer questions. This community helped me a lot when I was starting out.`
  ]
};

function generateSinglePost(idea: string, platform: Platform, tone: string, emojis: boolean): string {
  const phrases = extractKeyPhrases(idea);
  
  const templateLib = platform === 'linkedin' ? linkedinTemplates : platform === 'twitter' ? twitterTemplates : redditTemplates;
  const safeTone = tone.toLowerCase();
  const templates = templateLib[safeTone] || templateLib.professional;
  const index = Math.abs(idea.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % templates.length;
  const template = templates[index];
  
  let post = template
    .replace(/{topic}/g, phrases.topic)
    .replace(/{action}/g, phrases.action)
    .replace(/{benefit}/g, phrases.benefit)
    .replace(/{hook}/g, phrases.hook);
    
  if (!emojis) {
    post = post.replace(/[\u{1F300}-\u{1FFFF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
  }
  
  return post;
}

function summarizeTranscript(text: string, maxWords: number = 200): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const totalWords = text.split(' ').length;
  if (totalWords <= maxWords) return text;
  
  const scored = sentences.map((sentence, index) => {
    const wordCount = sentence.split(' ').length;
    const positionScore = index < 3 || index > sentences.length - 3 ? 2 : 1;
    const lengthScore = wordCount >= 8 && wordCount <= 30 ? 2 : 1;
    return { sentence: sentence.trim(), score: positionScore * lengthScore };
  });
  
  scored.sort((a, b) => b.score - a.score);
  const selected: string[] = [];
  let wordCount = 0;
  
  for (const item of scored) {
    const words = item.sentence.split(' ').length;
    if (wordCount + words <= maxWords) {
      selected.push(item.sentence);
      wordCount += words;
    }
    if (wordCount >= maxWords * 0.8) break;
  }
  return selected.join(' ').trim();
}

const YOUTUBE_REGEX = /(?:youtu\.be\/|v=|shorts\/)([A-Za-z0-9_-]{11})/;
function extractVideoId(url: string): string | null {
  const match = url.match(YOUTUBE_REGEX);
  return match ? match[1] : null;
}

// ─────────────────────────────────────────────
// HANDLER
// ─────────────────────────────────────────────

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    const supabase = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
    
    try {
        const payload = await req.json();
        const { idea, transcript: manualTranscript, url: videoUrl, tone = 'Professional', emoji = true } = payload;
        
        const authHeader = req.headers.get('Authorization');
        const { data: { user } } = await supabase.auth.getUser(authHeader?.replace('Bearer ', '') || '');
        if (!user) throw new Error("Unauthorized");

        // Usage Check
        const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
        const isAdmin = user.email === 'hamzabukhari07@gmail.com' || profile?.role === 'admin' || profile?.is_admin;
        let isFree = profile?.role === 'free' && !isAdmin;
        
        if (!isAdmin && profile?.role === 'pro' && profile?.subscription_expiry) {
            const expiry = new Date(profile.subscription_expiry);
            if (new Date() > expiry) {
                isFree = true;
            }
        }
        
        const todayUTC = new Date().toISOString().split('T')[0];
        const lastUTC = profile?.last_request_time ? new Date(profile.last_request_time).toISOString().split('T')[0] : null;
        let dailyCount = profile?.daily_count || 0;
        if (lastUTC && lastUTC !== todayUTC) {
            dailyCount = 0;
        }

        if (isFree && dailyCount >= FREE_DAILY_LIMIT) {
            return new Response(JSON.stringify({ 
                error: "Daily limit reached. Please upgrade to Pro for unlimited access.",
                upgrade_required: true,
                limit: FREE_DAILY_LIMIT,
                used: dailyCount
            }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        let ideaContent = manualTranscript || idea || "";
        let transcriptExtracted = "";

        // YouTube Transcript Extraction
        if (!ideaContent && videoUrl) {
            const vid = extractVideoId(videoUrl);
            if (!vid) {
                throw new Error("Invalid YouTube URL. Please paste a valid YouTube link.");
            }
            try {
                // Try fetching transcript without forcing a language first (best compatibility)
                const transcriptData = await YoutubeTranscript.fetchTranscript(vid);
                transcriptExtracted = transcriptData.map((t: any) => t.text).join(" ");
            } catch (err: any) {
                console.error("Primary Transcript Error:", err);
                try {
                    // Fallback to English specifically if the first one failed
                    const transcriptData = await YoutubeTranscript.fetchTranscript(vid, { lang: 'en' });
                    transcriptExtracted = transcriptData.map((t: any) => t.text).join(" ");
                } catch (secondaryErr) {
                    console.error("Secondary Transcript Error:", secondaryErr);
                    throw new Error("CAPTIONS_UNAVAILABLE");
                }
            }
            ideaContent = summarizeTranscript(transcriptExtracted, 200);
        }
        
        if (!ideaContent) {
             throw new Error("Content is required. Please provide an idea or YouTube link.");
        }

        // Generate templates for each platform
        const generatedPosts = {
            linkedin: generateSinglePost(ideaContent, 'linkedin', tone, emoji),
            twitter: generateSinglePost(ideaContent, 'twitter', tone, emoji),
            reddit: generateSinglePost(ideaContent, 'reddit', tone, emoji)
        };

        // Increment usage count
        const nextCount = (lastUTC !== todayUTC) ? 1 : dailyCount + 1;
        await supabase.from('user_profiles').update({ 
            daily_count: nextCount,
            last_request_time: new Date().toISOString()
        }).eq('id', user.id);
        
        return new Response(JSON.stringify({ 
            post: generatedPosts,
            model: "template-engine",
            used: nextCount,
            ...(transcriptExtracted ? { transcript: transcriptExtracted } : {})
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
});
