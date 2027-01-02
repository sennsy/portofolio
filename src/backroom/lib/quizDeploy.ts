import { INITIAL_QUESTIONS, INITIAL_STUDENTS } from '../../quiz/seedData';
import { verifyOperatorLogin } from './auth';

export interface QuizStudentRecord {
  id: string;
  name: string;
  attemptCount: number;
  officialScore?: number;
  officialAt?: string;
}

export interface QuizQuestionRecord {
  id: string;
  order: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface QuizAttemptRecord {
  id: string;
  studentId: string;
  score: number;
  answers: number[];
  isOfficial: boolean;
  attemptNumber: number;
  createdAt: string;
}

export interface QuizLocalState {
  version: number;
  updatedAt: string;
  students: QuizStudentRecord[];
  questions: QuizQuestionRecord[];
  attempts: Record<string, QuizAttemptRecord[]>;
}

export interface LoadedQuizData extends QuizLocalState {
  mode: 'online' | 'local';
  source: 'github' | 'bundled' | 'local';
  githubReady: boolean;
  githubIssue: string | null;
  passcodesConfigured: boolean;
}

const LOCAL_KEY = 'immszky-kuis-local-v1';

// Session token is held strictly in JS memory (never written to localStorage/sessionStorage)
let sessionToken: string | null = null;
let sessionRole: 'admin' | 'teacher' | null = null;

export function getQuizSessionToken(): string | null {
  return sessionToken;
}

export function getQuizSessionRole(): 'admin' | 'teacher' | null {
  return sessionRole;
}

export function clearQuizSessionToken() {
  sessionToken = null;
  sessionRole = null;
}

export function createDefaultQuizState(): QuizLocalState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    students: INITIAL_STUDENTS.map((name, idx) => ({
      id: `s${String(idx + 1).padStart(2, '0')}`,
      name,
      attemptCount: 0,
    })),
    questions: INITIAL_QUESTIONS.map((q) => ({
      id: q.id,
      order: q.order,
      text: q.text,
      options: [...q.options] as [string, string, string, string],
      correctIndex: q.correctIndex,
    })),
    attempts: {},
  };
}

export function loadLocalQuizState(): QuizLocalState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return createDefaultQuizState();
    const parsed = JSON.parse(raw) as Partial<QuizLocalState>;
    if (!Array.isArray(parsed.students) || !Array.isArray(parsed.questions)) {
      return createDefaultQuizState();
    }
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      students: parsed.students,
      questions: parsed.questions,
      attempts: parsed.attempts ?? {},
    };
  } catch {
    return createDefaultQuizState();
  }
}

export function saveLocalQuizState(state: QuizLocalState) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({
      ...state,
      version: 1,
      updatedAt: new Date().toISOString(),
    }));
  } catch {
    // ignore storage errors
  }
}

async function fetchJsonSafe<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; unavailable: boolean; status: number; error: string }> {
  try {
    const res = await fetch(url, init);
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { ok: false, unavailable: true, status: res.status, error: 'Server API belum aktif di preview ini.' };
    }
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) {
        return { ok: false, unavailable: true, status: res.status, error: 'Server API tidak ditemukan.' };
      }
      return {
        ok: false,
        unavailable: false,
        status: res.status,
        error: data.error || 'Permintaan gagal diproses.',
      };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, unavailable: true, status: 0, error: 'Tidak dapat menghubungi server.' };
  }
}

export async function loginWithQuizServer(
  operatorId: string,
  passcode: string,
): Promise<'admin' | 'teacher' | null> {
  const res = await fetchJsonSafe<{
    token: string;
    role: 'admin' | 'teacher';
    operator: string;
  }>('/api/quiz/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operatorId, passcode }),
  });

  if (res.ok) {
    sessionToken = res.data.token;
    sessionRole = res.data.role;
    return res.data.role;
  }

  // Only fall back to local salted digest when running without backend /api/* (Vite preview)
  if (res.unavailable) {
    const localRole = await verifyOperatorLogin(operatorId, passcode);
    if (localRole) {
      sessionToken = null;
      sessionRole = localRole;
      return localRole;
    }
  }

  return null;
}

export async function fetchQuizAdminData(): Promise<LoadedQuizData> {
  if (sessionToken) {
    const res = await fetchJsonSafe<{
      source: 'github' | 'bundled';
      githubReady: boolean;
      githubIssue?: string | null;
      passcodesConfigured: boolean;
      updatedAt: string;
      students: QuizStudentRecord[];
      questions: QuizQuestionRecord[];
      attempts: Record<string, QuizAttemptRecord[]>;
    }>('/api/quiz/admin/data', {
      headers: { Authorization: `Bearer ${sessionToken}` },
    });

    if (res.ok) {
      return {
        mode: 'online',
        source: res.data.source,
        githubReady: res.data.githubReady,
        githubIssue: res.data.githubIssue ?? null,
        passcodesConfigured: res.data.passcodesConfigured,
        version: 1,
        updatedAt: res.data.updatedAt,
        students: res.data.students,
        questions: res.data.questions,
        attempts: res.data.attempts,
      };
    }

    if (!res.unavailable && res.status === 401) {
      clearQuizSessionToken();
      throw new Error(res.error);
    }
  }

  const local = loadLocalQuizState();
  saveLocalQuizState(local);
  return {
    ...local,
    mode: 'local',
    source: 'local',
    githubReady: false,
    githubIssue: null,
    passcodesConfigured: false,
  };
}

export async function deployQuizChanges(payload: {
  students: QuizStudentRecord[];
  questions: QuizQuestionRecord[];
}): Promise<{ ok: true; mode: 'online' | 'local'; message: string; updatedAt: string; commitUrl?: string } | { ok: false; error: string }> {
  // Always persist local copy immediately as backup
  const existingLocal = loadLocalQuizState();
  saveLocalQuizState({
    ...existingLocal,
    students: payload.students,
    questions: payload.questions,
  });

  if (!sessionToken) {
    return {
      ok: true,
      mode: 'local',
      updatedAt: new Date().toISOString(),
      message: 'Tersimpan di perangkat ini. Setelah terpasang di Vercel + GITHUB_TOKEN, tombol ini langsung men-deploy ke /quiz/.',
    };
  }

  const res = await fetchJsonSafe<{
    ok: boolean;
    updatedAt: string;
    commitUrl?: string;
    message?: string;
  }>('/api/quiz/admin/save', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({
      students: payload.students.map((s) => ({ id: s.id, name: s.name })),
      questions: payload.questions.map((q, idx) => ({
        id: q.id,
        order: idx,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
      })),
    }),
  });

  if (res.ok) {
    return {
      ok: true,
      mode: 'online',
      updatedAt: res.data.updatedAt,
      commitUrl: res.data.commitUrl,
      message: res.data.message || 'Perubahan tersimpan dan langsung live di /quiz/.',
    };
  }

  if (res.unavailable) {
    return {
      ok: true,
      mode: 'local',
      updatedAt: new Date().toISOString(),
      message: 'Tersimpan di perangkat ini (server belum aktif).',
    };
  }

  return { ok: false, error: res.error };
}

export async function resetStudentScore(
  studentId: string,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (!sessionToken) {
    const local = loadLocalQuizState();
    const nextStudents = local.students.map((s) =>
      s.id === studentId ? { id: s.id, name: s.name, attemptCount: 0 } : s,
    );
    const nextAttempts = { ...local.attempts };
    delete nextAttempts[studentId];
    saveLocalQuizState({ ...local, students: nextStudents, attempts: nextAttempts });
    return { ok: true, message: 'Nilai siswa direset di perangkat ini.' };
  }

  const res = await fetchJsonSafe<{ ok: boolean; message?: string }>('/api/quiz/admin/save', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify({ action: 'reset-score', studentId }),
  });

  if (res.ok) {
    return { ok: true, message: res.data.message || 'Nilai siswa berhasil direset.' };
  }
  return { ok: false, error: res.error };
}

export function downloadQuizStateJson(state: QuizLocalState) {
  const json = `${JSON.stringify(
    {
      version: 1,
      updatedAt: new Date().toISOString(),
      students: state.students,
      questions: state.questions,
      attempts: state.attempts,
    },
    null,
    2,
  )}\n`;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quiz-state.json';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseUploadedQuizJson(
  rawText: string,
): { ok: true; state: QuizLocalState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<QuizLocalState>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Format file JSON tidak sesuai.' };
    }
    if (!Array.isArray(parsed.students) || parsed.students.length === 0) {
      return { ok: false, error: 'Daftar siswa di dalam file kosong atau tidak valid.' };
    }
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0 || parsed.questions.length > 20) {
      return { ok: false, error: 'Daftar soal di dalam file harus berisi 1–20 soal.' };
    }
    const students: QuizStudentRecord[] = parsed.students
      .filter((s): s is QuizStudentRecord => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string' && s.name.trim()))
      .slice(0, 200)
      .map((s) => ({
        id: s.id.trim().slice(0, 64),
        name: s.name.trim().slice(0, 80),
        attemptCount: typeof s.attemptCount === 'number' && s.attemptCount >= 0 ? Math.floor(s.attemptCount) : 0,
        ...(typeof s.officialScore === 'number' ? { officialScore: Math.round(Math.max(0, Math.min(100, s.officialScore))) } : {}),
        ...(typeof s.officialAt === 'string' && s.officialAt ? { officialAt: s.officialAt.slice(0, 40) } : {}),
      }));

    const questions: QuizQuestionRecord[] = [];
    for (let i = 0; i < parsed.questions.length; i += 1) {
      const q = parsed.questions[i];
      if (!q || typeof q.text !== 'string' || !q.text.trim() || !Array.isArray(q.options) || q.options.length !== 4) {
        return { ok: false, error: `Soal nomor ${i + 1} di dalam file tidak lengkap.` };
      }
      const key = typeof q.correctIndex === 'number' && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3
        ? (q.correctIndex as 0 | 1 | 2 | 3)
        : 0;
      questions.push({
        id: typeof q.id === 'string' && q.id.trim() ? q.id.trim().slice(0, 64) : `q${String(i + 1).padStart(2, '0')}`,
        order: i,
        text: q.text.trim().slice(0, 280),
        options: q.options.map((o) => String(o ?? '').trim().slice(0, 140)) as [string, string, string, string],
        correctIndex: key,
      });
    }

    return {
      ok: true,
      state: {
        version: 1,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        students,
        questions,
        attempts: parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      },
    };
  } catch {
    return { ok: false, error: 'File JSON tidak bisa dibaca.' };
  }
}
