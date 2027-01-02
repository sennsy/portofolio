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
  officialScore: number;
  isOfficial: boolean;
  attemptNumber: number;
  review: ReviewItem[];
  isDemo?: boolean;
}

interface LocalStoreShape {
  students?: { id: string; name: string; attemptCount?: number; officialScore?: number; officialAt?: string }[];
  questions?: { id: string; order: number; text: string; options: string[] }[];
}

const LOCAL_KEY = 'immszky-kuis-local-v1';
const FALLBACK_STUDENTS: StudentMatch[] = Array.from({ length: 40 }, (_, i) => ({
  id: `s${String(i + 1).padStart(2, '0')}`,
  name: `Siswa ${String(i + 1).padStart(2, '0')}`,
}));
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

function readLocalFallback(): LocalStoreShape {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as LocalStoreShape) : {};
  } catch {
    return {};
  }
}

function getLocalStudents(queryText: string): StudentMatch[] {
  const local = readLocalFallback();
  const roster = Array.isArray(local.students) && local.students.length > 0
    ? local.students.map((s) => ({ id: s.id, name: s.name }))
    : FALLBACK_STUDENTS;
  const q = queryText.trim().toLowerCase();
  return roster.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 6);
}

function getLocalQuestions(): PublicQuestion[] {
  const local = readLocalFallback();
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
        // Seamless preview fallback using Siswa 01-40 when Vercel /api/* is not running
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

async function confirmName(student: StudentMatch, forceDemo: boolean) {
  page(`Mengerjakan sebagai ${student.name}?`);
  const info = el('p', 'Menyiapkan 10 soal…');

  let usingDemo = forceDemo;
  let questions: PublicQuestion[] = [];
  let count = 0;

  if (!usingDemo) {
    try {
      const data = await fetchJson<{ ready: boolean; count: number; questions: PublicQuestion[] }>(
        '/api/quiz/questions',
      );
      questions = data.questions;
      count = data.count;
    } catch {
      usingDemo = true;
    }
  }

  if (usingDemo) {
    questions = getLocalQuestions();
    count = questions.length;
  }

  info.remove();

  if (questions.length !== 10) {
    el('div', `Soal belum lengkap 10 (saat ini ${count}). Hubungi guru.`, appRoot, 'note note-info');
    btn('Kembali', home, appRoot, 'u');
    return;
  }

  if (usingDemo) {
    el(
      'div',
      'Mode contoh lokal (Siswa 01–40). Nilai resmi & kunci jawaban akan aktif di server saat dipasang di immszky.my.id.',
      appRoot,
      'note note-info',
    );
  } else {
    el('p', 'Nilai pertama akan tersimpan sebagai nilai asli. Jika ingin mengulang untuk latihan, tetap diperbolehkan.');
  }

  btn('Ya, mulai', () => renderQuestion(student, questions, 0, [], usingDemo), appRoot, 'u');
  btn('Ganti nama', home, appRoot, 't');
}

function renderQuestion(
  student: StudentMatch,
  questions: PublicQuestion[],
  index: number,
  answers: number[],
  usingDemo: boolean,
) {
  page();
  const q = questions[index];
  el('p', `Soal ${index + 1} dari 10`);

  const progress = el('progress');
  progress.max = 10;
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
        if (index < 9) {
          renderQuestion(student, questions, index + 1, answers, usingDemo);
        } else if (usingDemo) {
          // Do not ship real answer keys inside public /quiz bundle
          page(`Terima kasih, ${student.name}`);
          el(
            'div',
            '10 jawaban sudah tersimpan sebagai simulasi tampilan lokal. Penilaian 0–100 dan pembahasan otomatis muncul setelah API server Vercel aktif di immszky.my.id.',
            appRoot,
            'note note-ok',
          );
          btn('Selesai', home, appRoot, 'u');
          btn('Ulangi lagi', () => confirmName(student, true), appRoot, 't');
        } else {
          submitting = true;
          buttons.forEach((item) => {
            item.disabled = true;
          });
          errorBox.textContent = '';
          el('div', 'Menghitung nilai di server…', errorBox, 'note note-info');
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
    btn('Soal sebelumnya', () => renderQuestion(student, questions, index - 1, answers, usingDemo), appRoot, 't');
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
    renderResult(student, data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengirim jawaban. Coba ketuk lagi.';
    onError(msg);
  }
}

function renderResult(student: StudentMatch, result: SubmitResponse) {
  page(`Nilai ${result.studentName}`);
  el('div', String(result.score), appRoot, 'n');

  if (result.isOfficial) {
    el('div', 'Ini nilai asli kamu (percobaan pertama) dan sudah tersimpan.', appRoot, 'note note-ok');
  } else {
    el(
      'div',
      `Percobaan latihan ke-${result.attemptNumber}. Nilai asli tetap ${result.officialScore} (dari percobaan pertama).`,
      appRoot,
      'note note-info',
    );
  }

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
  btn('Ulang untuk latihan', () => confirmName(student, false), appRoot, 't');
}

// Hash #guru intentionally removed: teachers access /backroom directly
if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname);
}
home();
