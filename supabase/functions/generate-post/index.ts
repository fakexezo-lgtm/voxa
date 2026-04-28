import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface Limits {
    free_daily_limit: number;
    pro_monthly_limit: number;
    pro_youtube_monthly: number;
    cooldown_seconds: number;
    hourly_limit: number;
    global_rpm_limit: number;
    ip_hourly_limit: number;
}

const DEFAULT_LIMITS: Limits = {
    free_daily_limit: 5,
    pro_monthly_limit: 1000,
    pro_youtube_monthly: 20,
    cooldown_seconds: 20,
    hourly_limit: 10,
    global_rpm_limit: 60,
    ip_hourly_limit: 50
};

const INPUT_CHAR_LIMIT = 20000;

async function hashString(str: string) {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function fetchWithRetry(url: string, options: any, timeoutMs: number, retries: number = 2): Promise<any> {
    let lastErr: any = null;
    for (let i = 0; i <= retries; i++) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { ...options, signal: controller.signal });
            if (!response.ok && i < retries && (response.status === 429 || response.status >= 500)) {
                await new Promise(r => setTimeout(r, 500 * (i + 1)));
                continue;
            }
            return { response, id };
        } catch (error: any) {
            clearTimeout(id);
            lastErr = error;
            if (i < retries) {
                await new Promise(r => setTimeout(r, 500 * (i + 1)));
                continue;
            }
        }
    }
    throw lastErr || new Error("Fetch failed");
}

async function callProvider(provider: string, model: string, keys: any, prompt: string, maxTokens: number): Promise<any> {
    const timeout = 20000;
    let url = "";
    let headers: any = { "Content-Type": "application/json" };
    let body: any = {};

    if (provider === "google") {
        url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${keys.gemini}`;
        body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 } };
    } else if (provider === "openrouter") {
        url = "https://openrouter.ai/api/v1/chat/completions";
        headers["Authorization"] = `Bearer ${keys.openrouter}`;
        headers["HTTP-Referer"] = "https://penvox.app";
        body = { model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens };
    } else if (provider === "groq") {
        url = "https://api.groq.com/openai/v1/chat/completions";
        headers["Authorization"] = `Bearer ${keys.groq}`;
        body = { model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens };
    }

    const { response, id } = await fetchWithRetry(url, { method: "POST", headers, body: JSON.stringify(body) }, timeout, 1);
    
    let data;
    try {
        data = await response.json();
    } catch (e) {
        throw new Error(`Failed to parse response as JSON from ${provider}. Status: ${response.status}`);
    } finally {
        clearTimeout(id);
    }

    if (!response.ok) {
        const msg = data?.error?.message || data?.error || JSON.stringify(data) || "Unknown Error";
        throw new Error(`[${response.status}] ${msg}`);
    }

    if (data.choices && data.choices[0]?.finish_reason === "error") {
        throw new Error("Provider finish_reason was error");
    }

    const text = provider === "google" ? data.candidates?.[0]?.content?.parts?.[0]?.text : data.choices?.[0]?.message?.content;
    if (!text) {
        console.error(`[AI DEBUG] ${provider} response:`, JSON.stringify(data));
        throw new Error("Empty text response from provider");
    }
    
    return { text, model, raw: data };
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const keys = {
        gemini: Deno.env.get('GEMINI_API_KEY') || '',
        openrouter: Deno.env.get('OPENROUTER_API_KEY') || '',
        groq: Deno.env.get('GROQ_API_KEY') || '',
        supadata: Deno.env.get('SUPADATA_API_KEY') || ''
    };

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const ipAddress = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";

    let userId: string | null = null;
    let requestType = 'text';
    let success = false;
    let errorMessage = '';
    let usedModel = 'unknown';

    try {
        const payload = await req.json();
        const { idea, url, tone = 'Professional', chars = 250, emoji = true } = payload;
        requestType = url ? 'youtube' : 'text';

        const authHeader = req.headers.get('Authorization');
        if (!authHeader) throw new Error("Unauthorized.");
        const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
        if (!user) throw new Error("Unauthorized.");
        userId = user.id;

        // 1. LIMIT CHECKS
        const [{ data: configData }, { data: profileData }] = await Promise.all([
            supabaseAdmin.from('system_config').select('value').eq('key', 'limits').single(),
            supabaseAdmin.from('user_profiles').select('*').eq('id', user.id).single()
        ]);
        const limits = configData?.value ? { ...DEFAULT_LIMITS, ...configData.value } : DEFAULT_LIMITS;
        const profile = profileData || { id: user.id, is_admin: false, role: 'free' };
        
        if (!profile.is_admin) {
            if ((profile.monthly_count || 0) >= (profile.monthly_usage_cap || 5000)) throw new Error("Monthly cap exceeded.");
            const now = new Date();
            const lastReq = new Date(profile.last_request_time || 0);
            if ((now.getTime() - lastReq.getTime()) < (limits.cooldown_seconds * 1000)) throw new Error("Slow down.");
            
            const isNewDay = now.toDateString() !== new Date(profile.last_daily_reset || 0).toDateString();
            if (profile.role !== 'pro' && !isNewDay && (profile.daily_count || 0) >= limits.free_daily_limit) throw new Error("Daily limit reached.");
        }

        // 2. DATA PREPARATION
        let sourceText = idea || "";
        if (requestType === 'youtube') {
            // Task 4: Log backend input
            console.log(`[YT DEBUG] Received raw URL/Input: "${url}"`);

            // Task 2: Robust Extraction (Expect URL but handle clean ID too)
            let videoId = "";
            const videoIdMatch = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/);
            
            if (videoIdMatch?.[2] && videoIdMatch[2].length === 11) {
                videoId = videoIdMatch[2];
            } else if (url.length === 11) {
                // Trust input if it's exactly 11 chars (clean ID)
                videoId = url;
            }
            
            if (!videoId) {
                console.error(`[YT ERROR] Invalid format: ${url}`);
                throw new Error("Invalid YouTube URL. Please provide a standard video link.");
            }

            console.log(`[YT DEBUG] Final videoId for processing: ${videoId}`);

            const { data: cachedT } = await supabaseAdmin.from('youtube_transcripts').select('transcript').eq('video_id', videoId).single();
            if (cachedT) {
                console.log(`[YT CACHE] Hit for ${videoId}`);
                sourceText = cachedT.transcript;
            } else {
                console.log(`[YT DEBUG] Fetching transcript from Supadata for ${videoId}...`);
                try {
                    // Task 7: 10s timeout to fail fast
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 10000);

                    const sRes = await fetch(`https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}`, { 
                        headers: { 'x-api-key': keys.supadata },
                        signal: controller.signal
                    });
                    
                    clearTimeout(timeoutId);

                    // Task 6: Handle API failure properly
                    if (!sRes.ok) {
                        const errText = await sRes.text();
                        console.error(`[YT API FAIL] Status: ${sRes.status}, Response: ${errText}`);
                        throw new Error(`Transcript service error (${sRes.status}).`);
                    }
                    
                    const tData = await sRes.json();
                    
                    // Task 1: Fix transcript parsing
                    if (!tData.content || !Array.isArray(tData.content)) {
                        console.error("[YT ERROR] Missing content array:", JSON.stringify(tData));
                        throw new Error("Transcript not available for this video.");
                    }

                    // Task 4: Log videoId and content count
                    console.log(`[YT DEBUG] videoId: ${videoId}, content items: ${tData.content.length}`);
                    
                    sourceText = tData.content.map((x: any) => x.text).join(' ');
                    
                    // Task 2: Validate before AI
                    if (sourceText.length < 50) {
                        console.error(`[YT ERROR] Transcript too short (${sourceText.length} chars)`);
                        throw new Error("Transcript not available.");
                    }

                    // Task 4: Log final length
                    console.log(`[YT SUCCESS] Final transcript length: ${sourceText.length}`);

                    // Non-blocking cache update
                    supabaseAdmin.from('youtube_transcripts')
                        .upsert({ video_id: videoId, transcript: sourceText })
                        .then(({error}) => error && console.error("[YT CACHE ERROR]", error.message));
                } catch (e: any) {
                    if (e.name === 'AbortError') {
                        console.error("[YT TIMEOUT] Supadata took too long");
                        throw new Error("Transcript service timed out. Please try again.");
                    }
                    console.error("[YT FLOW ERROR]", e.message);
                    throw e; 
                }
            }
        }

        const trimmedInput = sourceText.substring(0, INPUT_CHAR_LIMIT);
        console.log(`[AI DEBUG] Input chars: ${trimmedInput.length}, Request type: ${requestType}`);
        
        const prompt = `Generate 3 social media posts (LinkedIn, Twitter, Reddit) from this text.\nTone: ${tone}\nMax: ${chars} chars.\nEmoji: ${emoji}\n\nText:\n${trimmedInput}\n\nReturn EXACT JSON: {"linkedin":"","twitter":"","reddit":""}`;
        
        // 3. CACHE CHECK
        const inputHash = await hashString(prompt);
        const { data: cachedResult } = await supabaseAdmin.from('ai_cache').select('output').eq('input_hash', inputHash).single();
        if (cachedResult) {
            console.log(`[AI CACHE] Hit for hash: ${inputHash}`);
            return new Response(JSON.stringify({ post: cachedResult.output, cached: true, model: "cache" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        // 4. FALLBACK LOOP
        const providers = [
            { id: "google", model: "gemini-2.5-flash-lite" },
            { id: "google", model: "gemini-2.5-flash" },
            { id: "openrouter", model: "mistralai/mistral-small-2402" },
            { id: "groq", model: "llama3-8b-8192" }
        ];

        let finalPost = null;
        const maxTokens = (profile?.role === 'pro' || profile?.is_admin) ? 1800 : 800;

        for (const p of providers) {
            try {
                // Check if we have the key for this provider
                const key = p.id === 'google' ? keys.gemini : (p.id === 'openrouter' ? keys.openrouter : keys.groq);
                if (!key || key.length < 10) {
                    console.log(`[AI SKIP] Provider ${p.id} skipped: No valid API key found.`);
                    continue;
                }

                const result = await callProvider(p.id, p.model, keys, prompt, maxTokens);
                const cleaned = result.text.replace(/```json/g, '').replace(/```/g, '').trim();
                finalPost = JSON.parse(cleaned);
                usedModel = result.model;
                success = true;
                break;
            } catch (err) {
                console.error(`[AI FAIL] Provider ${p.id} (${p.model}):`, err.message);
                continue;
            }
        }

        if (!success) throw new Error("AI providers are failing. Check your API keys in Supabase Secrets.");

        // 5. POST-PROCESS
        await Promise.all([
            supabaseAdmin.from('ai_cache').insert({ input_hash: inputHash, output: finalPost }),
            !profile.is_admin ? supabaseAdmin.from('user_profiles').update({
                last_request_time: new Date().toISOString(),
                daily_count: (profile.daily_count || 0) + 1,
                monthly_count: (profile.monthly_count || 0) + 1,
                last_daily_reset: new Date().toDateString() === new Date(profile.last_daily_reset || 0).toDateString() ? profile.last_daily_reset : new Date().toISOString()
            }).eq('id', userId) : Promise.resolve()
        ]);

        return new Response(JSON.stringify({ 
            post: finalPost, 
            model: usedModel, 
            transcript: requestType === 'youtube' ? sourceText : null 
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } catch (error: any) {
        errorMessage = error.message;
        return new Response(JSON.stringify({ error: errorMessage }), { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 });
    } finally {
        if (userId || ipAddress) {
            await supabaseAdmin.from('usage_logs').insert({
                user_id: userId, ip_address: ipAddress, request_type: requestType, success: success,
                error_message: errorMessage || null, model_used: usedModel
            });
        }
    }
});
