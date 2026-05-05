import { YoutubeTranscript } from 'youtube-transcript';

const YOUTUBE_REGEX = /(?:youtu\.be\/|v=|shorts\/)([A-Za-z0-9_-]{11})/;

/**
 * Extract video ID from various YouTube URL formats.
 */
export function extractVideoId(url) {
  if (!url) return null;
  const match = url.match(YOUTUBE_REGEX);
  return match ? match[1] : null;
}

/**
 * Fetch transcript from YouTube. Tries Supadata first, then youtube-transcript, then English fallback.
 * FALLBACK: If captions fail, tries to fetch the video title.
 * Returns { text, language, error, isFallback }
 */
export async function fetchTranscript(videoId) {
  const supadataKey = process.env.SUPADATA_API_KEY;

  // Attempt 1: Supadata API (Fastest if key is present)
  if (supadataKey) {
    try {
      const response = await fetch(`https://api.supadata.ai/v1/youtube/transcript?videoId=${videoId}`, {
          headers: { 'x-api-key': supadataKey },
          signal: AbortSignal.timeout(5000) // 5s timeout for API
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.content?.map((x) => x.text).join(' ');
        if (text) return { text, language: 'auto', error: null, isFallback: false };
      }
    } catch (err) {
      console.warn('[Penvox Transcript] Supadata failed:', err.message);
    }
  }

  // Attempt 2: Metadata Fallback (Title extraction) - Fast and usually works
  let videoTitle = null;
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(3000)
    });
    const html = await res.text();
    const titleMatch = html.match(/<title>(.*?) - YouTube<\/title>/i);
    if (titleMatch && titleMatch[1]) {
      videoTitle = titleMatch[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    }
  } catch (err) { /* ignore */ }

  // Attempt 3: Library Fetch (Often blocked on serverless)
  try {
    // Wrap in a timeout promise to prevent hanging
    const libraryFetch = YoutubeTranscript.fetchTranscript(videoId);
    const data = await Promise.race([
      libraryFetch,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 6000))
    ]);

    if (data && data.length > 0) {
      const text = data.map((t) => t.text).join(' ');
      return { text, language: 'auto', error: null, isFallback: false };
    }
  } catch (err) {
    console.warn('[Penvox Transcript] Library fetch failed or timed out:', err.message);
  }

  // If we have a title but no transcript, use the title
  if (videoTitle) {
    return { 
      text: `Video Title: ${videoTitle}. (Note: Full transcript unavailable, generating based on title)`, 
      language: 'meta', 
      error: null, 
      isFallback: true 
    };
  }

  return { text: null, language: null, error: 'CAPTIONS_UNAVAILABLE' };
}

/**
 * Clean transcript text — remove filler words, [Music] tags, etc.
 */
export function cleanTranscript(text) {
  if (!text) return '';
  return text
    .replace(/\[Music\]/gi, '')
    .replace(/\[Applause\]/gi, '')
    .replace(/\[Laughter\]/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Summarize transcript to a target word count, preserving the most important sentences.
 */
export function summarizeTranscript(text, maxWords = 200) {
  if (!text) return '';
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
  const selected = [];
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
