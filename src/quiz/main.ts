import {
  MAX_ESSAY_TEXT_LEN,
  fetchPublicQuestions,
  fetchPublicStudents,
  submitAttemptToFirestore,
  type FsQuizQuestion,
  type FsQuizStudent,
  type QuizQuestionType,
} from '../lib/quizFirestore';

interface StudentMatch {
  id: string;
  name: string;
}

interface OrderedQuestionItem {
  question: FsQuizQuestion;
  canonicalIndex: number;
  sectionKey: QuizQuestionType;
  sectionNumber: number;
  sectionLabel: string;
  indexInSection: number;
  totalInSection: number;
}

interface ReviewItem {
  displayNumber: number;
  sectionKey: QuizQuestionType;
  sectionLabel: string;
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
  autoTotal: number;
  mcqCount: number;
  tfCount: number;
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
const SECTION_ORDER: QuizQuestionType[] = ['mcq', 'true_false', 'essay'];
const SECTION_LABELS: Record<QuizQuestionType, string> = {
  mcq: 'Pilihan Ganda',
  true_false: 'Benar / Salah',
  essay: 'Esai',
};

let searchTimer: number | null = null;
let autoAdvanceTimer: number | null = null;
let cachedStudents: FsQuizStudent[] | null = null;
let loadingStudentsPromise: Promise<FsQuizStudent[]> | null = null;

function clearAutoAdvance() {
  if (autoAdvanceTimer !== null) {
    window.clearTimeout(autoAdvanceTimer);
    autoAdvanceTimer = null;
  }
}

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

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildShuffledSections(questions: FsQuizQuestion[]): OrderedQuestionItem[] {
  const byType: Record<QuizQuestionType, { question: FsQuizQuestion; canonicalIndex: number }[]> = {
    mcq: [],
    true_false: [],
    essay: [],
  };

  questions.forEach((question, canonicalIndex) => {
    const key: QuizQuestionType =
      question.type === 'essay'
        ? 'essay'
        : question.type === 'true_false'
          ? 'true_false'
          : 'mcq';
    byType[key].push({ question, canonicalIndex });
  });

  const result: OrderedQuestionItem[] = [];
  let sectionNum = 0;

  for (const key of SECTION_ORDER) {
    const group = byType[key];
    if (!group.length) continue;
    sectionNum += 1;
    const shuffled = shuffle(group);
    shuffled.forEach((entry, idxInSection) => {
      result.push({
        question: entry.question,
        canonicalIndex: entry.canonicalIndex,
        sectionKey: key,
        sectionNumber: sectionNum,
        sectionLabel: SECTION_LABELS[key],
        indexInSection: idxInSection,
        totalInSection: shuffled.length,
      });
    });
  }

  return result;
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

function svgIcon(name: 'help' | 'check' | 'x' | 'arrow-left' | 'arrow-right' | 'loader'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const addPath = (d: string) => {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  };
  const addCircle = (cx: string, cy: string, r: string) => {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', cx);
    c.setAttribute('cy', cy);
    c.setAttribute('r', r);
    svg.appendChild(c);
  };

  if (name === 'help') {
    addCircle('12', '12', '10');
    addPath('M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3');
    addPath('M12 17h.01');
  } else if (name === 'check') {
    addPath('M20 6 9 17l-5-5');
  } else if (name === 'x') {
    addPath('M18 6 6 18');
    addPath('m6 6 12 12');
  } else if (name === 'arrow-left') {
    addPath('m12 19-7-7 7-7');
    addPath('M19 12H5');
  } else if (name === 'arrow-right') {
    addPath('M5 12h14');
    addPath('m12 5 7 7-7 7');
  } else if (name === 'loader') {
    svg.classList.add('ac-spin');
    addPath('M21 12a9 9 0 1 1-6.219-8.56');
  }
  return svg;
}

function makeCardShell(iconName: 'help' | 'check' | 'x' | 'loader', iconTone = '') {
  const card = el('div', null, appRoot, 'ac-card');
  const row = el('div', null, card, 'ac-row');
  const iconWrap = el('span', null, row, `ac-icon${iconTone ? ` ${iconTone}` : ''}`);
  iconWrap.appendChild(svgIcon(iconName));
  const body = el('div', null, row, 'ac-body');
  return { card, iconWrap, body };
}

function page() {
  clearAutoAdvance();
  appRoot.textContent = '';
  window.scrollTo(0, 0);
}

function home() {
  page();
  const { body } = makeCardShell('help');

  const head = el('div', null, body, 'ac-head');
  const titleWrap = el('div', null, head, 'ac-title-wrap');
  el('h1', 'Kuis Kelas', titleWrap, 'ac-title');
  el('span', 'Mulai', head, 'ac-badge is-warn');

  el('p', 'Ketik minimal 2 huruf namamu, lalu pilih dari daftar.', body, 'ac-desc');

  const input = el('input', null, body, 'ac-input');
  input.type = 'search';
  input.placeholder = 'Cari nama anak (contoh: Adam)';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Nama anak');

  const status = el('div', '', body, 'ac-status-line');
  const results = el('div', null, body, 'ac-list');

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
            'Daftar nama siswa belum diisi oleh guru Eka Ari.',
            results,
            'ac-note',
          );
          return;
        }
        const matches = roster.filter((s) => s.nameLower.includes(q)).slice(0, 6);
        if (!matches.length) {
          el('div', 'Nama tidak ditemukan, coba huruf lain.', results, 'ac-note');
          return;
        }
        matches.forEach((student) => {
          const itemBtn = el('button', null, results, 'ac-list-btn');
          itemBtn.type = 'button';
          el('span', student.name, itemBtn);
          itemBtn.appendChild(svgIcon('arrow-right'));
          itemBtn.addEventListener('click', () => {
            void confirmName({ id: student.id, name: student.name });
          });
        });
      } catch {
        status.textContent = '';
        results.textContent = '';
        el(
          'div',
          'Belum bisa memuat daftar siswa dari Firebase. Periksa koneksi internet.',
          results,
          'ac-note is-err',
        );
      }
    }, 180);
  });
}

async function confirmName(student: StudentMatch) {
  page();
  const { body, iconWrap } = makeCardShell('loader');

  const head = el('div', null, body, 'ac-head');
  const titleWrap = el('div', null, head, 'ac-title-wrap');
  el('h1', `Mengerjakan sebagai ${student.name}?`, titleWrap, 'ac-title');
  const info = el('p', 'Menyiapkan soal…', body, 'ac-desc');

  let questions: FsQuizQuestion[] = [];
  try {
    questions = await fetchPublicQuestions();
  } catch {
    iconWrap.textContent = '';
    iconWrap.classList.add('is-no');
    iconWrap.appendChild(svgIcon('x'));
    info.remove();
    el('div', 'Gagal memuat soal dari Firebase. Periksa koneksi lalu coba lagi.', body, 'ac-note is-err');
    const actions = el('div', null, body, 'ac-actions');
    const retry = el('button', 'Coba lagi', actions, 'ac-btn ac-btn-primary');
    retry.type = 'button';
    retry.addEventListener('click', () => void confirmName(student));
    const back = el('button', 'Ganti nama', actions, 'ac-btn ac-btn-ghost');
    back.type = 'button';
    back.addEventListener('click', home);
    return;
  }

  iconWrap.textContent = '';
  iconWrap.appendChild(svgIcon('help'));
  info.remove();

  if (questions.length < 1) {
    el('div', 'Soal belum tersedia. Hubungi guru Eka Ari.', body, 'ac-note');
    const actions = el('div', null, body, 'ac-actions');
    const back = el('button', 'Kembali', actions, 'ac-btn ac-btn-primary');
    back.type = 'button';
    back.addEventListener('click', home);
    return;
  }

  const ordered = buildShuffledSections(questions);
  const sectionCounts = new Map<QuizQuestionType, number>();
  ordered.forEach((item) => {
    sectionCounts.set(item.sectionKey, (sectionCounts.get(item.sectionKey) ?? 0) + 1);
  });

  el(
    'p',
    `Total ${ordered.length} soal — diacak otomatis dan dikelompokkan per jenis soal.`,
    body,
    'ac-desc',
  );

  const secList = el('div', null, body, 'sec-list');
  let secIdx = 0;
  for (const key of SECTION_ORDER) {
    const count = sectionCounts.get(key);
    if (!count) continue;
    secIdx += 1;
    const row = el('div', null, secList, 'sec-item');
    el('span', `Bagian ${secIdx} · ${SECTION_LABELS[key]}`, row, 'sec-item-name');
    el('span', `${count} soal`, row, 'sec-item-count');
  }

  const answers = questions.map(() => -1);
  const essayTexts = questions.map(() => '');

  const actions = el('div', null, body, 'ac-actions');
  const startBtn = el('button', null, actions, 'ac-btn ac-btn-primary');
  startBtn.type = 'button';
  el('span', 'Mulai kuis', startBtn);
  startBtn.appendChild(svgIcon('arrow-right'));
  startBtn.addEventListener('click', () => {
    renderQuestion(student, questions, ordered, 0, answers, essayTexts);
  });

  const changeBtn = el('button', 'Ganti nama', actions, 'ac-btn ac-btn-ghost');
  changeBtn.type = 'button';
  changeBtn.addEventListener('click', home);
}

function renderQuestion(
  student: StudentMatch,
  canonicalQuestions: FsQuizQuestion[],
  ordered: OrderedQuestionItem[],
  step: number,
  answers: number[],
  essayTexts: string[],
) {
  page();
  const total = ordered.length;
  const item = ordered[step];
  const q = item.question;
  const isLast = step === total - 1;
  const isEssay = item.sectionKey === 'essay';
  const isTF = item.sectionKey === 'true_false';

  const { body, iconWrap } = makeCardShell('help');

  const head = el('div', null, body, 'ac-head');
  const titleWrap = el('div', null, head, 'ac-title-wrap ac-anim');

  const eyebrowClass =
    item.sectionKey === 'essay'
      ? 'ac-eyebrow is-essay'
      : item.sectionKey === 'true_false'
        ? 'ac-eyebrow is-tf'
        : 'ac-eyebrow is-mcq';
  const eyebrow = el('div', null, titleWrap, eyebrowClass);
  el('span', null, eyebrow, 'ac-eyebrow-dot');
  el(
    'span',
    `Bagian ${item.sectionNumber} · ${item.sectionLabel} (${item.indexInSection + 1}/${item.totalInSection})`,
    eyebrow,
  );

  el('h1', q.text, titleWrap, 'ac-title');
  el('span', `${step + 1}/${total}`, head, 'ac-counter');

  const contentWrap = el('div', null, body, 'ac-anim');
  const errorBox = el('div', null, body);
  let submitting = false;

  const footer = el('div', null, body, 'ac-footer');

  const prevBtn = el('button', null, footer, 'ac-btn ac-btn-ghost ac-btn-icon');
  prevBtn.type = 'button';
  prevBtn.setAttribute('aria-label', 'Soal sebelumnya');
  prevBtn.disabled = step === 0;
  prevBtn.appendChild(svgIcon('arrow-left'));
  prevBtn.addEventListener('click', () => {
    if (submitting || step === 0) return;
    renderQuestion(student, canonicalQuestions, ordered, step - 1, answers, essayTexts);
  });

  // Grouped progress dots matching ApprovalCard with subtle section dividers
  const dotsWrap = el('div', null, footer, 'ac-dots');
  const srDots = el('span', `Soal ${step + 1} dari ${total}`, dotsWrap, 'sr-only');
  void srDots;
  ordered.forEach((entry, idx) => {
    if (idx > 0 && ordered[idx - 1].sectionKey !== entry.sectionKey) {
      const sep = el('span', null, dotsWrap, 'ac-dot-sep');
      sep.setAttribute('aria-hidden', 'true');
    }
    const dot = el(
      'span',
      null,
      dotsWrap,
      `ac-dot${idx === step ? ' is-current' : idx < step ? ' is-done' : ''}`,
    );
    dot.setAttribute('aria-hidden', 'true');
  });

  const nextBtn = el(
    'button',
    null,
    footer,
    `ac-btn ac-btn-primary ac-ml-auto${isLast ? '' : ' ac-btn-icon'}`,
  );
  nextBtn.type = 'button';
  nextBtn.setAttribute('aria-label', isLast ? 'Kirim jawaban' : 'Soal berikutnya');
  const renderNextIcon = (loading: boolean) => {
    nextBtn.textContent = '';
    if (loading) {
      nextBtn.appendChild(svgIcon('loader'));
      return;
    }
    if (isLast) {
      el('span', 'Kirim', nextBtn);
    }
    nextBtn.appendChild(svgIcon('arrow-right'));
  };
  renderNextIcon(false);

  const isCurrentAnswered = (): boolean => {
    if (isEssay) return Boolean((essayTexts[item.canonicalIndex] ?? '').trim());
    return answers[item.canonicalIndex] >= 0;
  };
  nextBtn.disabled = !isCurrentAnswered();

  const controlNodes: (HTMLButtonElement | HTMLTextAreaElement)[] = [prevBtn, nextBtn];

  const setBusy = (busy: boolean) => {
    submitting = busy;
    controlNodes.forEach((n) => {
      n.disabled = busy;
    });
    renderNextIcon(busy);
    iconWrap.textContent = '';
    iconWrap.appendChild(svgIcon(busy ? 'loader' : 'help'));
  };

  const goNextOrSubmit = () => {
    if (submitting) return;
    if (!isCurrentAnswered()) {
      errorBox.textContent = '';
      el(
        'div',
        isEssay ? 'Tulis jawabanmu dulu sebelum lanjut.' : 'Pilih salah satu jawaban dulu.',
        errorBox,
        'ac-note is-err',
      );
      return;
    }
    if (!isLast) {
      renderQuestion(student, canonicalQuestions, ordered, step + 1, answers, essayTexts);
      return;
    }
    setBusy(true);
    errorBox.textContent = '';
    el('div', 'Menghitung & menyimpan nilai…', errorBox, 'ac-note');
    void submitQuiz(student, canonicalQuestions, ordered, answers, essayTexts, (msg) => {
      setBusy(false);
      nextBtn.disabled = !isCurrentAnswered();
      prevBtn.disabled = step === 0;
      errorBox.textContent = '';
      el('div', msg, errorBox, 'ac-note is-err');
    });
  };

  nextBtn.addEventListener('click', goNextOrSubmit);

  if (isEssay) {
    el('p', 'Tulis jawaban singkat dan jelas dengan kalimatmu sendiri.', contentWrap, 'ac-desc');
    const textarea = el('textarea', null, contentWrap, 'ac-textarea');
    textarea.placeholder = 'Tulis jawabanmu di sini…';
    textarea.maxLength = MAX_ESSAY_TEXT_LEN;
    textarea.value = essayTexts[item.canonicalIndex] ?? '';
    textarea.setAttribute('aria-label', 'Jawaban esai');
    textarea.addEventListener('input', () => {
      answers[item.canonicalIndex] = -1;
      essayTexts[item.canonicalIndex] = textarea.value;
      nextBtn.disabled = !textarea.value.trim();
      errorBox.textContent = '';
    });
    controlNodes.push(textarea);
  } else if (isTF) {
    el('p', 'Tentukan apakah pernyataan di atas benar atau salah.', contentWrap, 'ac-desc');
    const grid = el('div', null, contentWrap, 'ac-tf-grid');
    const tfBtns: HTMLButtonElement[] = [];
    (['Benar', 'Salah'] as const).forEach((label, optIdx) => {
      const b = el(
        'button',
        label,
        grid,
        `ac-tf-btn${answers[item.canonicalIndex] === optIdx ? ' is-picked' : ''}`,
      );
      b.type = 'button';
      b.addEventListener('click', () => {
        if (submitting) return;
        answers[item.canonicalIndex] = optIdx;
        essayTexts[item.canonicalIndex] = '';
        tfBtns.forEach((btnNode, i) => btnNode.classList.toggle('is-picked', i === optIdx));
        nextBtn.disabled = false;
        errorBox.textContent = '';
        if (!isLast) {
          clearAutoAdvance();
          autoAdvanceTimer = window.setTimeout(() => {
            renderQuestion(student, canonicalQuestions, ordered, step + 1, answers, essayTexts);
          }, 240);
        }
      });
      tfBtns.push(b);
      controlNodes.push(b);
    });
  } else {
    const optWrap = el('div', null, contentWrap, 'ac-options');
    optWrap.setAttribute('role', 'radiogroup');
    const optBtns: HTMLButtonElement[] = [];
    q.options.forEach((optText, optIdx) => {
      const picked = answers[item.canonicalIndex] === optIdx;
      const b = el('button', null, optWrap, `ac-opt${picked ? ' is-picked' : ''}`);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', picked ? 'true' : 'false');
      el('span', null, b, 'ac-radio');
      el('span', LETTERS[optIdx] ?? '', b, 'ac-opt-key');
      el('span', optText, b, 'ac-opt-label');
      b.addEventListener('click', () => {
        if (submitting) return;
        answers[item.canonicalIndex] = optIdx;
        essayTexts[item.canonicalIndex] = '';
        optBtns.forEach((btnNode, i) => {
          const active = i === optIdx;
          btnNode.classList.toggle('is-picked', active);
          btnNode.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        nextBtn.disabled = false;
        errorBox.textContent = '';
        if (!isLast) {
          clearAutoAdvance();
          autoAdvanceTimer = window.setTimeout(() => {
            renderQuestion(student, canonicalQuestions, ordered, step + 1, answers, essayTexts);
          }, 240);
        }
      });
      optBtns.push(b);
      controlNodes.push(b);
    });
  }
}

async function submitQuiz(
  student: StudentMatch,
  canonicalQuestions: FsQuizQuestion[],
  ordered: OrderedQuestionItem[],
  answers: number[],
  essayTexts: string[],
  onError: (msg: string) => void,
) {
  let correctCount = 0;
  let autoTotal = 0;
  let mcqCount = 0;
  let tfCount = 0;
  let essayCount = 0;

  const trimmedEssays = essayTexts.map((t) => t.trim());

  const review: ReviewItem[] = ordered.map((item, displayIdx) => {
    const q = item.question;
    const ci = item.canonicalIndex;
    if (item.sectionKey === 'essay') {
      essayCount += 1;
      return {
        displayNumber: displayIdx + 1,
        sectionKey: 'essay',
        sectionLabel: item.sectionLabel,
        text: q.text,
        selectedIndex: -1,
        correctIndex: 0,
        correctOption: '',
        isCorrect: false,
        essayAnswer: trimmedEssays[ci] ?? '',
      };
    }
    autoTotal += 1;
    if (item.sectionKey === 'true_false') tfCount += 1;
    else mcqCount += 1;

    const selectedIndex = answers[ci];
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;
    const correctOption =
      item.sectionKey === 'true_false'
        ? q.correctIndex === 1
          ? 'Salah'
          : 'Benar'
        : `${LETTERS[q.correctIndex]}. ${q.options[q.correctIndex] ?? ''}`;

    return {
      displayNumber: displayIdx + 1,
      sectionKey: item.sectionKey,
      sectionLabel: item.sectionLabel,
      text: q.text,
      selectedIndex,
      correctIndex: q.correctIndex,
      correctOption,
      isCorrect,
      essayAnswer: '',
    };
  });

  const totalQuestions = canonicalQuestions.length;
  const score = autoTotal > 0 ? Math.round((correctCount / autoTotal) * 100) : 0;

  try {
    await submitAttemptToFirestore({
      studentId: student.id,
      studentName: student.name,
      score,
      correctCount,
      totalQuestions,
      mcqTotal: autoTotal,
      essayCount,
      needsReview: essayCount > 0,
      answers,
      essayTexts: trimmedEssays,
    });
    const hint = recordLocalHint(student.id, score);
    renderResult(student, {
      studentName: student.name,
      score,
      correctCount,
      autoTotal,
      mcqCount,
      tfCount,
      essayCount,
      totalQuestions,
      officialScore: hint.officialScore,
      isOfficial: hint.isOfficial,
      attemptNumber: hint.attemptNumber,
      review,
    });
  } catch {
    onError('Gagal menyimpan nilai ke Firebase. Periksa koneksi internet lalu coba kirim lagi.');
  }
}

function renderResult(student: StudentMatch, result: SubmitResponse) {
  page();
  const { body } = makeCardShell('check', 'is-ok');

  const head = el('div', null, body, 'ac-head');
  const titleWrap = el('div', null, head, 'ac-title-wrap');
  el('h1', `Selesai, ${result.studentName}`, titleWrap, 'ac-title');
  el('span', 'Terkirim', head, 'ac-badge is-ok');

  const scoreRow = el('div', null, body, 'ac-score-row');
  if (result.autoTotal > 0) {
    el('div', String(result.score), scoreRow, 'ac-score');
    el(
      'div',
      result.essayCount > 0
        ? `Benar ${result.correctCount}/${result.autoTotal} (PG & B/S) · +${result.essayCount} esai menunggu guru`
        : `Benar ${result.correctCount} dari ${result.autoTotal} soal`,
      scoreRow,
      'ac-score-meta',
    );
  } else {
    el('div', 'OK', scoreRow, 'ac-score');
    el('div', `${result.essayCount} jawaban esai terkirim ke guru Eka Ari`, scoreRow, 'ac-score-meta');
  }

  el(
    'div',
    result.isOfficial
      ? result.essayCount > 0
        ? 'Jawaban pertama tersimpan ke backroom Eka Ari (esai menunggu pemeriksaan).'
        : 'Nilai percobaan pertama sudah tersimpan ke backroom Eka Ari.'
      : `Latihan ke-${result.attemptNumber} tersimpan. Nilai asli tetap dari percobaan pertama.`,
    body,
    result.isOfficial ? 'ac-note is-ok' : 'ac-note',
  );

  const summaryText =
    result.autoTotal > 0
      ? `Hasil Kuis Kelas — ${result.studentName}: Nilai ${result.officialScore} (benar ${result.correctCount}/${result.autoTotal}${result.essayCount > 0 ? `, +${result.essayCount} esai` : ''})`
      : `Hasil Kuis Kelas — ${result.studentName}: ${result.essayCount} soal esai terkirim`;

  const actions = el('div', null, body, 'ac-actions');
  const copyBtn = el('button', 'Salin hasil', actions, 'ac-btn ac-btn-primary');
  copyBtn.type = 'button';
  const doneBtn = el('button', 'Selesai', actions, 'ac-btn ac-btn-secondary');
  doneBtn.type = 'button';
  doneBtn.addEventListener('click', home);
  const retryBtn = el('button', 'Ulang latihan', actions, 'ac-btn ac-btn-ghost');
  retryBtn.type = 'button';
  retryBtn.addEventListener('click', () => void confirmName(student));

  const copyFeedback = el('div', '', body, 'ac-status-line');
  copyBtn.addEventListener('click', () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(summaryText).then(
        () => {
          copyFeedback.textContent = 'Hasil disalin — siap ditempel ke WhatsApp guru.';
        },
        () => {
          copyFeedback.textContent = summaryText;
        },
      );
    } else {
      copyFeedback.textContent = summaryText;
    }
  });

  // Review grouped cleanly by section
  for (const key of SECTION_ORDER) {
    const items = result.review.filter((r) => r.sectionKey === key);
    if (!items.length) continue;
    el('div', `${SECTION_LABELS[key]} (${items.length} soal)`, appRoot, 'ac-review-heading');
    items.forEach((item) => {
      const box = el('div', null, appRoot, 'ac-review-item');
      el('div', `${item.displayNumber}. ${item.text}`, box, 'ac-review-q');
      if (item.sectionKey === 'essay') {
        el('div', `Jawabanmu: ${item.essayAnswer}`, box, 'ac-review-ans');
        el('div', 'Menunggu pemeriksaan guru', box, 'ac-review-ans');
      } else {
        el(
          'div',
          item.isCorrect
            ? 'Benar'
            : `Salah · Jawaban benar: ${item.correctOption}`,
          box,
          `ac-review-ans ${item.isCorrect ? 'is-ok' : 'is-no'}`,
        );
      }
    });
  }
}

if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname);
}
home();
