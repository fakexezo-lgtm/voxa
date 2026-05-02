import { supabaseAdmin } from './supabase-admin.js';

/**
 * Verify JWT token from Authorization header.
 * Returns { success, userId, email, error, statusCode }
 */
export async function verifyAuth(req) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, userId: null, email: null, error: 'Missing or invalid Authorization header', statusCode: 401 };
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return { success: false, userId: null, email: null, error: 'Invalid or expired token', statusCode: 401 };
    }

    return { 
      success: true, 
      userId: user.id, 
      email: user.email, 
      fullName: user.user_metadata?.full_name || user.user_metadata?.name || null,
      error: null, 
      statusCode: 200 
    };
  } catch (err) {
    console.error('[Penvox Auth] JWT verification failed:', err.message);
    return { success: false, userId: null, email: null, error: 'Authentication failed', statusCode: 401 };
  }
}

/**
 * Verify if the user is an admin.
 */
export async function verifyAdmin(req) {
  const auth = await verifyAuth(req);
  if (!auth.success) return auth;

  try {
    const { data: profile, error } = await supabaseAdmin
      .from('user_profiles')
      .select('is_admin')
      .eq('id', auth.userId)
      .single();

    if (error || !profile?.is_admin) {
      return { success: false, error: 'Forbidden: Admin access required', statusCode: 403 };
    }

    return { ...auth, isAdmin: true };
  } catch (err) {
    return { success: false, error: 'Authorization check failed', statusCode: 500 };
  }
}
