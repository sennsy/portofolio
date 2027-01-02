import {
  MAX_ESSAY_TEXT_LEN,
  fetchPublicQuestions,
  fetchPublicStudents,
  submitAttemptToFirestore,
  type FsQuizQuestion,
  type FsQuizStudent,
} from '../lib/quizFirestore';

interface StudentMatch {
  id: string;
  name: string;
}

interface ReviewItem {
  index: number;
  type: 'mcq' | 'essay';
  text: string;
  selectedIndex: number;
  correctIndex: number;
  correctOption: string;
  isCorrect: boolean;
  essayAnswer: string;
}

interface SubmitResponse {
  studentName: string;
  score: number;
  correctCount: number;
  mcqTotal: number;
  essayCount: number;
  totalQuestions: number;
  officialScore: number;
  isOfficial: boolean;
  attemptNumber: number;
  review: ReviewItem[];
}

interface LocalAttemptHint {
  attemptCount: number;
  officialScore: number;
}

const HINT_KEY = 'eka-kuis-attempt-hints-v1';
const appRoot = document.getElementById('a') as HTMLElement;
const LETTERS = ['A', 'B', 'C', 'D'];

let searchTimer: number | null = null;
let cachedStudents: FsQuizStudent[] | null = null;
let loadingStudentsPromise: Promise<FsQuizStudent[]> | null = null;

function readHints(): Record<string, LocalAttemptHint> {
  try {
    const raw = localStorage.getItem(HINT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalAttemptHint>) : {};
  } catch {
    return {};
  }
}

function recordLocalHint(studentId: string, score: number): {
  officialScore: number;
  isOfficial: boolean;
  attemptNumber: number;
} {
  const hints = readHints();
  const prev = hints[studentId];
  const isOfficial = !prev || typeof prev.officialScore !== 'number';
  const officialScore = isOfficial ? score : prev.officialScore;
  const attemptNumber = prev ? prev.attemptCount + 1 : 1;
  hints[studentId] = { attemptCount: attemptNumber, officialScore };
  try {
    localStorage.setItem(HINT_KEY, JSON.stringify(hints));
  } catch {
    // ignore storage errors
  }
  return { officialScore, isOfficial, attemptNumber };
}

function getStudentsCached(): Promise<FsQuizStudent[]> {
  if (cachedStudents !== null) return Promise.resolve(cachedStudents);
  if (!loadingStudentsPromise) {
    loadingStudentsPromise = fetchPublicStudents()
      .then((list) => {
        cachedStudents = list;
        return list;
      })
      .finally(() => {
        loadingStudentsPromise = null;
      });
  }
  return loadingStudentsPromise;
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

function home() {
  page('Kuis Kelas');
  el('p', 'Ketik minimal 2 huruf nama anak, lalu ketuk namanya.');

  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Nama anak (contoh: Adam)';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Nama anak');

  const status = el('div', '', appRoot, 'status-line');
  const results = el('div', null);

  input.addEventListener('input', () => {
    if (searchTimer !== null) window.clearTimeout(searchTimer);

    const q = input.value.trim().toLowerCase();
    results.textContent = '';
    if (q.length < 2) {
      status.textContent = '';
      return;
    }

    status.textContent = 'Mencari nama…';
    searchTimer = window.setTimeout(async () => {
      try {
        const roster = await getStudentsCached();
        if (input.value.trim().toLowerCase() !== q) return;
        status.textContent = '';
        results.textContent = '';
        if (!roster.length) {
          el(
            'div',
            'Daftar nama siswa belum diisi. Minta guru Eka Ari mengisi data siswa di halaman /backroom/.',
            results,
            'note note-info',
          );
          return;
        }
        const matches = roster
          .filter((s) => s.nameLower.includes(q))
          .slice(0, 6);
        if (!matches.length) {
          el('p', 'Nama tidak ditemukan, coba huruf lain.', results);
          return;
        }
        matches.forEach((student) => {
          btn(student.name, () => void confirmName({ id: student.id, name: student.name }), results);
        });
      } catch {
        status.textContent = '';
        results.textContent = '';
        el(
          'div',
          'Belum bisa memuat daftar siswa dari Firebase. Periksa koneksi internet lalu coba lagi.',
          results,
          'note note-err',
        );
      }
    }, 180);
  });
}

async function confirmName(student: StudentMatch) {
  page(`Mengerjakan sebagai ${student.name}?`);
  const info = el('p', 'Menyiapkan soal…');

  let questions: FsQuizQuestion[] = [];
  try {
    questions = await fetchPublicQuestions();
  } catch {
    info.remove();
    el(
      'div',
      'Gagal memuat soal dari Firebase. Periksa koneksi internet lalu coba lagi.',
      appRoot,
      'note note-err',
    );
    btn('Coba lagi', () => void confirmName(student), appRoot, 'u');
    btn('Ganti nama', home, appRoot, 't');
    return;
  }

  info.remove();

  if (questions.length < 1) {
    el('div', 'Soal belum tersedia. Hubungi guru Eka Ari.', appRoot, 'note note-info');
    btn('Kembali', home, appRoot, 'u');
    return;
  }

  const mcqCount = questions.filter((q) => q.type !== 'essay').length;
  const essayCount = questions.length - mcqCount;
  const desc =
    essayCount > 0 && mcqCount > 0
      ? `Ada ${mcqCount} soal pilihan ganda dan ${essayCount} soal esai. Pilihan ganda dinilai otomatis, esai diperiksa guru.`
      : essayCount > 0
        ? `Ada ${essayCount} soal esai. Jawaban akan diperiksa langsung oleh guru Eka Ari.`
        : `Ada ${mcqCount} soal. Nilai otomatis dihitung 0–100 dan langsung tercatat di backroom Eka Ari.`;

  el('p', desc);

  const answers = questions.map(() => -1);
  const essayTexts = questions.map(() => '');

  btn('Ya, mulai', () => renderQuestion(student, questions, 0, answers, essayTexts), appRoot, 'u');
  btn('Ganti nama', home, appRoot, 't');
}

function renderQuestion(
  student: StudentMatch,
  questions: FsQuizQuestion[],
  index: number,
  answers: number[],
  essayTexts: string[],
) {
  page();
  const total = questions.length;
  const q = questions[index];
  const isEssay = q.type === 'essay';

  el('p', `Soal ${index + 1} dari ${total}${isEssay ? ' · Esai' : ''}`);

  const progress = el('progress');
  progress.max = total;
  progress.value = index + 1;

  el('h1', q.text);

  const errorBox = el('div', null);
  let submitting = false;

  const proceedOrSubmit = (disableControls: (disabled: boolean) => void) => {
    if (index < total - 1) {
      renderQuestion(student, questions, index + 1, answers, essayTexts);
      return;
    }
    submitting = true;
    disableControls(true);
    errorBox.textContent = '';
    el('div', 'Menghitung & menyimpan nilai…', errorBox, 'note note-info');
    void submitQuiz(student, questions, answers, essayTexts, (message) => {
      submitting = false;
      disableControls(false);
      errorBox.textContent = '';
      el('div', message, errorBox, 'note note-err');
    });
  };

  if (isEssay) {
    const textarea = el('textarea');
    textarea.placeholder = 'Tulis jawabanmu di sini…';
    textarea.maxLength = MAX_ESSAY_TEXT_LEN;
    textarea.value = essayTexts[index] ?? '';
    textarea.setAttribute('aria-label', 'Jawaban esai');

    const submitBtn = btn(
      index < total - 1 ? 'Lanjut' : 'Kirim Jawaban',
      () => {
        if (submitting) return;
        const val = textarea.value.trim();
        if (!val) {
          errorBox.textContent = '';
          el('div', 'Tulis jawabanmu dulu sebelum lanjut.', errorBox, 'note note-err');
          return;
        }
        answers[index] = -1;
        essayTexts[index] = val;
        proceedOrSubmit((d) => {
          textarea.disabled = d;
          submitBtn.disabled = d;
        });
      },
      appRoot,
      'u',
    );
  } else {
    const buttons: HTMLButtonElement[] = [];
    q.options.forEach((opt, optIdx) => {
      const picked = answers[index] === optIdx;
      const b = btn(
        `${LETTERS[optIdx]}. ${opt}`,
        () => {
          if (submitting) return;
          answers[index] = optIdx;
          essayTexts[index] = '';
          proceedOrSubmit((d) => {
            buttons.forEach((item) => {
              item.disabled = d;
            });
          });
        },
        appRoot,
        picked ? 'opt-picked' : undefined,
      );
      buttons.push(b);
    });
  }

  if (index > 0) {
    btn(
      'Soal sebelumnya',
      () => renderQuestion(student, questions, index - 1, answers, essayTexts),
      appRoot,
      't',
    );
  }
}

async function submitQuiz(
  student: StudentMatch,
  questions: FsQuizQuestion[],
  answers: number[],
  essayTexts: string[],
  onError: (msg: string) => void,
) {
  let correctCount = 0;
  let mcqTotal = 0;
  let essayCount = 0;

  const review: ReviewItem[] = questions.map((q, i) => {
    if (q.type === 'essay') {
      essayCount += 1;
      return {
        index: i,
        type: 'essay',
        text: q.text,
        selectedIndex: -1,
        correctIndex: 0,
        correctOption: '',
        isCorrect: false,
        essayAnswer: essayTexts[i] ?? '',
      };
    }
    mcqTotal += 1;
    const selectedIndex = answers[i];
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      index: i,
      type: 'mcq',
      text: q.text,
      selectedIndex,
      correctIndex: q.correctIndex,
      correctOption: q.options[q.correctIndex] ?? '',
      isCorrect,
      essayAnswer: '',
    };
  });

  const totalQuestions = questions.length;
  const score = mcqTotal > 0 ? Math.round((correctCount / mcqTotal) * 100) : 0;

  try {
    await submitAttemptToFirestore({
      studentId: student.id,
      studentName: student.name,
      score,
      correctCount,
      totalQuestions,
      mcqTotal,
      essayCount,
      needsReview: essayCount > 0,
      answers,
      essayTexts,
    });
    const hint = recordLocalHint(student.id, score);
    renderResult(student, {
      studentName: student.name,
      score,
      correctCount,
      mcqTotal,
      essayCount,
      totalQuestions,
      officialScore: hint.officialScore,
      isOfficial: hint.isOfficial,
      attemptNumber: hint.attemptNumber,
      review,
    });
  } catch {
    onError('Gagal menyimpan nilai ke Firebase. Periksa koneksi internet lalu coba kirim sekali lagi.');
  }
}

function renderResult(student: StudentMatch, result: SubmitResponse) {
  page(`Nilai ${result.studentName}`);

  if (result.mcqTotal > 0) {
    el('div', String(result.score), appRoot, 'n');
    el(
      'p',
      result.essayCount > 0
        ? `Pilihan ganda: benar ${result.correctCount} dari ${result.mcqTotal} soal. Ditambah ${result.essayCount} soal esai menunggu pemeriksaan guru.`
        : `Benar ${result.correctCount} dari ${result.mcqTotal} soal.`,
    );
  } else {
    el('div', 'Terkirim', appRoot, 'n');
    el('p', `${result.essayCount} jawaban esai sudah dikirim ke guru Eka Ari.`);
  }

  if (result.isOfficial) {
    el(
      'div',
      result.essayCount > 0
        ? 'Jawaban pertama kamu sudah tersimpan ke backroom Eka Ari (esai akan diperiksa guru).'
        : 'Ini nilai percobaan pertama kamu dan sudah tersimpan ke backroom Eka Ari.',
      appRoot,
      'note note-ok',
    );
  } else {
    el(
      'div',
      `Percobaan latihan ke-${result.attemptNumber} tersimpan. Nilai asli tetap dihitung dari percobaan pertama oleh guru.`,
      appRoot,
      'note note-info',
    );
  }

  const summaryText =
    result.mcqTotal > 0
      ? `Hasil Kuis Kelas — ${result.studentName}: Nilai PG ${result.officialScore} (benar ${result.correctCount}/${result.mcqTotal}${result.essayCount > 0 ? `, +${result.essayCount} esai` : ''})`
      : `Hasil Kuis Kelas — ${result.studentName}: ${result.essayCount} soal esai terkirim`;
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
    if (item.type === 'essay') {
      el('div', `Jawabanmu: ${item.essayAnswer}`, card);
      const pending = el('div', 'Menunggu pemeriksaan guru', card);
      pending.style.color = 'var(--mut)';
      pending.style.fontSize = '14px';
    } else {
      const verdict = el(
        'div',
        item.isCorrect
          ? 'Benar'
          : `Salah. Jawaban yang benar: ${LETTERS[item.correctIndex]}. ${item.correctOption}`,
        card,
      );
      verdict.style.color = item.isCorrect ? 'var(--ok)' : 'var(--no)';
    }
  });

  btn('Selesai', home, appRoot, 'u');
  btn('Ulang untuk latihan', () => void confirmName(student), appRoot, 't');
}

if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname);
}
home();
