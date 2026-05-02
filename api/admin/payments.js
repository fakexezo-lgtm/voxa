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
      const { status } = req.query;

      // 1. Fetch payments with a simple query first to prevent 500 error
      let query = supabaseAdmin.from('payments').select('*');
      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data: payments, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      // 2. Fetch all user profiles for these payments to manually join them
      const userIds = [...new Set(payments.map(p => p.user_id))].filter(Boolean);
      let profiles = [];
      
      if (userIds.length > 0) {
        const { data: profileData } = await supabaseAdmin
          .from('user_profiles')
          .select('id, full_name, email')
          .in('id', userIds);
        profiles = profileData || [];
      }

      // 3. Combine the data
      const enrichedPayments = payments.map(p => ({
        ...p,
        user_profiles: profiles.find(profile => profile.id === p.user_id) || null
      }));

      return res.status(200).json({ payments: enrichedPayments });
    }

    if (req.method === 'PATCH') {
      if (!id) return res.status(400).json({ error: 'Payment ID is required' });
      
      const { status } = req.body;
      if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      // 1. Get payment details to get user_id
      const { data: payment, error: fetchError } = await supabaseAdmin
        .from('payments')
        .select('user_id')
        .eq('id', id)
        .single();

      if (fetchError || !payment) throw new Error('Payment not found');

      // 2. Update payment status
      const { error: updateError } = await supabaseAdmin
        .from('payments')
        .update({ status })
        .eq('id', id);

      if (updateError) throw updateError;

      // 3. If approved, upgrade user to Pro
      if (status === 'approved') {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30);

        const { error: userError } = await supabaseAdmin
          .from('user_profiles')
          .update({
            role: 'pro',
            subscription_status: 'active',
            subscription_expiry: expiryDate.toISOString(),
            daily_count: 0,
            monthly_count: 0,
            youtube_daily_count: 0,
            youtube_monthly_count: 0
          })
          .eq('id', payment.user_id);

        if (userError) throw userError;
      }

      return res.status(200).json({ success: true, status });
    }

    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'Payment ID is required' });

      const { error: deleteError } = await supabaseAdmin
        .from('payments')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      return res.status(200).json({ success: true });
    }

  } catch (err) {
    console.error('[Penvox Admin API] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
