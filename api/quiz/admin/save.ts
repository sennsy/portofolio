import { verifySessionRequest } from '../../_quizAuth.js';
import {
  isValidDocId,
  mutateQuizState,
  parseJsonBody,
  setNoStore,
  validateAdminPayload,
  type VercelRequest,
  type VercelResponse,
} from '../../_quizStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const session = verifySessionRequest(req);
  if (!session) {
    return res.status(401).json({ error: 'Sesi berakhir. Silakan masuk ulang.' });
  }

  const body = parseJsonBody(req);

  // Admin-only score reset action
  if (body.action === 'reset-score') {
    if (session.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya admin yang bisa mereset nilai siswa.' });
    }
    const studentId = body.studentId;
    if (!isValidDocId(studentId)) {
      return res.status(400).json({ error: 'ID siswa tidak valid.' });
    }
    const mutation = await mutateQuizState(
      `quiz: reset nilai siswa ${studentId} oleh ${session.operator} [skip ci]`,
      (draft) => {
        const idx = draft.students.findIndex((s) => s.id === studentId);
        if (idx === -1) {
          return { skipWrite: true, result: null };
        }
        const nextStudents = draft.students.slice();
        nextStudents[idx] = {
          id: nextStudents[idx].id,
          name: nextStudents[idx].name,
          attemptCount: 0,
        };
        const nextAttempts = { ...draft.attempts };
        delete nextAttempts[studentId];
        return {
          nextState: {
            ...draft,
            students: nextStudents,
            attempts: nextAttempts,
          },
          result: nextStudents,
        };
      },
    );
    if (!mutation.ok) {
      return res.status(mutation.status).json({ error: mutation.error });
    }
    return res.status(200).json({
      ok: true,
      updatedAt: mutation.updatedAt,
      commitUrl: mutation.commitUrl,
      message: 'Nilai siswa berhasil direset.',
    });
  }

  const validated = validateAdminPayload({
    students: body.students,
    questions: body.questions,
  });
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }
  if (!validated.students && !validated.questions) {
    return res.status(400).json({ error: 'Tidak ada perubahan untuk disimpan.' });
  }

  try {
    const mutation = await mutateQuizState(
      `quiz: deploy perubahan oleh ${session.operator}`,
      (draft) => {
        let nextStudents = draft.students;
        let nextAttempts = draft.attempts;

        if (validated.students) {
          const existingMap = new Map(draft.students.map((s) => [s.id, s]));
          const keepIds = new Set(validated.students.map((s) => s.id));
          // Preserve official scores & attempt counts when students are renamed or reordered
          nextStudents = validated.students.map((s) => {
            const prev = existingMap.get(s.id);
            if (!prev) return s;
            return {
              id: s.id,
              name: s.name,
              attemptCount: prev.attemptCount,
              ...(typeof prev.officialScore === 'number' ? { officialScore: prev.officialScore } : {}),
              ...(prev.officialAt ? { officialAt: prev.officialAt } : {}),
            };
          });
          nextAttempts = {};
          for (const [sid, list] of Object.entries(draft.attempts)) {
            if (keepIds.has(sid)) nextAttempts[sid] = list;
          }
        }

        const nextQuestions = validated.questions ?? draft.questions;

        return {
          nextState: {
            ...draft,
            students: nextStudents,
            questions: nextQuestions,
            attempts: nextAttempts,
          },
          result: {
            students: nextStudents,
            questions: nextQuestions,
            attempts: nextAttempts,
          },
        };
      },
    );

    if (!mutation.ok) {
      return res.status(mutation.status).json({ error: mutation.error });
    }

    return res.status(200).json({
      ok: true,
      updatedAt: mutation.updatedAt,
      commitUrl: mutation.commitUrl,
      ...mutation.result,
      message: 'Perubahan tersimpan dan langsung aktif di /quiz/.',
    });
  } catch (err) {
    console.error('admin save error:', err);
    return res.status(500).json({ error: 'Gagal menyimpan & deploy perubahan.' });
  }
}
