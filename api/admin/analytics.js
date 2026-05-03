import { verifyAdmin } from '../lib/auth.js';
import { supabaseAdmin } from '../lib/supabase-admin.js';
import { applyCors } from '../lib/cors.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  const auth = await verifyAdmin(req);
  if (!auth.success) {
    return res.status(auth.statusCode).json({ error: auth.error });
  }

  try {
    // Total users count
    const { count: totalUsers } = await supabaseAdmin
      .from('user_profiles')
      .select('*', { count: 'exact', head: true });

    // Pro users count
    const { count: proUsers } = await supabaseAdmin
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'pro');

    // Free users count
    const { count: freeUsers } = await supabaseAdmin
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'free');

    // Total posts generated
    const { count: totalPosts } = await supabaseAdmin
      .from('posts')
      .select('*', { count: 'exact', head: true });

    // Pending payments
    const { count: pendingPayments } = await supabaseAdmin
      .from('payments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    // Global YouTube Usage
    const { data: globalStats } = await supabaseAdmin
      .from('system_stats')
      .select('global_youtube_usage')
      .eq('id', 'main')
      .single();

    return res.status(200).json({
      stats: {
        totalUsers,
        proUsers,
        freeUsers,
        totalPosts,
        pendingPayments,
        globalYoutubeUsage: globalStats?.global_youtube_usage || 0
      }
    });

  } catch (err) {
    console.error('[Penvox Admin API] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
