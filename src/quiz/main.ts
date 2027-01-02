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
}

const appRoot = document.getElementById('a') as HTMLElement;
const LETTERS = ['A', 'B', 'C', 'D'];

let searchTimer: number | null = null;
let searchController: AbortController | null = null;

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
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'Terjadi gangguan jaringan. Silakan coba lagi.');
  }
  return data;
}

function home() {
  page('Kuis Kelas');
  el('p', 'Ketik minimal 2 huruf nama anak, lalu ketuk namanya.');

  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Nama anak';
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
          btn(student.name, () => confirmName(student), results);
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        status.textContent = '';
        results.textContent = '';
        const msg = err instanceof Error ? err.message : 'Gagal mencari nama.';
        el('div', msg, results, 'note note-err');
      }
    }, 300);
  });
}

async function confirmName(student: StudentMatch) {
  page(`Mengerjakan sebagai ${student.name}?`);
  const info = el('p', 'Menyiapkan 10 soal…');

  try {
    const data = await fetchJson<{ ready: boolean; count: number; questions: PublicQuestion[] }>(
      '/api/quiz/questions',
    );
    info.remove();

    if (!data.ready || data.questions.length !== 10) {
      el('div', `Soal belum lengkap 10 (saat ini ${data.count}). Hubungi guru.`, appRoot, 'note note-info');
      btn('Kembali', home, appRoot, 'u');
      return;
    }

    el('p', 'Nilai pertama akan tersimpan sebagai nilai asli. Jika ingin mengulang untuk latihan, tetap diperbolehkan.');
    btn('Ya, mulai', () => renderQuestion(student, data.questions, 0, []), appRoot, 'u');
    btn('Ganti nama', home, appRoot, 't');
  } catch (err) {
    info.remove();
    const msg = err instanceof Error ? err.message : 'Gagal memuat soal.';
    el('div', msg, appRoot, 'note note-err');
    btn('Coba lagi', () => confirmName(student), appRoot, 'u');
    btn('Ganti nama', home, appRoot, 't');
  }
}

function renderQuestion(
  student: StudentMatch,
  questions: PublicQuestion[],
  index: number,
  answers: number[],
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
          renderQuestion(student, questions, index + 1, answers);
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
    btn('Soal sebelumnya', () => renderQuestion(student, questions, index - 1, answers), appRoot, 't');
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
  btn('Ulang untuk latihan', () => confirmName(student), appRoot, 't');
}

// Hash #guru intentionally removed: teachers access /backroom directly
if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname);
}
home();
