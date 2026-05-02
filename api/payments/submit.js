import { supabaseAdmin } from '../lib/supabase-admin.js';
import { verifyAuth } from '../lib/auth.js';
import { sendAdminPaymentNotification } from '../lib/email.js';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const auth = await verifyAuth(req);
  if (!auth.success) {
    return res.status(auth.statusCode).json({ error: auth.error });
  }

  const { amount, method, proof_image_url, reference, sender_name } = req.body;

  // Validation
  if (!amount || !method || !proof_image_url || !sender_name) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (parseInt(amount) !== 1499) {
    return res.status(400).json({ error: 'Invalid amount. Must be 1499' });
  }

  try {
    // 1. Insert into database
    const { data: payment, error: insertError } = await supabaseAdmin
      .from('payments')
      .insert({
        user_id: auth.userId,
        amount: parseInt(amount),
        method,
        proof_image_url,
        reference,
        sender_details: sender_name,
        status: 'pending'
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // 2. Trigger Admin Notification
    await sendAdminPaymentNotification({
      userEmail: auth.email,
      amount: amount,
      method: method,
      reference: reference
    });

    return res.status(200).json({ 
      success: true, 
      message: 'Payment submitted successfully. Our team will review it within 1-12 hours.',
      payment 
    });

  } catch (err) {
    console.error('[Payment API] Submission error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
