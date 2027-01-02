import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { INITIAL_QUESTIONS, INITIAL_STUDENTS } from '../quiz/seedData';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export const QUIZ_STUDENTS_COL = 'quiz_students';
export const QUIZ_QUESTIONS_COL = 'quiz_questions';
export const QUIZ_ATTEMPTS_COL = 'quiz_attempts';
export const QUIZ_META_COL = 'quiz_meta';
export const QUIZ_META_DOC = 'config';

// Constraints synchronized with firebase-blueprint.json & firestore.rules
export const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
export const MAX_STUDENTS = 200;
export const MAX_QUESTIONS = 20;
export const MAX_ID_LEN = 64;
export const MAX_NAME_LEN = 80;
export const MAX_QUESTION_TEXT_LEN = 280;
export const MAX_OPTION_LEN = 140;
export const MAX_ANSWER_KEY_LEN = 600;
export const MAX_ESSAY_TEXT_LEN = 1000;

export type QuizQuestionType = 'mcq' | 'true_false' | 'essay';

export interface FsQuizStudent {
  id: string;
  name: string;
  nameLower: string;
}

export interface FsQuizQuestion {
  id: string;
  order: number;
  type: QuizQuestionType;
  text: string;
  options: [string, string, string, string] | [string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}

export interface FsQuizAttempt {
  id: string;
  studentId: string;
  studentName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  mcqTotal: number;
  essayCount: number;
  needsReview: boolean;
  answers: number[];
  essayTexts: string[];
  createdAtMs: number;
  createdAtLabel: string;
}

function makeSafeId(prefix: string, extra = ''): string {
  const rand = Math.random().toString(36).slice(2, 7);
  const raw = `${prefix}_${Date.now().toString(36)}_${extra}${rand}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_ID_LEN);
}

export function formatJakartaShort(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
  }
}

function parseTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapQuestionDoc(id: string, data: Record<string, unknown>, fallbackOrder: number): FsQuizQuestion {
  const rawType: QuizQuestionType =
    data.type === 'essay' ? 'essay' : data.type === 'true_false' ? 'true_false' : 'mcq';
  const text = String(data.text ?? '').slice(0, MAX_QUESTION_TEXT_LEN);
  const order = typeof data.order === 'number' && Number.isInteger(data.order) ? data.order : fallbackOrder;
  const answerKey = String(data.answerKey ?? '').slice(0, MAX_ANSWER_KEY_LEN);

  if (rawType === 'essay') {
    return {
      id,
      order,
      type: 'essay',
      text,
      options: [],
      correctIndex: 0,
      answerKey,
    };
  }

  if (rawType === 'true_false') {
    const rawKey = Number(data.correctIndex);
    const correctIndex: 0 | 1 = rawKey === 1 ? 1 : 0;
    const rawOpts = Array.isArray(data.options) ? data.options : ['Benar', 'Salah'];
    return {
      id,
      order,
      type: 'true_false',
      text,
      options: [
        String(rawOpts[0] ?? 'Benar').slice(0, MAX_OPTION_LEN) || 'Benar',
        String(rawOpts[1] ?? 'Salah').slice(0, MAX_OPTION_LEN) || 'Salah',
      ],
      correctIndex,
      answerKey,
    };
  }

  const rawOpts = Array.isArray(data.options) ? data.options : ['', '', '', ''];
  const options: [string, string, string, string] = [
    String(rawOpts[0] ?? '').slice(0, MAX_OPTION_LEN),
    String(rawOpts[1] ?? '').slice(0, MAX_OPTION_LEN),
    String(rawOpts[2] ?? '').slice(0, MAX_OPTION_LEN),
    String(rawOpts[3] ?? '').slice(0, MAX_OPTION_LEN),
  ];
  const rawKey = Number(data.correctIndex);
  const correctIndex = (Number.isInteger(rawKey) && rawKey >= 0 && rawKey <= 3 ? rawKey : 0) as 0 | 1 | 2 | 3;
  return {
    id,
    order,
    type: 'mcq',
    text,
    options,
    correctIndex,
    answerKey,
  };
}

export async function fetchPublicStudents(): Promise<FsQuizStudent[]> {
  try {
    const q = query(
      collection(db, QUIZ_STUDENTS_COL),
      orderBy('nameLower'),
      limit(MAX_STUDENTS),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const name = String(data.name ?? '').trim().slice(0, MAX_NAME_LEN);
      return {
        id: d.id,
        name,
        nameLower: String(data.nameLower ?? name.toLowerCase()).trim().slice(0, MAX_NAME_LEN),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, QUIZ_STUDENTS_COL);
  }
}

export async function fetchPublicQuestions(): Promise<FsQuizQuestion[]> {
  try {
    const q = query(
      collection(db, QUIZ_QUESTIONS_COL),
      orderBy('order'),
      limit(MAX_QUESTIONS),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d, idx) => mapQuestionDoc(d.id, d.data(), idx));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, QUIZ_QUESTIONS_COL);
  }
}

export async function submitAttemptToFirestore(input: {
  studentId: string;
  studentName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  mcqTotal: number;
  essayCount: number;
  needsReview: boolean;
  answers: number[];
  essayTexts: string[];
}): Promise<string> {
  if (!VALID_ID_RE.test(input.studentId) || input.studentId.length > MAX_ID_LEN) {
    throw new Error('ID siswa tidak valid.');
  }
  const totalQuestions = Math.max(1, Math.min(MAX_QUESTIONS, Math.round(input.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(input.correctCount)));
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const mcqTotal = Math.max(0, Math.min(totalQuestions, Math.round(input.mcqTotal)));
  const essayCount = Math.max(0, Math.min(totalQuestions, Math.round(input.essayCount)));
  const studentName = input.studentName.trim().slice(0, MAX_NAME_LEN);
  const answers = input.answers
    .slice(0, totalQuestions)
    .map((a) => (Number.isInteger(a) && a >= -1 && a <= 3 ? a : -1));
  const essayTexts = input.essayTexts
    .slice(0, totalQuestions)
    .map((t) => String(t ?? '').trim().slice(0, MAX_ESSAY_TEXT_LEN));

  if (!studentName || answers.length !== totalQuestions || essayTexts.length !== totalQuestions) {
    throw new Error('Jawaban belum lengkap.');
  }

  const attemptId = makeSafeId('a');
  const path = `${QUIZ_ATTEMPTS_COL}/${attemptId}`;
  try {
    await setDoc(doc(db, QUIZ_ATTEMPTS_COL, attemptId), {
      studentId: input.studentId,
      studentName,
      score,
      correctCount,
      totalQuestions,
      mcqTotal,
      essayCount,
      needsReview: Boolean(input.needsReview),
      answers,
      essayTexts,
      createdAt: serverTimestamp(),
    });
    return attemptId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeQuizStudents(
  onData: (students: FsQuizStudent[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, QUIZ_STUDENTS_COL),
    orderBy('nameLower'),
    limit(MAX_STUDENTS),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          const name = String(data.name ?? '').trim().slice(0, MAX_NAME_LEN);
          return {
            id: d.id,
            name,
            nameLower: String(data.nameLower ?? name.toLowerCase()).trim().slice(0, MAX_NAME_LEN),
          };
        }),
      );
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, QUIZ_STUDENTS_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export function subscribeQuizQuestions(
  onData: (questions: FsQuizQuestion[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, QUIZ_QUESTIONS_COL),
    orderBy('order'),
    limit(MAX_QUESTIONS),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d, idx) => mapQuestionDoc(d.id, d.data(), idx)));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, QUIZ_QUESTIONS_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export function subscribeQuizAttempts(
  onData: (attempts: FsQuizAttempt[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, QUIZ_ATTEMPTS_COL),
    orderBy('createdAt', 'desc'),
    limit(500),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          const createdAtMs = parseTimestampMs(data.createdAt);
          const totalQuestions = typeof data.totalQuestions === 'number' ? Math.round(data.totalQuestions) : 0;
          const essayTexts = Array.isArray(data.essayTexts)
            ? data.essayTexts.map((t) => String(t ?? ''))
            : [];
          const essayCount = typeof data.essayCount === 'number' ? Math.round(data.essayCount) : 0;
          const mcqTotal =
            typeof data.mcqTotal === 'number'
              ? Math.round(data.mcqTotal)
              : Math.max(0, totalQuestions - essayCount);
          return {
            id: d.id,
            studentId: String(data.studentId ?? ''),
            studentName: String(data.studentName ?? ''),
            score: typeof data.score === 'number' ? Math.round(data.score) : 0,
            correctCount: typeof data.correctCount === 'number' ? Math.round(data.correctCount) : 0,
            totalQuestions,
            mcqTotal,
            essayCount,
            needsReview: Boolean(data.needsReview || essayCount > 0),
            answers: Array.isArray(data.answers) ? data.answers.map((n) => Number(n) || 0) : [],
            essayTexts,
            createdAtMs,
            createdAtLabel: formatJakartaShort(createdAtMs),
          };
        }),
      );
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, QUIZ_ATTEMPTS_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

export async function addStudentToFirestore(name: string): Promise<string> {
  const trimmed = name.trim().slice(0, MAX_NAME_LEN);
  if (!trimmed) throw new Error('Ketik nama anak dulu ya.');
  const id = makeSafeId('s');
  const path = `${QUIZ_STUDENTS_COL}/${id}`;
  try {
    await setDoc(doc(db, QUIZ_STUDENTS_COL, id), {
      name: trimmed,
      nameLower: trimmed.toLowerCase(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function renameStudentInFirestore(studentId: string, name: string): Promise<void> {
  const trimmed = name.trim().slice(0, MAX_NAME_LEN);
  if (!trimmed) throw new Error('Nama tidak boleh kosong.');
  const path = `${QUIZ_STUDENTS_COL}/${studentId}`;
  try {
    await updateDoc(doc(db, QUIZ_STUDENTS_COL, studentId), {
      name: trimmed,
      nameLower: trimmed.toLowerCase(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStudentFromFirestore(studentId: string): Promise<void> {
  const path = `${QUIZ_STUDENTS_COL}/${studentId}`;
  try {
    await deleteDoc(doc(db, QUIZ_STUDENTS_COL, studentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function replaceStudentsWithOfficialRoster(existingIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    existingIds.forEach((id) => {
      batch.delete(doc(db, QUIZ_STUDENTS_COL, id));
    });
    INITIAL_STUDENTS.forEach((name, idx) => {
      const id = `s${String(idx + 1).padStart(2, '0')}`;
      const cleanName = name.trim().slice(0, MAX_NAME_LEN);
      batch.set(doc(db, QUIZ_STUDENTS_COL, id), {
        name: cleanName,
        nameLower: cleanName.toLowerCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, QUIZ_STUDENTS_COL);
  }
}

function buildQuestionPayload(input: {
  order: number;
  type: QuizQuestionType;
  text: string;
  options: [string, string, string, string] | [string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}) {
  const text = input.text.trim().slice(0, MAX_QUESTION_TEXT_LEN);
  const order = Math.max(0, Math.min(MAX_QUESTIONS - 1, Math.round(input.order)));
  if (!text) throw new Error('Pertanyaan wajib diisi.');

  if (input.type === 'essay') {
    return {
      order,
      type: 'essay' as const,
      text,
      options: [] as string[],
      correctIndex: 0,
      answerKey: input.answerKey.trim().slice(0, MAX_ANSWER_KEY_LEN),
    };
  }

  if (input.type === 'true_false') {
    const correctIndex: 0 | 1 = input.correctIndex === 1 ? 1 : 0;
    return {
      order,
      type: 'true_false' as const,
      text,
      options: ['Benar', 'Salah'],
      correctIndex,
      answerKey: '',
    };
  }

  const options = input.options.map((o) => o.trim().slice(0, MAX_OPTION_LEN));
  if (options.length !== 4 || options.some((o) => !o)) {
    throw new Error('Mohon isi keempat pilihan jawaban A sampai D.');
  }
  return {
    order,
    type: 'mcq' as const,
    text,
    options,
    correctIndex: input.correctIndex,
    answerKey: '',
  };
}

export async function createQuestionInFirestore(input: {
  order: number;
  type: QuizQuestionType;
  text: string;
  options: [string, string, string, string] | [string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}): Promise<string> {
  const payload = buildQuestionPayload(input);
  const id = makeSafeId('q');
  const path = `${QUIZ_QUESTIONS_COL}/${id}`;
  try {
    await setDoc(doc(db, QUIZ_QUESTIONS_COL, id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addQuestionsBatchToFirestore(
  items: {
    type: QuizQuestionType;
    text: string;
    options: [string, string, string, string] | [string, string] | [];
    correctIndex: 0 | 1 | 2 | 3;
    answerKey: string;
  }[],
  startOrder: number,
): Promise<number> {
  const available = Math.max(0, MAX_QUESTIONS - startOrder);
  const slice = items.slice(0, available);
  if (!slice.length) {
    throw new Error(`Jumlah soal sudah mencapai batas maksimal ${MAX_QUESTIONS} soal.`);
  }
  try {
    const batch = writeBatch(db);
    slice.forEach((item, idx) => {
      const payload = buildQuestionPayload({
        ...item,
        order: startOrder + idx,
      });
      const id = makeSafeId('q', `${idx}`);
      batch.set(doc(db, QUIZ_QUESTIONS_COL, id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return slice.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, QUIZ_QUESTIONS_COL);
  }
}

export async function updateQuestionInFirestore(
  questionId: string,
  input: {
    order: number;
    type: QuizQuestionType;
    text: string;
    options: [string, string, string, string] | [string, string] | [];
    correctIndex: 0 | 1 | 2 | 3;
    answerKey: string;
  },
): Promise<void> {
  const payload = buildQuestionPayload(input);
  const path = `${QUIZ_QUESTIONS_COL}/${questionId}`;
  try {
    await updateDoc(doc(db, QUIZ_QUESTIONS_COL, questionId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteQuestionAndReorderInFirestore(
  questionId: string,
  remaining: FsQuizQuestion[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, QUIZ_QUESTIONS_COL, questionId));
    remaining.forEach((item, idx) => {
      if (item.order !== idx) {
        batch.update(doc(db, QUIZ_QUESTIONS_COL, item.id), {
          order: idx,
          updatedAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${QUIZ_QUESTIONS_COL}/${questionId}`);
  }
}

export async function resetStudentAttemptsInFirestore(attemptIds: string[]): Promise<void> {
  if (!attemptIds.length) return;
  try {
    const batch = writeBatch(db);
    attemptIds.forEach((id) => {
      batch.delete(doc(db, QUIZ_ATTEMPTS_COL, id));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, QUIZ_ATTEMPTS_COL);
  }
}

export async function hasInitialQuizSeed(): Promise<boolean> {
  const path = `${QUIZ_META_COL}/${QUIZ_META_DOC}`;
  try {
    const snap = await getDoc(doc(db, QUIZ_META_COL, QUIZ_META_DOC));
    return snap.exists() && Boolean(snap.data().seeded);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function seedInitialQuizData(): Promise<void> {
  const metaPath = `${QUIZ_META_COL}/${QUIZ_META_DOC}`;
  try {
    const existingMeta = await getDoc(doc(db, QUIZ_META_COL, QUIZ_META_DOC));
    if (existingMeta.exists() && existingMeta.data().seeded) {
      return;
    }
    const batch = writeBatch(db);
    INITIAL_QUESTIONS.forEach((q, idx) => {
      batch.set(doc(db, QUIZ_QUESTIONS_COL, q.id), {
        order: idx,
        type: 'mcq',
        text: q.text.slice(0, MAX_QUESTION_TEXT_LEN),
        options: q.options.map((o) => o.slice(0, MAX_OPTION_LEN)),
        correctIndex: q.correctIndex,
        answerKey: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    INITIAL_STUDENTS.forEach((name, idx) => {
      const id = `s${String(idx + 1).padStart(2, '0')}`;
      const cleanName = name.trim().slice(0, MAX_NAME_LEN);
      batch.set(doc(db, QUIZ_STUDENTS_COL, id), {
        name: cleanName,
        nameLower: cleanName.toLowerCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.set(doc(db, QUIZ_META_COL, QUIZ_META_DOC), {
      seeded: true,
      seededAt: serverTimestamp(),
      seededBy: 'eka-ari',
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, metaPath);
  }
}
