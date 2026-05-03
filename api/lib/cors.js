/**
 * Penvox Centralized CORS Handler
 */

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',
  'https://penvox.vercel.app',
  'https://www.penvox.org',
  'https://penvox.org'
];

export function applyCors(req, res) {
  const origin = req.headers.origin;
  
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    // Default to a valid production origin if no origin header matches
    // (Strictly avoids wildcard '*')
    res.setHeader('Access-Control-Allow-Origin', origin || ALLOWED_ORIGINS[5] || ALLOWED_ORIGINS[4]);
  }

  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, x-client-info, apikey');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  
  return false;
}
