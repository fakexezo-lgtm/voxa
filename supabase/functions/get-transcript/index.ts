import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        const { url } = await req.json();
        const supadataKey = Deno.env.get('SUPADATA_API_KEY');

        if (!url) throw new Error("URL is required");

        let videoId = "";
        const videoIdMatch = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/);
        if (videoIdMatch?.[2] && videoIdMatch[2].length === 11) {
            videoId = videoIdMatch[2];
        } else if (url.length === 11) {
            videoId = url;
        }

        if (!videoId) throw new Error("Invalid YouTube ID");

        console.log(`[YT] Fetching for ${videoId}`);

        const response = await fetch(`https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}`, {
            headers: { 'x-api-key': supadataKey || '' }
        });

        if (!response.ok) {
            return new Response(JSON.stringify({ transcript: "", error: "API Failed" }), { 
                headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            });
        }

        const data = await response.json();
        const transcript = data.content?.map((x: any) => x.text).join(' ') || "";

        return new Response(JSON.stringify({ transcript }), { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        });

    } catch (error: any) {
        return new Response(JSON.stringify({ transcript: "", error: error.message }), { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        });
    }
});
