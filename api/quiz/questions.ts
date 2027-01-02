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

  try {
    const db = getAdminDb();
    // Reads ONLY public quiz_questions (answer keys live in isolated quiz_answer_keys)
    const snap = await db.collection('quiz_questions').orderBy('order', 'asc').limit(10).get();
    const questions = snap.docs
      .map((d) => {
        const data = d.data() as { order?: number; text?: string; options?: string[] };
        if (
          typeof data.text !== 'string' ||
          !Array.isArray(data.options) ||
          data.options.length !== 4
        ) {
          return null;
        }
        return {
          id: d.id,
          order: typeof data.order === 'number' ? data.order : 0,
          text: data.text,
          options: data.options.map(String),
        };
      })
      .filter((x): x is { id: string; order: number; text: string; options: string[] } => x !== null);

    return res.status(200).json({
      ready: questions.length === 10,
      count: questions.length,
      questions,
    });
  } catch (err) {
    console.error('questions error:', err);
    return res.status(500).json({ error: 'Gagal memuat soal kuis.' });
  }
}
