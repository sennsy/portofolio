import {
  loadQuizState,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../_quizStore.js';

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
    const { state } = await loadQuizState();
    // Public search returns id + name ONLY (max 6 matches, zero scores)
    const matches = state.students
      .filter((s) => s.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
      .slice(0, 6)
      .map((s) => ({ id: s.id, name: s.name }));

    return res.status(200).json({ students: matches });
  } catch (err) {
    console.error('search-students error:', err);
    return res.status(500).json({ error: 'Gagal memuat daftar nama. Coba sebentar lagi.' });
  }
}
