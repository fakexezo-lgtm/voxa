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

    return { success: true, userId: user.id, email: user.email, error: null, statusCode: 200 };
  } catch (err) {
    console.error('[Penvox Auth] JWT verification failed:', err.message);
    return { success: false, userId: null, email: null, error: 'Authentication failed', statusCode: 401 };
  }
}
