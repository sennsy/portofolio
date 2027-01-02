import {
  getAdminDb,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../_firebaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const raw = req.query.q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? '').trim().toLowerCase();
  if (q.length < 2) {
    return res.status(200).json({ students: [] });
  }
  if (q.length > 60) {
    return res.status(400).json({ error: 'Kata kunci terlalu panjang.' });
  }

  try {
    const db = getAdminDb();
    // Lightweight server-side filter across the single-class roster (returns id + name ONLY, max 6)
    const snap = await db.collection('quiz_students').select('name', 'nameLower').limit(150).get();
    const matches: { id: string; name: string }[] = [];
    for (const docSnap of snap.docs) {
      const data = docSnap.data() as { name?: string; nameLower?: string };
      const name = typeof data.name === 'string' ? data.name : '';
      const nameLower = typeof data.nameLower === 'string' ? data.nameLower : name.toLowerCase();
      if (name && nameLower.includes(q)) {
        matches.push({ id: docSnap.id, name });
        if (matches.length >= 6) break;
      }
    }
    matches.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return res.status(200).json({ students: matches.slice(0, 6) });
  } catch (err) {
    console.error('search-students error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar nama. Coba sebentar lagi.' });
  }
}
