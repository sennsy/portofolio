import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  getFirestore,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import defaultConfig from '../../../firebase-applet-config.json';
import { INITIAL_QUESTIONS, INITIAL_STUDENTS } from '../../quiz/seedData';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultConfig.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultConfig.appId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultConfig.messagingSenderId,
};

const databaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID || defaultConfig.firestoreDatabaseId;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db =
  databaseId && databaseId !== '(default)' ? getFirestore(app, databaseId) : getFirestore(app);

let connectionTested = false;
export async function testConnection() {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type QuizUserRole = 'admin' | 'teacher' | null;

export interface QuizMetaRecord {
  seeded: boolean;
  questionCount: number;
  seededAt?: string;
}

export interface QuizStudentRecord {
  id: string;
  name: string;
  attemptCount: number;
  officialScore?: number;
  officialAt?: string;
}

export interface QuizAttemptRecord {
  id: string;
  studentId: string;
  score: number;
  isOfficial: boolean;
  attemptNumber: number;
  createdAt?: string;
}

export interface QuizQuestionRecord {
  id: string;
  order: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

function fmtDate(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return undefined;
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function signInTeacherWithEmail(email: string, password: string) {
  await testConnection();
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signInAdminWithGoogle() {
  await testConnection();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export async function signOutQuizAuth() {
  return signOut(auth);
}

export async function getUserQuizRole(uid: string, email?: string | null, emailVerified?: boolean): Promise<QuizUserRole> {
  if (emailVerified && email?.toLowerCase() === 'immszkyy@gmail.com') {
    return 'admin';
  }
  const path = `quiz_roles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'quiz_roles', uid));
    if (!snap.exists()) return null;
    const role = snap.data().role;
    return role === 'admin' || role === 'teacher' ? role : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchQuizMeta(): Promise<QuizMetaRecord> {
  const path = 'quiz_meta/config';
  try {
    const snap = await getDoc(doc(db, 'quiz_meta', 'config'));
    if (!snap.exists()) {
      return { seeded: false, questionCount: 0 };
    }
    const data = snap.data();
    return {
      seeded: Boolean(data.seeded),
      questionCount: typeof data.questionCount === 'number' ? data.questionCount : 0,
      seededAt: fmtDate(data.seededAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listQuizStudents(): Promise<QuizStudentRecord[]> {
  const path = 'quiz_students';
  try {
    const q = query(collection(db, path), orderBy('nameLower', 'asc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        attemptCount: typeof data.attemptCount === 'number' ? data.attemptCount : 0,
        officialScore: typeof data.officialScore === 'number' ? data.officialScore : undefined,
        officialAt: fmtDate(data.officialAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStudentAttempts(studentId: string): Promise<QuizAttemptRecord[]> {
  const path = `quiz_students/${studentId}/attempts`;
  try {
    const q = query(collection(db, path), orderBy('attemptNumber', 'asc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        studentId: String(data.studentId || studentId),
        score: typeof data.score === 'number' ? data.score : 0,
        isOfficial: Boolean(data.isOfficial),
        attemptNumber: typeof data.attemptNumber === 'number' ? data.attemptNumber : 1,
        createdAt: fmtDate(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listQuizQuestionsWithKeys(): Promise<QuizQuestionRecord[]> {
  const qPath = 'quiz_questions';
  const kPath = 'quiz_answer_keys';
  try {
    const [qSnap, kSnap] = await Promise.all([
      getDocs(query(collection(db, qPath), orderBy('order', 'asc'), limit(10))),
      getDocs(query(collection(db, kPath), limit(10))),
    ]);
    const keyMap = new Map<string, 0 | 1 | 2 | 3>();
    kSnap.docs.forEach((d) => {
      const idx = d.data().correctIndex;
      if (idx === 0 || idx === 1 || idx === 2 || idx === 3) {
        keyMap.set(d.id, idx);
      }
    });
    return qSnap.docs.map((d) => {
      const data = d.data();
      const rawOpts = Array.isArray(data.options) ? data.options : ['', '', '', ''];
      return {
        id: d.id,
        order: typeof data.order === 'number' ? data.order : 0,
        text: String(data.text || ''),
        options: [
          String(rawOpts[0] || ''),
          String(rawOpts[1] || ''),
          String(rawOpts[2] || ''),
          String(rawOpts[3] || ''),
        ],
        correctIndex: keyMap.get(d.id) ?? 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, qPath);
  }
}

export async function listQuizRoles() {
  const path = 'quiz_roles';
  try {
    const snap = await getDocs(query(collection(db, path), limit(20)));
    return snap.docs.map((d) => ({
      uid: d.id,
      role: String(d.data().role || ''),
      displayName: String(d.data().displayName || ''),
      email: typeof d.data().email === 'string' ? d.data().email : '',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function registerTeacherRole(uid: string, displayName = 'Eka Ari', email?: string) {
  const cleanUid = uid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error('User UID tidak valid. Salin persis dari Authentication → Users.');
  }
  const path = `quiz_roles/${cleanUid}`;
  try {
    const payload: Record<string, unknown> = {
      role: 'teacher',
      displayName: displayName.trim().slice(0, 80) || 'Eka Ari',
      createdAt: serverTimestamp(),
    };
    if (email?.trim()) {
      payload.email = email.trim().slice(0, 120);
    }
    await setDoc(doc(db, 'quiz_roles', cleanUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addQuizStudent(name: string): Promise<string> {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) throw new Error('Nama siswa tidak boleh kosong.');
  const id = makeSafeId('s');
  const path = `quiz_students/${id}`;
  try {
    await setDoc(doc(db, 'quiz_students', id), {
      name: trimmed,
      nameLower: trimmed.toLowerCase(),
      attemptCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameQuizStudent(studentId: string, newName: string) {
  const trimmed = newName.trim().slice(0, 80);
  if (!trimmed) throw new Error('Nama siswa tidak boleh kosong.');
  const path = `quiz_students/${studentId}`;
  try {
    await updateDoc(doc(db, 'quiz_students', studentId), {
      name: trimmed,
      nameLower: trimmed.toLowerCase(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuizStudent(studentId: string) {
  const path = `quiz_students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'quiz_students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetQuizStudentScore(studentId: string) {
  const path = `quiz_students/${studentId}`;
  try {
    const attemptsSnap = await getDocs(
      query(collection(db, 'quiz_students', studentId, 'attempts'), limit(50)),
    );
    const batch = writeBatch(db);
    attemptsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.update(doc(db, 'quiz_students', studentId), {
      attemptCount: 0,
      officialScore: 0,
      officialAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveQuizQuestionWithKey(payload: {
  id?: string;
  order: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  nextTotalCount: number;
}) {
  const id = payload.id || makeSafeId('q');
  const text = payload.text.trim().slice(0, 300);
  const options: [string, string, string, string] = [
    payload.options[0].trim().slice(0, 160),
    payload.options[1].trim().slice(0, 160),
    payload.options[2].trim().slice(0, 160),
    payload.options[3].trim().slice(0, 160),
  ];
  if (!text || options.some((o) => !o)) {
    throw new Error('Isi pertanyaan dan keempat pilihan jawaban.');
  }

  const path = `quiz_questions/${id}`;
  try {
    const batch = writeBatch(db);
    // Atomic dual write satisfies existsAfter() invariants in firestore.rules
    batch.set(doc(db, 'quiz_questions', id), {
      order: Math.max(0, Math.min(9, payload.order)),
      text,
      options,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'quiz_answer_keys', id), {
      correctIndex: payload.correctIndex,
      updatedAt: serverTimestamp(),
    });
    const metaRef = doc(db, 'quiz_meta', 'config');
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists()) {
      batch.update(metaRef, {
        questionCount: Math.max(0, Math.min(10, payload.nextTotalCount)),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuizQuestionWithKey(questionId: string, remaining: QuizQuestionRecord[]) {
  const path = `quiz_questions/${questionId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'quiz_questions', questionId));
    batch.delete(doc(db, 'quiz_answer_keys', questionId));
    remaining.forEach((item, idx) => {
      batch.update(doc(db, 'quiz_questions', item.id), {
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
    const metaRef = doc(db, 'quiz_meta', 'config');
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists()) {
      batch.update(metaRef, {
        questionCount: Math.max(0, Math.min(10, remaining.length)),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialQuizDataOnce() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');

  const metaRef = doc(db, 'quiz_meta', 'config');
  const metaSnap = await getDoc(metaRef);
  if (metaSnap.exists() && metaSnap.data().seeded === true) {
    throw new Error('Data awal sudah pernah diisi sebelumnya.');
  }

  try {
    const batch = writeBatch(db);
    INITIAL_STUDENTS.forEach((name, idx) => {
      const id = `s${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'quiz_students', id), {
        name,
        nameLower: name.toLowerCase(),
        attemptCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    INITIAL_QUESTIONS.forEach((item) => {
      batch.set(doc(db, 'quiz_questions', item.id), {
        order: item.order,
        text: item.text,
        options: item.options,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'quiz_answer_keys', item.id), {
        correctIndex: item.correctIndex,
        updatedAt: serverTimestamp(),
      });
    });
    batch.set(metaRef, {
      seeded: true,
      seededAt: serverTimestamp(),
      seededBy: uid,
      questionCount: INITIAL_QUESTIONS.length,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'quiz_meta/config');
  }
}
