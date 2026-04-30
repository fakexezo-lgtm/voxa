/**
 * GET /api/health
 * Health check endpoint — returns system status.
 */

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  return res.status(200).json({
    status: 'healthy',
    version: '4.1.0',
    engine: {
      primary: process.env.GROQ_API_KEY ? 'groq-ready' : 'groq-missing',
      fallback: 'template-engine-ready',
    },
    timestamp: new Date().toISOString(),
  });
}
