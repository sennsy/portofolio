import { readFile } from 'node:fs/promises';
import path from 'node:path';

export interface VercelRequest {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
}

export interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => VercelResponse | void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export interface StoredStudent {
  id: string;
  name: string;
  attemptCount: number;
  officialScore?: number;
  officialAt?: string;
}

export interface StoredQuestion {
  id: string;
  order: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface StoredAttempt {
  id: string;
  studentId: string;
  score: number;
  answers: number[];
  isOfficial: boolean;
  attemptNumber: number;
  createdAt: string;
}

export interface QuizStateFile {
  version: number;
  updatedAt: string;
  students: StoredStudent[];
  questions: StoredQuestion[];
  attempts: Record<string, StoredAttempt[]>;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_REPO_RE = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;
const VALID_BRANCH_RE = /^[a-zA-Z0-9._/-]{1,80}$/;
const DATA_REL_PATH = 'data/quiz-state.json';

export function isValidDocId(value: unknown): value is string {
  return typeof value === 'string' && VALID_ID_RE.test(value);
}

export function setNoStore(res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
}

export function parseJsonBody(req: VercelRequest): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  return {};
}

export interface GitHubConfig {
  token: string;
  repo: string;
  branch: string;
}

function normalizeRepoSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  return cleaned;
}

export function getGitHubConfigStatus(): {
  config: GitHubConfig | null;
  issue: string | null;
} {
  const token = process.env.GITHUB_TOKEN?.trim() || '';
  if (!token) {
    return {
      config: null,
      issue:
        'GITHUB_TOKEN belum terbaca di server Vercel. Pastikan Environment = Production dicentang lalu klik Redeploy.',
    };
  }

  const explicitRepo = process.env.GITHUB_REPO ? normalizeRepoSlug(process.env.GITHUB_REPO) : '';
  const owner = process.env.VERCEL_GIT_REPO_OWNER?.trim() || '';
  const slug = process.env.VERCEL_GIT_REPO_SLUG?.trim() || '';
  const repo = explicitRepo || (owner && slug ? `${owner}/${slug}` : '');
  const branch =
    process.env.GITHUB_BRANCH?.trim() ||
    process.env.VERCEL_GIT_COMMIT_REF?.trim() ||
    'main';

  if (!repo) {
    return {
      config: null,
      issue:
        'GITHUB_TOKEN sudah terbaca, tetapi nama repo belum terdeteksi. Tambahkan GITHUB_REPO (contoh: username/nama-repo) di Vercel Environment Variables lalu Redeploy.',
    };
  }

  if (!VALID_REPO_RE.test(repo)) {
    return {
      config: null,
      issue:
        'Format GITHUB_REPO belum sesuai. Gunakan format username/nama-repo lalu Redeploy.',
    };
  }

  if (!VALID_BRANCH_RE.test(branch)) {
    return {
      config: null,
      issue: 'Format GITHUB_BRANCH tidak valid (contoh: main).',
    };
  }

  return { config: { token, repo, branch }, issue: null };
}

export function getGitHubConfig(): GitHubConfig | null {
  return getGitHubConfigStatus().config;
}

function normalizeState(raw: unknown): QuizStateFile {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawStudents = Array.isArray(obj.students) ? obj.students : [];
  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
  const rawAttempts =
    obj.attempts && typeof obj.attempts === 'object' && !Array.isArray(obj.attempts)
      ? (obj.attempts as Record<string, unknown>)
      : {};

  const students: StoredStudent[] = [];
  const seenIds = new Set<string>();
  for (const item of rawStudents) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    const id = typeof s.id === 'string' && VALID_ID_RE.test(s.id) ? s.id : '';
    const name = typeof s.name === 'string' ? s.name.trim().slice(0, 80) : '';
    if (!id || !name || seenIds.has(id)) continue;
    seenIds.add(id);
    const attemptCount =
      typeof s.attemptCount === 'number' && Number.isInteger(s.attemptCount) && s.attemptCount >= 0
        ? s.attemptCount
        : 0;
    const entry: StoredStudent = { id, name, attemptCount };
    if (typeof s.officialScore === 'number' && s.officialScore >= 0 && s.officialScore <= 100) {
      entry.officialScore = Math.round(s.officialScore);
    }
    if (typeof s.officialAt === 'string' && s.officialAt.trim()) {
      entry.officialAt = s.officialAt.trim().slice(0, 40);
    }
    students.push(entry);
  }

  const questions: StoredQuestion[] = [];
  const seenQ = new Set<string>();
  for (let i = 0; i < rawQuestions.length && questions.length < 20; i += 1) {
    const item = rawQuestions[i];
    if (!item || typeof item !== 'object') continue;
    const q = item as Record<string, unknown>;
    const id = typeof q.id === 'string' && VALID_ID_RE.test(q.id) ? q.id : `q${String(i + 1).padStart(2, '0')}`;
    const text = typeof q.text === 'string' ? q.text.trim().slice(0, 280) : '';
    if (!text || seenQ.has(id) || !Array.isArray(q.options) || q.options.length !== 4) continue;
    const options = q.options.map((o) => String(o ?? '').trim().slice(0, 140)) as [
      string,
      string,
      string,
      string,
    ];
    if (options.some((o) => !o)) continue;
    const rawKey = q.correctIndex;
    const correctIndex = (
      typeof rawKey === 'number' && Number.isInteger(rawKey) && rawKey >= 0 && rawKey <= 3
        ? rawKey
        : 0
    ) as 0 | 1 | 2 | 3;
    seenQ.add(id);
    questions.push({
      id,
      order: questions.length,
      text,
      options,
      correctIndex,
    });
  }

  const attempts: Record<string, StoredAttempt[]> = {};
  for (const [studentId, list] of Object.entries(rawAttempts)) {
    if (!VALID_ID_RE.test(studentId) || !Array.isArray(list)) continue;
    attempts[studentId] = list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .slice(-25)
      .map((a, idx) => ({
        id: typeof a.id === 'string' && VALID_ID_RE.test(a.id) ? a.id : `a_${idx + 1}`,
        studentId,
        score: typeof a.score === 'number' ? Math.max(0, Math.min(100, Math.round(a.score))) : 0,
        answers: Array.isArray(a.answers)
          ? a.answers.slice(0, 10).map((n) => (typeof n === 'number' && n >= 0 && n <= 3 ? Math.round(n) : 0))
          : [],
        isOfficial: Boolean(a.isOfficial),
        attemptNumber: typeof a.attemptNumber === 'number' && a.attemptNumber >= 1 ? Math.round(a.attemptNumber) : idx + 1,
        createdAt: typeof a.createdAt === 'string' ? a.createdAt.slice(0, 40) : '',
      }));
  }

  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    students,
    questions,
    attempts,
  };
}

export function validateAdminPayload(input: {
  students?: unknown;
  questions?: unknown;
}): { students?: StoredStudent[]; questions?: StoredQuestion[]; error?: string } {
  const result: { students?: StoredStudent[]; questions?: StoredQuestion[]; error?: string } = {};

  if (input.students !== undefined) {
    if (!Array.isArray(input.students) || input.students.length > 200) {
      return { error: 'Daftar siswa harus berupa array (maksimal 200 siswa).' };
    }
    const students: StoredStudent[] = [];
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    for (const item of input.students) {
      if (!item || typeof item !== 'object') {
        return { error: 'Data siswa tidak valid.' };
      }
      const s = item as Record<string, unknown>;
      const id = typeof s.id === 'string' ? s.id.trim() : '';
      const name = typeof s.name === 'string' ? s.name.trim() : '';
      if (!VALID_ID_RE.test(id)) return { error: 'ID siswa tidak valid.' };
      if (!name || name.length > 80) return { error: 'Nama siswa wajib 1–80 karakter.' };
      const nameKey = name.toLowerCase();
      if (seenIds.has(id) || seenNames.has(nameKey)) {
        return { error: `Nama siswa duplikat: ${name}` };
      }
      seenIds.add(id);
      seenNames.add(nameKey);
      students.push({ id, name, attemptCount: 0 });
    }
    result.students = students;
  }

  if (input.questions !== undefined) {
    if (!Array.isArray(input.questions) || input.questions.length < 1 || input.questions.length > 20) {
      return { error: 'Daftar soal minimal 1 dan maksimal 20 soal.' };
    }
    const questions: StoredQuestion[] = [];
    const seenIds = new Set<string>();
    for (let i = 0; i < input.questions.length; i += 1) {
      const item = input.questions[i];
      if (!item || typeof item !== 'object') {
        return { error: 'Format soal tidak valid.' };
      }
      const q = item as Record<string, unknown>;
      const id = typeof q.id === 'string' ? q.id.trim() : `q${String(i + 1).padStart(2, '0')}`;
      const text = typeof q.text === 'string' ? q.text.trim() : '';
      if (!VALID_ID_RE.test(id) || seenIds.has(id)) {
        return { error: 'ID soal tidak valid atau duplikat.' };
      }
      if (!text || text.length > 280) {
        return { error: `Pertanyaan nomor ${i + 1} wajib diisi (maks 280 karakter).` };
      }
      if (!Array.isArray(q.options) || q.options.length !== 4) {
        return { error: `Soal nomor ${i + 1} harus punya 4 pilihan A–D.` };
      }
      const options = q.options.map((o) => String(o ?? '').trim()) as [
        string,
        string,
        string,
        string,
      ];
      if (options.some((o) => !o || o.length > 140)) {
        return { error: `Semua pilihan A–D di soal nomor ${i + 1} wajib diisi.` };
      }
      const key = q.correctIndex;
      if (typeof key !== 'number' || !Number.isInteger(key) || key < 0 || key > 3) {
        return { error: `Kunci jawaban soal nomor ${i + 1} tidak valid.` };
      }
      seenIds.add(id);
      questions.push({
        id,
        order: i,
        text,
        options,
        correctIndex: key as 0 | 1 | 2 | 3,
      });
    }
    result.questions = questions;
  }

  return result;
}

async function readBundledState(): Promise<QuizStateFile> {
  const baseDir = path.resolve(process.cwd(), 'data');
  const resolved = path.resolve(baseDir, 'quiz-state.json');
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid quiz data path.');
  }
  const raw = await readFile(resolved, 'utf8');
  return normalizeState(JSON.parse(raw));
}

async function readFromGitHub(cfg: GitHubConfig): Promise<{ state: QuizStateFile; sha: string }> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${DATA_REL_PATH}?ref=${encodeURIComponent(cfg.branch)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'immszky-quiz-server',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`GitHub read failed (${res.status}).`);
  }

  const payload = (await res.json()) as { content?: string; sha?: string; encoding?: string };
  if (typeof payload.content !== 'string' || typeof payload.sha !== 'string') {
    throw new Error('GitHub file response missing content or SHA.');
  }
  const decoded = Buffer.from(payload.content.replace(/\n/g, ''), 'base64').toString('utf8');
  return {
    state: normalizeState(JSON.parse(decoded)),
    sha: payload.sha,
  };
}

async function writeToGitHub(
  cfg: GitHubConfig,
  state: QuizStateFile,
  sha: string,
  message: string,
): Promise<{ ok: true; commitUrl?: string } | { ok: false; conflict: boolean; status: number }> {
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${DATA_REL_PATH}`;
  const encoded = Buffer.from(`${JSON.stringify(state, null, 2)}\n`, 'utf8').toString('base64');

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'immszky-quiz-server',
    },
    body: JSON.stringify({
      message,
      content: encoded,
      sha,
      branch: cfg.branch,
    }),
  });

  if (res.status === 409) {
    return { ok: false, conflict: true, status: 409 };
  }
  if (!res.ok) {
    return { ok: false, conflict: false, status: res.status };
  }

  const data = (await res.json().catch(() => ({}))) as { commit?: { html_url?: string } };
  return { ok: true, commitUrl: data.commit?.html_url };
}

export async function loadQuizState(): Promise<{ state: QuizStateFile; source: 'github' | 'bundled' }> {
  const cfg = getGitHubConfig();
  if (cfg) {
    try {
      const { state } = await readFromGitHub(cfg);
      return { state, source: 'github' };
    } catch (err) {
      console.error('GitHub load failed, falling back to bundled data:', err);
    }
  }
  const state = await readBundledState();
  return { state, source: 'bundled' };
}

export async function mutateQuizState<T>(
  commitMessage: string,
  mutator: (draft: QuizStateFile) => { nextState?: QuizStateFile; result: T; skipWrite?: boolean },
): Promise<{ ok: true; result: T; updatedAt: string; commitUrl?: string } | { ok: false; error: string; status: number }> {
  const { config: cfg, issue } = getGitHubConfigStatus();
  if (!cfg) {
    return {
      ok: false,
      status: 503,
      error: issue || 'Penyimpanan GitHub belum siap.',
    };
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const { state, sha } = await readFromGitHub(cfg);
    const { nextState, result, skipWrite } = mutator(state);
    if (skipWrite) {
      return { ok: true, result, updatedAt: state.updatedAt };
    }
    const toSave: QuizStateFile = {
      ...(nextState ?? state),
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    const writeRes = await writeToGitHub(cfg, toSave, sha, commitMessage);
    if (writeRes.ok) {
      return {
        ok: true,
        result,
        updatedAt: toSave.updatedAt,
        commitUrl: writeRes.commitUrl,
      };
    }
    if (!writeRes.conflict) {
      return {
        ok: false,
        status: 502,
        error: `Gagal menyimpan ke GitHub (kode ${writeRes.status}). Periksa izin GITHUB_TOKEN.`,
      };
    }
  }

  return {
    ok: false,
    status: 409,
    error: 'Terlalu banyak perubahan bersamaan. Silakan coba ketuk sekali lagi.',
  };
}

export function formatJakartaTime(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}
