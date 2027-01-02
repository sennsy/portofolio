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

  try {
    const { state } = await loadQuizState();
    // Strip correctIndex strictly on the server before returning questions to students
    const questions = state.questions
      .slice()
      .sort((a, b) => a.order - b.order)
      .slice(0, 10)
      .map((q) => ({
        id: q.id,
        order: q.order,
        text: q.text,
        options: q.options.map(String),
      }));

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
