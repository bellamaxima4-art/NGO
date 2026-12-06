import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error('Owner claim API is missing Supabase environment configuration.');
    return res.status(500).json({ error: 'Owner setup is temporarily unavailable. Please contact support.' });
  }

  const token = String(req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Please sign in again.' });

  try {
    const client = createClient(url, key, {
      auth: { persistSession: false },
      global: { headers: { Authorization: 'Bearer ' + token } }
    });

    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });

    if ((user.email || '').toLowerCase() !== 'bellamaxima4@gmail.com') {
      return res.status(403).json({ error: 'This account is not authorised to claim the initial workspace owner role.' });
    }

    const { data, error } = await client.rpc('claim_initial_owner');
    if (error) {
      console.error('Owner claim RPC failed:', error.message);
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({ claimed: Boolean(data), role: 'owner' });
  } catch (error) {
    console.error('Owner claim API failed:', error);
    return res.status(500).json({ error: 'The owner setup request failed. Please try again.' });
  }
}
