/**
 * Penvox Centralized CORS Handler
 */

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',
  'https://penvox.vercel.app', // Update with actual production domain
  'https://www.penvox.org'      // Update with actual production domain
];

export function applyCors(req, res) {
  const origin = req.headers.origin;
  
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    // Default to the main production origin if no origin header matches
    // (Strictly avoids wildcard '*')
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS[4] || ALLOWED_ORIGINS[3]);
  }

  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, x-client-info, apikey');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  
  return false;
}
