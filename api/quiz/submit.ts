import { randomBytes } from 'node:crypto';
import {
  formatJakartaTime,
  isValidDocId,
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
    answers.length !== 10 ||
    !answers.every((a) => typeof a === 'number' && Number.isInteger(a) && a >= 0 && a <= 3)
  ) {
    return res.status(400).json({ error: 'Jawaban harus berisi tepat 10 pilihan A–D.' });
  }

  const typedAnswers = answers as number[];

  try {
    const mutation = await mutateQuizState(
      `quiz: simpan nilai siswa ${studentId} [skip ci]`,
      (draft) => {
        const questions = draft.questions.slice().sort((a, b) => a.order - b.order).slice(0, 10);
        if (questions.length !== 10) {
          return {
            skipWrite: true,
            result: { error: 'Soal belum lengkap 10. Hubungi guru.', status: 409 as const },
          };
        }

        const studentIdx = draft.students.findIndex((s) => s.id === studentId);
        if (studentIdx === -1) {
          return {
            skipWrite: true,
            result: { error: 'Nama siswa tidak ditemukan. Coba pilih ulang.', status: 404 as const },
          };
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

        const score = correctCount * 10;
        const student = draft.students[studentIdx];
        const prevCount = student.attemptCount ?? 0;
        const isOfficial = prevCount === 0 || typeof student.officialScore !== 'number';
        const officialScore = isOfficial ? score : (student.officialScore as number);
        const attemptNumber = prevCount + 1;
        const createdAt = formatJakartaTime();

        const nextStudent = {
          ...student,
          attemptCount: attemptNumber,
          officialScore,
          officialAt: isOfficial ? createdAt : student.officialAt,
        };
        const nextStudents = draft.students.slice();
        nextStudents[studentIdx] = nextStudent;

        const existingAttempts = Array.isArray(draft.attempts[studentId])
          ? draft.attempts[studentId].slice(-24)
          : [];
        const attemptRecord = {
          id: `a_${randomBytes(4).toString('hex')}`,
          studentId,
          score,
          answers: typedAnswers,
          isOfficial,
          attemptNumber,
          createdAt,
        };

        return {
          nextState: {
            ...draft,
            students: nextStudents,
            attempts: {
              ...draft.attempts,
              [studentId]: [...existingAttempts, attemptRecord],
            },
          },
          result: {
            status: 200 as const,
            studentName: student.name,
            score,
            officialScore,
            isOfficial,
            attemptNumber,
            review,
          },
        };
      },
    );

    if (!mutation.ok) {
      return res.status(mutation.status).json({ error: mutation.error });
    }

    if (mutation.result.status !== 200) {
      return res.status(mutation.result.status).json({ error: mutation.result.error });
    }

    const { status: _ignored, ...payload } = mutation.result;
    return res.status(200).json(payload);
  } catch (err) {
    console.error('submit quiz error:', err);
    return res.status(500).json({ error: 'Gagal mengirim jawaban. Periksa koneksi lalu coba lagi.' });
  }
}
