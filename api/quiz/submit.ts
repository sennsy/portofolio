import { FieldValue } from 'firebase-admin/firestore';
import {
  getAdminDb,
  isValidDocId,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../_firebaseAdmin.js';

interface SubmitBody {
  studentId?: unknown;
  answers?: unknown;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  let body: SubmitBody = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as SubmitBody;
    } catch {
      return res.status(400).json({ error: 'Format pengiriman tidak valid.' });
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body as SubmitBody;
  }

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
    const db = getAdminDb();

    // Load 10 questions & isolated answer keys server-side only
    const [qSnap, kSnap] = await Promise.all([
      db.collection('quiz_questions').orderBy('order', 'asc').limit(10).get(),
      db.collection('quiz_answer_keys').limit(10).get(),
    ]);

    if (qSnap.size !== 10) {
      return res.status(409).json({ error: 'Soal belum lengkap 10. Hubungi guru.' });
    }

    const keyMap = new Map<string, number>();
    for (const docSnap of kSnap.docs) {
      const k = docSnap.data().correctIndex;
      if (typeof k === 'number' && Number.isInteger(k) && k >= 0 && k <= 3) {
        keyMap.set(docSnap.id, k);
      }
    }

    let correctCount = 0;
    const review: {
      index: number;
      text: string;
      selectedIndex: number;
      correctIndex: number;
      correctOption: string;
      isCorrect: boolean;
    }[] = [];

    for (let i = 0; i < qSnap.docs.length; i += 1) {
      const qDoc = qSnap.docs[i];
      const qData = qDoc.data() as { text?: string; options?: string[] };
      const correctIndex = keyMap.get(qDoc.id);
      if (
        correctIndex === undefined ||
        typeof qData.text !== 'string' ||
        !Array.isArray(qData.options) ||
        qData.options.length !== 4
      ) {
        return res.status(500).json({ error: 'Kunci jawaban belum lengkap. Hubungi guru.' });
      }
      const selectedIndex = typedAnswers[i];
      const isCorrect = selectedIndex === correctIndex;
      if (isCorrect) correctCount += 1;

      review.push({
        index: i,
        text: qData.text,
        selectedIndex,
        correctIndex,
        correctOption: String(qData.options[correctIndex]),
        isCorrect,
      });
    }

    const score = correctCount * 10;
    const studentRef = db.collection('quiz_students').doc(studentId);
    const attemptRef = studentRef.collection('attempts').doc();

    // Atomic transaction guarantees the FIRST submission locks officialScore permanently
    const result = await db.runTransaction(async (tx) => {
      const sSnap = await tx.get(studentRef);
      if (!sSnap.exists) {
        return null;
      }

      const sData = sSnap.data() as {
        name?: string;
        attemptCount?: number;
        officialScore?: number;
      };
      const prevCount = typeof sData.attemptCount === 'number' ? sData.attemptCount : 0;
      const isOfficial = prevCount === 0 || typeof sData.officialScore !== 'number';
      const officialScore = isOfficial ? score : (sData.officialScore as number);
      const attemptNumber = prevCount + 1;
      const now = FieldValue.serverTimestamp();

      tx.set(attemptRef, {
        studentId,
        score,
        answers: typedAnswers,
        isOfficial,
        attemptNumber,
        createdAt: now,
      });

      if (isOfficial) {
        tx.update(studentRef, {
          attemptCount: attemptNumber,
          officialScore: score,
          officialAt: now,
          updatedAt: now,
        });
      } else {
        tx.update(studentRef, {
          attemptCount: attemptNumber,
          updatedAt: now,
        });
      }

      return {
        studentName: typeof sData.name === 'string' ? sData.name : 'Siswa',
        score,
        officialScore,
        isOfficial,
        attemptNumber,
      };
    });

    if (!result) {
      return res.status(404).json({ error: 'Nama siswa tidak ditemukan. Coba pilih ulang.' });
    }

    return res.status(200).json({
      ...result,
      review,
    });
  } catch (err) {
    console.error('submit quiz error:', err);
    return res.status(500).json({ error: 'Gagal mengirim jawaban. Periksa koneksi lalu coba lagi.' });
  }
}
