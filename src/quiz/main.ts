interface StudentMatch {
  id: string;
  name: string;
}

interface PublicQuestion {
  id: string;
  order: number;
  text: string;
  options: string[];
}

interface ReviewItem {
  index: number;
  text: string;
  selectedIndex: number;
  correctIndex: number;
  correctOption: string;
  isCorrect: boolean;
}

interface SubmitResponse {
  studentName: string;
  score: number;
  correctCount?: number;
  totalQuestions?: number;
  officialScore: number;
  isOfficial: boolean;
  attemptNumber: number;
  savedOnline?: boolean;
  review: ReviewItem[];
}

interface LocalStudentItem {
  id: string;
  name: string;
  attemptCount?: number;
  officialScore?: number;
  officialAt?: string;
}

interface LocalQuestionItem {
  id: string;
  order: number;
  text: string;
  options: string[];
  correctIndex?: number;
}

interface LocalAttemptItem {
  id: string;
  studentId: string;
  score: number;
  answers: number[];
  isOfficial: boolean;
  attemptNumber: number;
  createdAt: string;
}

interface LocalStoreShape {
  version?: number;
  updatedAt?: string;
  students?: LocalStudentItem[];
  questions?: LocalQuestionItem[];
  attempts?: Record<string, LocalAttemptItem[]>;
}

const LOCAL_KEY = 'immszky-kuis-local-v1';
const FALLBACK_STUDENTS: StudentMatch[] = Array.from({ length: 40 }, (_, i) => ({
  id: `s${String(i + 1).padStart(2, '0')}`,
  name: `Siswa ${String(i + 1).padStart(2, '0')}`,
}));
// Public fallback questions contain ZERO answer keys
const FALLBACK_QUESTIONS: PublicQuestion[] = [
  { id: 'q01', order: 0, text: '5 + 7 = ?', options: ['10', '11', '12', '13'] },
  { id: 'q02', order: 1, text: '9 × 3 = ?', options: ['27', '24', '21', '18'] },
  { id: 'q03', order: 2, text: 'Pancasila terdiri dari … sila', options: ['Tiga', 'Lima', 'Empat', 'Enam'] },
  { id: 'q04', order: 3, text: 'Hewan pemakan tumbuhan disebut …', options: ['Karnivora', 'Omnivora', 'Insektivora', 'Herbivora'] },
  { id: 'q05', order: 4, text: 'Warna bendera Indonesia adalah …', options: ['Merah putih', 'Biru putih', 'Merah kuning', 'Hijau putih'] },
  { id: 'q06', order: 5, text: '20 − 8 = ?', options: ['10', '12', '14', '11'] },
  { id: 'q07', order: 6, text: 'Matahari terbit dari arah …', options: ['Barat', 'Utara', 'Timur', 'Selatan'] },
  { id: 'q08', order: 7, text: 'Satu minggu ada … hari', options: ['5', '6', '8', '7'] },
  { id: 'q09', order: 8, text: 'Lawan kata “besar” adalah …', options: ['Kecil', 'Tinggi', 'Panjang', 'Luas'] },
  { id: 'q10', order: 9, text: 'Tumbuhan membuat makanan lewat …', options: ['Bernapas', 'Fotosintesis', 'Menguap', 'Berakar'] },
];

const appRoot = document.getElementById('a') as HTMLElement;
const LETTERS = ['A', 'B', 'C', 'D'];

let searchTimer: number | null = null;
let searchController: AbortController | null = null;

function readLocalStore(): LocalStoreShape {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as LocalStoreShape) : {};
  } catch {
    return {};
  }
}

function writeLocalStore(store: LocalStoreShape) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({
      ...store,
      version: 1,
      updatedAt: new Date().toISOString(),
    }));
  } catch {
    // ignore storage errors
  }
}

function formatNowShort(): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 16).replace('T', ' ');
  }
}

function saveLocalAttempt(student: StudentMatch, score: number, answers: number[]): {
  officialScore: number;
  isOfficial: boolean;
  attemptNumber: number;
} {
  const store = readLocalStore();
  const students: LocalStudentItem[] = Array.isArray(store.students) && store.students.length > 0
    ? store.students.slice()
    : FALLBACK_STUDENTS.map((s) => ({ ...s, attemptCount: 0 }));

  let idx = students.findIndex((s) => s.id === student.id);
  if (idx === -1) {
    students.push({ id: student.id, name: student.name, attemptCount: 0 });
    idx = students.length - 1;
  }

  const target = students[idx];
  const prevCount = typeof target.attemptCount === 'number' ? target.attemptCount : 0;
  const isOfficial = prevCount === 0 || typeof target.officialScore !== 'number';
  const officialScore = isOfficial ? score : (target.officialScore as number);
  const attemptNumber = prevCount + 1;
  const createdAt = formatNowShort();

  students[idx] = {
    ...target,
    attemptCount: attemptNumber,
    officialScore,
    officialAt: isOfficial ? createdAt : target.officialAt,
  };

  const attempts = store.attempts ? { ...store.attempts } : {};
  const list = Array.isArray(attempts[student.id]) ? attempts[student.id].slice(-24) : [];
  list.push({
    id: `a_${Date.now().toString(36)}`,
    studentId: student.id,
    score,
    answers,
    isOfficial,
    attemptNumber,
    createdAt,
  });
  attempts[student.id] = list;

  writeLocalStore({
    ...store,
    students,
    attempts,
  });

  return { officialScore, isOfficial, attemptNumber };
}

function getLocalStudents(queryText: string): StudentMatch[] {
  const local = readLocalStore();
  const roster = Array.isArray(local.students) && local.students.length > 0
    ? local.students.map((s) => ({ id: s.id, name: s.name }))
    : FALLBACK_STUDENTS;
  const q = queryText.trim().toLowerCase();
  return roster.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 6);
}

function getLocalQuestions(): PublicQuestion[] {
  const local = readLocalStore();
  if (Array.isArray(local.questions) && local.questions.length > 0) {
    return local.questions.map((q, idx) => ({
      id: q.id,
      order: typeof q.order === 'number' ? q.order : idx,
      text: q.text,
      options: q.options.slice(0, 4),
    }));
  }
  return FALLBACK_QUESTIONS;
}

function gradeLocallyIfAvailable(student: StudentMatch, answers: number[]): SubmitResponse | null {
  const local = readLocalStore();
  if (!Array.isArray(local.questions) || local.questions.length === 0) {
    return null;
  }
  const hasAllKeys = local.questions.every(
    (q) => typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3,
  );
  if (!hasAllKeys || answers.length !== local.questions.length) {
    return null;
  }

  let correctCount = 0;
  const review: ReviewItem[] = local.questions.map((q, idx) => {
    const correctIndex = q.correctIndex as number;
    const selectedIndex = answers[idx];
    const isCorrect = selectedIndex === correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      index: idx,
      text: q.text,
      selectedIndex,
      correctIndex,
      correctOption: String(q.options[correctIndex] ?? ''),
      isCorrect,
    };
  });

  const totalQuestions = local.questions.length;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const lock = saveLocalAttempt(student, score, answers);

  return {
    studentName: student.name,
    score,
    correctCount,
    totalQuestions,
    officialScore: lock.officialScore,
    isOfficial: lock.isOfficial,
    attemptNumber: lock.attemptNumber,
    savedOnline: false,
    review,
  };
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text: string | null = null,
  parent: HTMLElement = appRoot,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  if (className) node.className = className;
  parent.appendChild(node);
  return node;
}

function btn(
  text: string,
  onClick: () => void,
  parent: HTMLElement = appRoot,
  className?: string,
): HTMLButtonElement {
  const button = el('button', text, parent, className);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function page(title?: string) {
  appRoot.textContent = '';
  window.scrollTo(0, 0);
  if (title) el('h1', title);
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('__API_UNAVAILABLE__');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    if (res.status === 404 || res.status === 405) {
      throw new Error('__API_UNAVAILABLE__');
    }
    throw new Error(data.error || 'Terjadi gangguan jaringan. Silakan coba lagi.');
  }
  return data;
}

function home() {
  page('Kuis Kelas');
  el('p', 'Ketik minimal 2 huruf nama anak, lalu ketuk namanya.');

  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Nama anak (contoh: Siswa 01)';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Nama anak');

  const status = el('div', '', appRoot, 'status-line');
  const results = el('div', null);

  input.addEventListener('input', () => {
    if (searchTimer !== null) window.clearTimeout(searchTimer);
    if (searchController) searchController.abort();

    const q = input.value.trim();
    results.textContent = '';
    if (q.length < 2) {
      status.textContent = '';
      return;
    }

    status.textContent = 'Mencari nama…';
    searchTimer = window.setTimeout(async () => {
      searchController = new AbortController();
      try {
        const data = await fetchJson<{ students: StudentMatch[] }>(
          `/api/quiz/search-students?q=${encodeURIComponent(q)}`,
          { signal: searchController.signal },
        );
        status.textContent = '';
        results.textContent = '';
        if (!data.students.length) {
          el('p', 'Nama tidak ditemukan, coba huruf lain.', results);
          return;
        }
        data.students.forEach((student) => {
          btn(student.name, () => confirmName(student, false), results);
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const matches = getLocalStudents(q);
        status.textContent = '';
        results.textContent = '';
        if (!matches.length) {
          el('p', 'Nama tidak ditemukan, coba ketik "si" atau nomor siswa.', results);
          return;
        }
        matches.forEach((student) => {
          btn(student.name, () => confirmName(student, true), results);
        });
      }
    }, 220);
  });
}

async function confirmName(student: StudentMatch, forceLocal: boolean) {
  page(`Mengerjakan sebagai ${student.name}?`);
  const info = el('p', 'Menyiapkan soal…');

  let usingLocal = forceLocal;
  let questions: PublicQuestion[] = [];

  if (!usingLocal) {
    try {
      const data = await fetchJson<{ ready: boolean; count: number; questions: PublicQuestion[] }>(
        '/api/quiz/questions',
      );
      questions = data.questions;
    } catch {
      usingLocal = true;
    }
  }

  if (usingLocal) {
    questions = getLocalQuestions();
  }

  info.remove();

  if (questions.length < 1) {
    el('div', 'Soal belum tersedia. Hubungi guru.', appRoot, 'note note-info');
    btn('Kembali', home, appRoot, 'u');
    return;
  }

  el(
    'p',
    `Ada ${questions.length} soal. Nilai otomatis dihitung 0–100 sesuai jumlah jawaban benar.`,
  );

  btn('Ya, mulai', () => renderQuestion(student, questions, 0, [], usingLocal), appRoot, 'u');
  btn('Ganti nama', home, appRoot, 't');
}

function renderQuestion(
  student: StudentMatch,
  questions: PublicQuestion[],
  index: number,
  answers: number[],
  usingLocal: boolean,
) {
  page();
  const total = questions.length;
  const q = questions[index];
  el('p', `Soal ${index + 1} dari ${total}`);

  const progress = el('progress');
  progress.max = total;
  progress.value = index + 1;

  el('h1', q.text);

  const errorBox = el('div', null);

  let submitting = false;
  const buttons: HTMLButtonElement[] = [];

  q.options.forEach((opt, optIdx) => {
    const picked = answers[index] === optIdx;
    const b = btn(
      `${LETTERS[optIdx]}. ${opt}`,
      () => {
        if (submitting) return;
        answers[index] = optIdx;
        if (index < total - 1) {
          renderQuestion(student, questions, index + 1, answers, usingLocal);
        } else if (usingLocal) {
          const graded = gradeLocallyIfAvailable(student, answers);
          if (graded) {
            renderResult(student, graded, true);
          } else {
            page(`Terima kasih, ${student.name}`);
            el(
              'div',
              `${total} jawaban sudah selesai dipilih. Penilaian otomatis 0–100 langsung aktif setelah situs di-deploy ke immszky.my.id atau setelah soal disimpan dari ruang admin.`,
              appRoot,
              'note note-ok',
            );
            btn('Selesai', home, appRoot, 'u');
            btn('Ulangi lagi', () => confirmName(student, true), appRoot, 't');
          }
        } else {
          submitting = true;
          buttons.forEach((item) => {
            item.disabled = true;
          });
          errorBox.textContent = '';
          el('div', 'Menghitung nilai…', errorBox, 'note note-info');
          void submitQuiz(student, answers, (message) => {
            submitting = false;
            buttons.forEach((item) => {
              item.disabled = false;
            });
            errorBox.textContent = '';
            el('div', message, errorBox, 'note note-err');
          });
        }
      },
      appRoot,
      picked ? 'opt-picked' : undefined,
    );
    buttons.push(b);
  });

  if (index > 0) {
    btn('Soal sebelumnya', () => renderQuestion(student, questions, index - 1, answers, usingLocal), appRoot, 't');
  }
}

async function submitQuiz(
  student: StudentMatch,
  answers: number[],
  onError: (msg: string) => void,
) {
  try {
    const data = await fetchJson<SubmitResponse>('/api/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: student.id, answers }),
    });
    // Record local backup when running in zero-token deploy mode
    if (!data.savedOnline) {
      const lock = saveLocalAttempt(student, data.score, answers);
      renderResult(
        student,
        {
          ...data,
          officialScore: lock.officialScore,
          isOfficial: lock.isOfficial,
          attemptNumber: lock.attemptNumber,
        },
        false,
      );
      return;
    }
    renderResult(student, data, false);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengirim jawaban. Coba ketuk lagi.';
    onError(msg);
  }
}

function renderResult(student: StudentMatch, result: SubmitResponse, usingLocal: boolean) {
  page(`Nilai ${result.studentName}`);
  el('div', String(result.score), appRoot, 'n');

  const correctCount = result.correctCount ?? result.review.filter((r) => r.isCorrect).length;
  const totalQuestions = result.totalQuestions ?? result.review.length;
  el('p', `Benar ${correctCount} dari ${totalQuestions} soal.`);

  if (result.isOfficial) {
    el(
      'div',
      result.savedOnline
        ? 'Ini nilai percobaan pertama kamu dan sudah tersimpan.'
        : 'Ini nilai percobaan pertama kamu dan sudah tersimpan di perangkat ini.',
      appRoot,
      'note note-ok',
    );
  } else {
    el(
      'div',
      `Percobaan latihan ke-${result.attemptNumber}. Nilai asli tetap ${result.officialScore} (dari percobaan pertama).`,
      appRoot,
      'note note-info',
    );
  }

  const summaryText = `Hasil Kuis Kelas — ${result.studentName}: Nilai ${result.officialScore} (benar ${correctCount}/${totalQuestions} soal)`;
  const copyFeedback = el('div', '', appRoot, 'status-line');

  btn(
    'Salin hasil untuk guru',
    () => {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(summaryText).then(
          () => {
            copyFeedback.textContent = 'Hasil berhasil disalin — tinggal tempel ke WhatsApp guru.';
          },
          () => {
            copyFeedback.textContent = summaryText;
          },
        );
      } else {
        copyFeedback.textContent = summaryText;
      }
    },
    appRoot,
    'u',
  );

  result.review.forEach((item) => {
    const card = el('div', null, appRoot, 'b');
    el('div', `${item.index + 1}. ${item.text}`, card, 'b-title');
    const verdict = el(
      'div',
      item.isCorrect ? 'Benar' : `Salah. Jawaban yang benar: ${LETTERS[item.correctIndex]}. ${item.correctOption}`,
      card,
    );
    verdict.style.color = item.isCorrect ? 'var(--ok)' : 'var(--no)';
  });

  btn('Selesai', home, appRoot, 'u');
  btn('Ulang untuk latihan', () => confirmName(student, usingLocal), appRoot, 't');
}

if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname);
}
home();
