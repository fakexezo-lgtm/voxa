/**
 * GET /api/ping
 * Keep-alive endpoint for Supabase free tier.
 * Called by Vercel cron (Mon + Thu at 12:00 UTC).
 */

import { supabaseAdmin } from './lib/supabase-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // Simple query to keep Supabase connection alive
    const { data, error } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .limit(1);

    if (error) {
      console.error('[Penvox Ping] Supabase query failed:', error.message);
      return res.status(500).json({ status: 'error', message: error.message });
    }

    return res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      db: 'connected',
    });
  } catch (err) {
    console.error('[Penvox Ping] Error:', err.message);
    return res.status(500).json({ status: 'error', message: err.message });
  }
}
