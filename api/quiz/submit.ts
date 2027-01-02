import { randomBytes } from 'node:crypto';
import {
  formatJakartaTime,
  getGitHubConfig,
  isValidDocId,
  loadQuizState,
  mutateQuizState,
  parseJsonBody,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../_quizStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const body = parseJsonBody(req);
  const { studentId, answers } = body;

  if (!isValidDocId(studentId)) {
    return res.status(400).json({ error: 'Identitas siswa tidak valid.' });
  }

  if (
    !Array.isArray(answers) ||
    answers.length < 1 ||
    answers.length > 20 ||
    !answers.every((a) => typeof a === 'number' && Number.isInteger(a) && a >= 0 && a <= 3)
  ) {
    return res.status(400).json({ error: 'Jawaban tidak lengkap atau format tidak valid.' });
  }

  const typedAnswers = answers as number[];

  try {
    // Load questions & grade directly from data/quiz-state.json (zero tokens required)
    const { state } = await loadQuizState();
    const questions = state.questions.slice().sort((a, b) => a.order - b.order).slice(0, 20);
    if (questions.length < 1) {
      return res.status(409).json({ error: 'Soal belum tersedia. Hubungi guru.' });
    }
    if (typedAnswers.length !== questions.length) {
      return res.status(400).json({
        error: `Jumlah jawaban harus sesuai jumlah soal (${questions.length} soal).`,
      });
    }

    const student = state.students.find((s) => s.id === studentId);
    if (!student) {
      return res.status(404).json({ error: 'Nama siswa tidak ditemukan. Coba pilih ulang.' });
    }

    let correctCount = 0;
    const review = questions.map((q, i) => {
      const selectedIndex = typedAnswers[i];
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        index: i,
        text: q.text,
        selectedIndex,
        correctIndex: q.correctIndex,
        correctOption: q.options[q.correctIndex],
        isCorrect,
      };
    });

    const total = questions.length;
    const score = Math.round((correctCount / total) * 100);

    // Optional: if GITHUB_TOKEN is configured later, persist attempt to GitHub automatically
    if (getGitHubConfig()) {
      const mutation = await mutateQuizState(
        `quiz: simpan nilai siswa ${studentId} [skip ci]`,
        (draft) => {
          const idx = draft.students.findIndex((s) => s.id === studentId);
          if (idx === -1) {
            return { skipWrite: true, result: null };
          }
          const target = draft.students[idx];
          const prevCount = target.attemptCount ?? 0;
          const isOfficial = prevCount === 0 || typeof target.officialScore !== 'number';
          const officialScore = isOfficial ? score : (target.officialScore as number);
          const attemptNumber = prevCount + 1;
          const createdAt = formatJakartaTime();

          const nextStudents = draft.students.slice();
          nextStudents[idx] = {
            ...target,
            attemptCount: attemptNumber,
            officialScore,
            officialAt: isOfficial ? createdAt : target.officialAt,
          };

          const existing = Array.isArray(draft.attempts[studentId])
            ? draft.attempts[studentId].slice(-24)
            : [];
          return {
            nextState: {
              ...draft,
              students: nextStudents,
              attempts: {
                ...draft.attempts,
                [studentId]: [
                  ...existing,
                  {
                    id: `a_${randomBytes(4).toString('hex')}`,
                    studentId,
                    score,
                    answers: typedAnswers,
                    isOfficial,
                    attemptNumber,
                    createdAt,
                  },
                ],
              },
            },
            result: {
              officialScore,
              isOfficial,
              attemptNumber,
            },
          };
        },
      );

      if (mutation.ok && mutation.result) {
        return res.status(200).json({
          studentName: student.name,
          score,
          correctCount,
          totalQuestions: total,
          officialScore: mutation.result.officialScore,
          isOfficial: mutation.result.isOfficial,
          attemptNumber: mutation.result.attemptNumber,
          savedOnline: true,
          review,
        });
      }
    }

    // Zero-token deploy mode: return graded score immediately without requiring any env var
    return res.status(200).json({
      studentName: student.name,
      score,
      correctCount,
      totalQuestions: total,
      officialScore: score,
      isOfficial: true,
      attemptNumber: 1,
      savedOnline: false,
      review,
    });
  } catch (err) {
    console.error('submit quiz error:', err);
    return res.status(500).json({ error: 'Gagal menghitung nilai. Coba ketuk sekali lagi.' });
  }
}
