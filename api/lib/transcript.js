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
 * Fetch transcript from YouTube. Tries without language first, then English fallback.
 * Returns { text, language, error }
 */
export async function fetchTranscript(videoId) {
  // Attempt 1: Fetch without forcing any language (best compatibility)
  try {
    const data = await YoutubeTranscript.fetchTranscript(videoId);
    if (data && data.length > 0) {
      const text = data.map((t) => t.text).join(' ');
      return { text, language: 'auto', error: null };
    }
  } catch (err) {
    console.warn('[Penvox Transcript] Auto-lang attempt failed:', err.message);
  }

  // Attempt 2: Force English
  try {
    const data = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
    if (data && data.length > 0) {
      const text = data.map((t) => t.text).join(' ');
      return { text, language: 'en', error: null };
    }
  } catch (err) {
    console.warn('[Penvox Transcript] English attempt failed:', err.message);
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
