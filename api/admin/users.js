import { verifyAdmin } from '../lib/auth.js';
import { supabaseAdmin } from '../lib/supabase-admin.js';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const auth = await verifyAdmin(req);
  if (!auth.success) {
    return res.status(auth.statusCode).json({ error: auth.error });
  }

  const { id } = req.query;

  try {
    if (req.method === 'GET') {
      if (id) {
        // Get single user details
        const { data: user, error } = await supabaseAdmin
          .from('user_profiles')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) throw error;

        const { data: { user: authUser } } = await supabaseAdmin.auth.admin.getUserById(id);
        
        const now = new Date();
        const todayUTC = now.toISOString().split('T')[0];
        const thisMonth = now.toISOString().substring(0, 7);

        const lastUTC = user.last_request_time ? new Date(user.last_request_time).toISOString().split('T')[0] : null;
        const lastMonth = user.last_month || '';

        const effectiveCounts = {
          daily_count: user.daily_count || 0,
          monthly_count: user.monthly_count || 0,
          youtube_daily_count: user.youtube_daily_count || 0,
          youtube_monthly_count: user.youtube_monthly_count || 0
        };

        if (lastUTC && lastUTC !== todayUTC) {
          effectiveCounts.daily_count = 0;
          effectiveCounts.youtube_daily_count = 0;
        }

        if (lastMonth && lastMonth !== thisMonth) {
          effectiveCounts.monthly_count = 0;
          effectiveCounts.youtube_monthly_count = 0;
        }

        const mergedUser = {
          ...user,
          ...effectiveCounts,
          email: user.email || authUser?.email || null,
          full_name: user.full_name || authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || null
        };

        // Also get their payment history
        const { data: payments } = await supabaseAdmin
          .from('payments')
          .select('*')
          .eq('user_id', id)
          .order('created_at', { ascending: false });

        return res.status(200).json({ user: mergedUser, payments: payments || [] });
      } else {
        // List users with filters
        const { role, search, page = 1, limit = 20 } = req.query;
        const from = (page - 1) * limit;
        const to = from + limit - 1;

        let query = supabaseAdmin
          .from('user_profiles')
          .select('*', { count: 'exact' });

        if (role && role !== 'all') {
          query = query.eq('role', role);
        }

        if (search) {
          query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
        }

        const { data: profiles, count, error } = await query
          .order('created_at', { ascending: false })
          .range(from, to);

        if (error) throw error;

        // Fetch auth users to get emails/names for users who haven't synced yet
        const { data: { users: authUsers } } = await supabaseAdmin.auth.admin.listUsers();
        
        const now = new Date();
        const todayUTC = now.toISOString().split('T')[0];
        const thisMonth = now.toISOString().substring(0, 7);

        const mergedUsers = profiles.map(profile => {
          const authUser = authUsers.find(u => u.id === profile.id);
          
          const lastUTC = profile.last_request_time ? new Date(profile.last_request_time).toISOString().split('T')[0] : null;
          const lastMonth = profile.last_month || '';

          const effectiveCounts = {
            daily_count: profile.daily_count || 0,
            monthly_count: profile.monthly_count || 0,
            youtube_daily_count: profile.youtube_daily_count || 0,
            youtube_monthly_count: profile.youtube_monthly_count || 0
          };

          if (lastUTC && lastUTC !== todayUTC) {
            effectiveCounts.daily_count = 0;
            effectiveCounts.youtube_daily_count = 0;
          }

          if (lastMonth && lastMonth !== thisMonth) {
            effectiveCounts.monthly_count = 0;
            effectiveCounts.youtube_monthly_count = 0;
          }

          return {
            ...profile,
            ...effectiveCounts,
            email: profile.email || authUser?.email || null,
            full_name: profile.full_name || authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || null
          };
        });

        return res.status(200).json({ 
          users: mergedUsers, 
          total: count,
          page: parseInt(page),
          totalPages: Math.ceil(count / limit)
        });
      }
    }

    if (req.method === 'PATCH') {
      if (!id) return res.status(400).json({ error: 'User ID is required' });
      
      const { role, daily_count, subscription_expiry, subscription_status } = req.body;
      const updates = {};
      
      if (role !== undefined) updates.role = role;
      if (daily_count !== undefined) updates.daily_count = daily_count;
      if (subscription_expiry !== undefined) updates.subscription_expiry = subscription_expiry;
      if (subscription_status !== undefined) updates.subscription_status = subscription_status;

      const { data, error } = await supabaseAdmin
        .from('user_profiles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return res.status(200).json({ user: data });
    }

    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'User ID is required' });
      
      // Note: This only deletes from user_profiles. 
      // In a real app, you might want to delete from auth.users too,
      // but that requires more care with Supabase Admin API.
      const { error } = await supabaseAdmin
        .from('user_profiles')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return res.status(200).json({ message: 'User deleted successfully' });
    }

  } catch (err) {
    console.error('[Penvox Admin API] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
