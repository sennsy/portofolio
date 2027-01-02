import { Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  MAX_ANSWER_KEY_LEN,
  MAX_OPTION_LEN,
  MAX_QUESTIONS,
  MAX_QUESTION_TEXT_LEN,
  MAX_STUDENTS,
  addQuestionsBatchToFirestore,
  addStudentToFirestore,
  createQuestionInFirestore,
  deleteQuestionAndReorderInFirestore,
  deleteStudentFromFirestore,
  hasInitialQuizSeed,
  renameStudentInFirestore,
  replaceStudentsWithOfficialRoster,
  resetStudentAttemptsInFirestore,
  seedInitialQuizData,
  subscribeQuizAttempts,
  subscribeQuizQuestions,
  subscribeQuizStudents,
  updateQuestionInFirestore,
  type FsQuizAttempt,
  type FsQuizQuestion,
  type FsQuizStudent,
  type QuizQuestionType,
} from '../../lib/quizFirestore';
import { INITIAL_STUDENTS } from '../../quiz/seedData';
import { clearQuizSessionToken } from '../lib/quizDeploy';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

type ParentTab = 'nilai' | 'soal' | 'siswa';
type NilaiFilter = 'semua' | 'sudah' | 'belum';
type AiMode = 'auto' | 'mcq' | 'true_false' | 'essay';

interface AiDraftQuestion {
  type: QuizQuestionType;
  text: string;
  options: [string, string, string, string] | [string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}

interface ComputedStudentRow {
  id: string;
  name: string;
  attemptCount: number;
  officialScore?: number;
  officialAt?: string;
  hasEssay: boolean;
  mcqTotal: number;
  essayCount: number;
  history: (FsQuizAttempt & { attemptNumber: number; isOfficial: boolean })[];
}

export function EkaAriDashboard({ onSignedOut }: { onSignedOut: () => void }) {
  const [tab, setTab] = useState<ParentTab>('nilai');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [alreadySeeded, setAlreadySeeded] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [students, setStudents] = useState<FsQuizStudent[]>([]);
  const [questions, setQuestions] = useState<FsQuizQuestion[]>([]);
  const [attempts, setAttempts] = useState<FsQuizAttempt[]>([]);

  // Nilai tab
  const [filter, setFilter] = useState<NilaiFilter>('semua');
  const [nilaiSearch, setNilaiSearch] = useState('');
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [openEssayId, setOpenEssayId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

  // Soal tab — manual editor
  const [editingQ, setEditingQ] = useState<FsQuizQuestion | 'new' | null>(null);
  const [qType, setQType] = useState<QuizQuestionType>('mcq');
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qKey, setQKey] = useState<0 | 1 | 2 | 3>(0);
  const [qAnswerKey, setQAnswerKey] = useState('');
  const [confirmDelQ, setConfirmDelQ] = useState<string | null>(null);

  // Soal tab — AI assistant
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiMode, setAiMode] = useState<AiMode>('auto');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiDrafts, setAiDrafts] = useState<AiDraftQuestion[]>([]);

  // Siswa tab
  const [siswaSearch, setSiswaSearch] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [confirmDelS, setConfirmDelS] = useState<string | null>(null);
  const [confirmReplaceRoster, setConfirmReplaceRoster] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    let studentsReady = false;
    let questionsReady = false;
    let attemptsReady = false;
    const markReady = () => {
      if (studentsReady && questionsReady && attemptsReady) {
        setLoading(false);
      }
    };

    const handleSubError = (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Gagal tersambung ke Firebase.';
      if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
        setError('Akses Firebase ditolak. Periksa aturan firestore.rules.');
      } else {
        setError('Belum bisa memuat data dari Firebase. Periksa koneksi internet.');
      }
      setLoading(false);
    };

    const unsubStudents = subscribeQuizStudents((rows) => {
      setStudents(rows);
      studentsReady = true;
      markReady();
    }, handleSubError);

    const unsubQuestions = subscribeQuizQuestions((rows) => {
      setQuestions(rows);
      questionsReady = true;
      markReady();
    }, handleSubError);

    const unsubAttempts = subscribeQuizAttempts((rows) => {
      setAttempts(rows);
      attemptsReady = true;
      markReady();
    }, handleSubError);

    void hasInitialQuizSeed()
      .then((flag) => setAlreadySeeded(flag))
      .catch(() => setAlreadySeeded(true));

    return () => {
      unsubStudents();
      unsubQuestions();
      unsubAttempts();
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 3400);
    return () => window.clearTimeout(t);
  }, [notice]);

  const studentRows = useMemo<ComputedStudentRow[]>(() => {
    const byStudent = new Map<string, FsQuizAttempt[]>();
    for (const a of attempts) {
      const list = byStudent.get(a.studentId);
      if (list) list.push(a);
      else byStudent.set(a.studentId, [a]);
    }
    return students.map((s) => {
      const raw = byStudent.get(s.id) ?? [];
      const asc = raw.slice().sort((a, b) => a.createdAtMs - b.createdAtMs);
      const history = asc.map((item, idx) => ({
        ...item,
        attemptNumber: idx + 1,
        isOfficial: idx === 0,
      }));
      const first = history[0];
      return {
        id: s.id,
        name: s.name,
        attemptCount: history.length,
        officialScore: first?.score,
        officialAt: first?.createdAtLabel,
        hasEssay: Boolean(first && first.essayCount > 0),
        mcqTotal: first?.mcqTotal ?? 0,
        essayCount: first?.essayCount ?? 0,
        history,
      };
    });
  }, [students, attempts]);

  const hasPlaceholderRoster = useMemo(
    () => students.length > 0 && students.some((s) => /^siswa\s+\d+$/i.test(s.name)),
    [students],
  );

  const doneCount = studentRows.filter(
    (s) => s.attemptCount > 0 && typeof s.officialScore === 'number',
  ).length;
  const todoCount = Math.max(0, studentRows.length - doneCount);

  const filteredNilai = useMemo(() => {
    const q = nilaiSearch.trim().toLowerCase();
    return studentRows.filter((s) => {
      const isDone = s.attemptCount > 0 && typeof s.officialScore === 'number';
      if (filter === 'sudah' && !isDone) return false;
      if (filter === 'belum' && isDone) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [studentRows, filter, nilaiSearch]);

  const filteredSiswa = useMemo(() => {
    const q = siswaSearch.trim().toLowerCase();
    return students.filter((s) => !q || s.nameLower.includes(q));
  }, [students, siswaSearch]);

  const remainingSlots = Math.max(0, MAX_QUESTIONS - questions.length);

  const handleSeedInitial = async () => {
    setSeeding(true);
    setError('');
    try {
      await seedInitialQuizData();
      setAlreadySeeded(true);
      setNotice(`10 soal dan ${INITIAL_STUDENTS.length} siswa resmi berhasil ditambahkan ke Firebase.`);
    } catch {
      setError('Gagal mengisi data awal ke Firebase.');
    } finally {
      setSeeding(false);
    }
  };

  const handleReplaceRoster = async () => {
    setSaving(true);
    setError('');
    try {
      await replaceStudentsWithOfficialRoster(students.map((s) => s.id));
      setConfirmReplaceRoster(false);
      setNotice(`Daftar siswa diperbarui ke ${INITIAL_STUDENTS.length} nama resmi.`);
    } catch {
      setError('Gagal memperbarui daftar siswa di Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAi = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) {
      setAiError('Tuliskan perintah atau topik soal dulu.');
      return;
    }
    if (remainingSlots <= 0) {
      setAiError(`Jumlah soal sudah maksimal (${MAX_QUESTIONS} soal). Hapus soal lama dulu jika ingin menambah.`);
      return;
    }
    setAiBusy(true);
    setAiError('');
    try {
      const res = await fetch('/api/quiz/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: aiPrompt.trim(),
          mode: aiMode,
          maxAllowed: Math.min(5, remainingSlots),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        questions?: AiDraftQuestion[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.questions)) {
        setAiError(data.error || 'Gagal membuat soal dengan AI.');
        return;
      }
      setAiDrafts(data.questions);
    } catch {
      setAiError('Tidak bisa menghubungi asisten AI. Periksa koneksi lalu coba lagi.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveAiDrafts = async (items: AiDraftQuestion[]) => {
    if (!items.length) return;
    setSaving(true);
    setAiError('');
    setError('');
    try {
      const added = await addQuestionsBatchToFirestore(items, questions.length);
      setAiDrafts([]);
      setAiPrompt('');
      setNotice(`${added} soal dari AI ditambahkan dan langsung aktif di /quiz/.`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal menyimpan soal AI ke Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const openEditQuestion = (item: FsQuizQuestion | 'new') => {
    setEditingQ(item);
    setConfirmDelQ(null);
    if (item === 'new') {
      setQType('mcq');
      setQText('');
      setQOpts(['', '', '', '']);
      setQKey(0);
      setQAnswerKey('');
    } else {
      setQType(item.type === 'essay' ? 'essay' : item.type === 'true_false' ? 'true_false' : 'mcq');
      setQText(item.text);
      setQOpts(
        item.type === 'mcq' && item.options.length === 4
          ? ([...item.options] as [string, string, string, string])
          : ['', '', '', ''],
      );
      setQKey(item.type === 'true_false' ? (item.correctIndex === 1 ? 1 : 0) : item.correctIndex);
      setQAnswerKey(item.answerKey ?? '');
    }
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedText = qText.trim();
    if (!trimmedText) {
      setError('Mohon isi pertanyaan terlebih dahulu.');
      return;
    }
    if (trimmedText.length > MAX_QUESTION_TEXT_LEN) {
      setError(`Pertanyaan maksimal ${MAX_QUESTION_TEXT_LEN} karakter.`);
      return;
    }
    const trimmedOpts = qOpts.map((o) => o.trim()) as [string, string, string, string];
    if (qType === 'mcq') {
      if (trimmedOpts.some((o) => !o)) {
        setError('Mohon isi keempat jawaban A sampai D.');
        return;
      }
      if (trimmedOpts.some((o) => o.length > MAX_OPTION_LEN)) {
        setError(`Setiap pilihan jawaban maksimal ${MAX_OPTION_LEN} karakter.`);
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        order: editingQ === 'new' ? questions.length : (editingQ?.order ?? 0),
        type: qType,
        text: trimmedText,
        options:
          qType === 'essay'
            ? ([] as [])
            : qType === 'true_false'
              ? (['Benar', 'Salah'] as [string, string])
              : trimmedOpts,
        correctIndex:
          qType === 'essay'
            ? (0 as const)
            : qType === 'true_false'
              ? (qKey === 1 ? (1 as const) : (0 as const))
              : qKey,
        answerKey: qType === 'essay' ? qAnswerKey.trim().slice(0, MAX_ANSWER_KEY_LEN) : '',
      };

      if (editingQ === 'new') {
        if (questions.length >= MAX_QUESTIONS) {
          setError(`Maksimal ${MAX_QUESTIONS} soal.`);
          return;
        }
        await createQuestionInFirestore(payload);
        setNotice('Soal baru tersimpan dan langsung aktif di /quiz/.');
      } else if (editingQ) {
        await updateQuestionInFirestore(editingQ.id, payload);
        setNotice('Perubahan soal tersimpan dan langsung aktif di /quiz/.');
      }
      setEditingQ(null);
    } catch {
      setError('Gagal menyimpan soal ke Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    setSaving(true);
    setError('');
    try {
      const remaining = questions.filter((item) => item.id !== id);
      await deleteQuestionAndReorderInFirestore(id, remaining);
      setConfirmDelQ(null);
      setNotice('Soal dihapus dari Firebase.');
    } catch {
      setError('Gagal menghapus soal.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newStudentName.trim();
    if (!trimmed) {
      setError('Ketik nama anak dulu ya.');
      return;
    }
    if (students.length >= MAX_STUDENTS) {
      setError(`Maksimal ${MAX_STUDENTS} siswa.`);
      return;
    }
    if (students.some((s) => s.nameLower === trimmed.toLowerCase())) {
      setError('Nama anak itu sudah ada di daftar.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await addStudentToFirestore(trimmed);
      setNewStudentName('');
      setNotice('Nama anak ditambahkan dan langsung tampil di /quiz/.');
    } catch {
      setError('Gagal menambahkan nama anak ke Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameStudent = async (studentId: string) => {
    const trimmed = renameVal.trim();
    if (!trimmed) {
      setError('Nama tidak boleh kosong.');
      return;
    }
    if (students.some((s) => s.id !== studentId && s.nameLower === trimmed.toLowerCase())) {
      setError('Nama itu sudah dipakai anak lain.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await renameStudentInFirestore(studentId, trimmed);
      setRenamingId(null);
      setNotice('Nama diganti. Nilainya tetap aman.');
    } catch {
      setError('Gagal mengganti nama siswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setSaving(true);
    setError('');
    try {
      await deleteStudentFromFirestore(studentId);
      setConfirmDelS(null);
      setNotice('Nama anak dihapus dari Firebase.');
    } catch {
      setError('Gagal menghapus nama anak.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetStudent = async (row: ComputedStudentRow) => {
    setSaving(true);
    setError('');
    try {
      await resetStudentAttemptsInFirestore(row.history.map((h) => h.id));
      setConfirmResetId(null);
      setOpenHistoryId(null);
      setOpenEssayId(null);
      setNotice(`Nilai ${row.name} berhasil direset.`);
    } catch {
      setError('Gagal mereset nilai siswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    clearQuizSessionToken();
    onSignedOut();
  };

  const showSeedCard = !loading && !alreadySeeded && students.length === 0 && questions.length === 0;

  return (
    <div className="min-h-screen bg-[#f5f5f7] pb-28 text-[17px] leading-[1.45] text-[#1d1d1f] dark:bg-black dark:text-[#f5f5f7]">
      <header className="sticky top-0 z-20 border-b border-[#d8d8dd] bg-[#f5f5f7]/95 px-4 py-3 backdrop-blur-md dark:border-[#2c2c2e] dark:bg-black/95">
        <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
          <div>
            <div className="text-[19px] font-bold leading-tight">Halo, Eka Ari</div>
            <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
              Kuis Kelas · Tersambung Firebase
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="min-h-[44px] rounded-[12px] border border-[#d8d8dd] bg-white px-4 text-[15px] font-semibold text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[480px] px-4 pt-4">
        {showSeedCard && (
          <div className="mb-3 rounded-[16px] border border-[#0066cc]/30 bg-[#eaf2fd] p-4 dark:bg-[#0066cc]/15">
            <div className="text-[16px] font-bold text-[#004999] dark:text-[#99c8ff]">
              Database Firebase masih kosong
            </div>
            <div className="mt-1 text-[14px] text-[#004999]/90 dark:text-[#99c8ff]/90">
              Ketuk sekali untuk mengisi 10 soal awal dan {INITIAL_STUDENTS.length} daftar siswa resmi kelas.
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedInitial()}
              className="mt-3 min-h-[48px] w-full rounded-[12px] bg-[#0066cc] text-[16px] font-semibold text-white disabled:opacity-60"
            >
              {seeding ? 'Mengisi Firebase…' : `Isi Data Awal (10 Soal & ${INITIAL_STUDENTS.length} Siswa)`}
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-3 rounded-[14px] bg-[#eaf6ed] px-4 py-3 text-[15px] font-semibold text-[#1b7f37] dark:bg-[#1b7f37]/20 dark:text-[#4cd471]">
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-3 rounded-[14px] bg-[#fdecec] px-4 py-3 text-[15px] font-medium text-[#c62828] dark:bg-[#c62828]/20 dark:text-[#ff6b61]"
          >
            <div>{error}</div>
          </div>
        )}

        {loading ? (
          <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-8 text-center text-[16px] text-[#65656a] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#a1a1a6]">
            Sedang memuat data dari Firebase…
          </div>
        ) : tab === 'nilai' ? (
          <section className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
                <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">Sudah mengerjakan</div>
                <div className="mt-1 text-[30px] font-bold leading-none text-[#1b7f37] dark:text-[#4cd471]">
                  {doneCount}
                </div>
                <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                  dari {studentRows.length} anak
                </div>
              </div>
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
                <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">Belum mengerjakan</div>
                <div className="mt-1 text-[30px] font-bold leading-none text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {todoCount}
                </div>
                <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">anak</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([
                ['semua', 'Semua'],
                ['sudah', 'Sudah'],
                ['belum', 'Belum'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`min-h-[48px] rounded-[12px] border text-[16px] font-semibold transition ${
                    filter === key
                      ? 'border-[#0066cc] bg-[#0066cc] text-white'
                      : 'border-[#d8d8dd] bg-white text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={nilaiSearch}
              onChange={(e) => setNilaiSearch(e.target.value)}
              placeholder="Cari nama anak"
              aria-label="Cari nama anak"
              className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-white px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
            />

            {filteredNilai.length === 0 ? (
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-6 text-center text-[16px] text-[#65656a] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#a1a1a6]">
                Tidak ada nama yang cocok.
              </div>
            ) : (
              filteredNilai.map((s) => {
                const isDone = s.attemptCount > 0 && typeof s.officialScore === 'number';
                const hasRetakes = s.attemptCount > 1;
                const historyOpen = openHistoryId === s.id;
                const essayOpen = openEssayId === s.id;
                const firstAttempt = s.history[0];

                return (
                  <div
                    key={s.id}
                    className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-[19px] font-bold leading-snug">{s.name}</div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded-full px-3 py-0.5 text-[14px] font-semibold ${
                              isDone
                                ? 'bg-[#eaf6ed] text-[#1b7f37] dark:bg-[#1b7f37]/20 dark:text-[#4cd471]'
                                : 'bg-[#efefef] text-[#65656a] dark:bg-[#2c2c2e] dark:text-[#a1a1a6]'
                            }`}
                          >
                            {isDone ? 'Sudah' : 'Belum'}
                          </span>
                          {s.hasEssay && (
                            <span className="inline-block rounded-full bg-[#fff3e0] px-2.5 py-0.5 text-[13px] font-semibold text-[#b25e09] dark:bg-[#b25e09]/25 dark:text-[#ffb74d]">
                              Ada Esai
                            </span>
                          )}
                        </div>
                        {isDone && s.officialAt && (
                          <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                            Selesai {s.officialAt}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        {isDone ? (
                          s.mcqTotal > 0 ? (
                            <>
                              <div className="text-[12px] font-medium text-[#65656a] dark:text-[#a1a1a6]">
                                {s.hasEssay ? 'Nilai PG' : 'Nilai Pertama'}
                              </div>
                              <div className="text-[36px] font-bold leading-none tabular-nums">
                                {s.officialScore}
                              </div>
                            </>
                          ) : (
                            <div className="text-[14px] font-semibold text-[#b25e09] dark:text-[#ffb74d]">
                              Cek Esai
                            </div>
                          )
                        ) : (
                          <div className="text-[15px] text-[#65656a] dark:text-[#a1a1a6]">—</div>
                        )}
                      </div>
                    </div>

                    {isDone && (
                      <div className="mt-3 space-y-2 border-t border-[#ececf0] pt-3 dark:border-[#2c2c2e]">
                        {s.hasEssay && firstAttempt && firstAttempt.essayTexts.length > 0 && (
                          <div>
                            <button
                              type="button"
                              onClick={() => setOpenEssayId(essayOpen ? null : s.id)}
                              className="text-[15px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
                            >
                              {essayOpen ? 'Tutup jawaban esai' : `Lihat ${s.essayCount} jawaban esai`}
                            </button>
                            {essayOpen && (
                              <div className="mt-2 space-y-2">
                                {firstAttempt.essayTexts.map((txt, idx) => {
                                  if (!txt) return null;
                                  const qMatch = questions[idx];
                                  return (
                                    <div
                                      key={idx}
                                      className="rounded-[12px] border border-[#ececf0] bg-[#f5f5f7] p-3 text-[14px] dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                                    >
                                      <div className="font-semibold">
                                        {idx + 1}. {qMatch?.text ?? 'Soal esai'}
                                      </div>
                                      <div className="mt-1">Jawaban: {txt}</div>
                                      {qMatch?.answerKey && (
                                        <div className="mt-1 text-[#1b7f37] dark:text-[#4cd471]">
                                          Pedoman: {qMatch.answerKey}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {hasRetakes && (
                          <div>
                            <button
                              type="button"
                              onClick={() => setOpenHistoryId(historyOpen ? null : s.id)}
                              className="text-[15px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
                            >
                              {historyOpen
                                ? 'Tutup riwayat latihan'
                                : `Lihat ${s.attemptCount - 1} latihan ulang (nilai asli tetap ${s.officialScore})`}
                            </button>
                            {historyOpen && (
                              <div className="mt-2 space-y-1 text-[15px] text-[#65656a] dark:text-[#a1a1a6]">
                                {s.history.map((a) => (
                                  <div key={a.id}>
                                    {a.isOfficial
                                      ? `Percobaan 1 (Nilai asli): ${a.score}`
                                      : `Ulang ke-${a.attemptNumber}: ${a.score}`}
                                    {a.createdAtLabel ? ` · ${a.createdAtLabel}` : ''}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {confirmResetId === s.id ? (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleResetStudent(s)}
                              className="min-h-[44px] rounded-[12px] bg-[#c62828] text-[15px] font-semibold text-white disabled:opacity-60"
                            >
                              Yakin reset?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetId(null)}
                              className="min-h-[44px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[15px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmResetId(s.id)}
                            className="text-[14px] font-semibold text-[#c62828] dark:text-[#ff6b61]"
                          >
                            Reset nilai anak ini
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        ) : tab === 'soal' ? (
          editingQ !== null ? (
            <form
              onSubmit={(e) => void handleSaveQuestion(e)}
              className="rounded-[18px] border border-[#d8d8dd] bg-white p-5 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
            >
              <h2 className="m-0 text-[22px] font-bold">
                {editingQ === 'new' ? 'Tambah Soal Baru' : 'Ubah Soal'}
              </h2>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {([
                  ['mcq', 'Pilihan Ganda'],
                  ['true_false', 'Benar / Salah'],
                  ['essay', 'Esai'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setQType(key);
                      if (key === 'true_false' && qKey > 1) setQKey(0);
                    }}
                    className={`min-h-[46px] rounded-[12px] border px-2 text-[14px] font-semibold ${
                      qType === key
                        ? 'border-[#0066cc] bg-[#0066cc] text-white'
                        : 'border-[#d8d8dd] bg-[#f5f5f7] text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label htmlFor="ea-q-text" className="mt-4 mb-1.5 block text-[15px] font-semibold">
                Tulis pertanyaan
              </label>
              <textarea
                id="ea-q-text"
                rows={2}
                maxLength={MAX_QUESTION_TEXT_LEN}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder={
                  qType === 'essay'
                    ? 'Contoh: Jelaskan apa itu fotosintesis.'
                    : qType === 'true_false'
                      ? 'Contoh: Matahari terbit dari arah timur.'
                      : 'Contoh: 5 + 7 = ?'
                }
                className="w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 py-3 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />

              {qType === 'mcq' ? (
                <>
                  <div className="mt-4 space-y-3">
                    {LETTERS.map((letter, idx) => (
                      <div key={letter}>
                        <label
                          htmlFor={`ea-opt-${letter}`}
                          className="mb-1 block text-[15px] font-semibold"
                        >
                          Jawaban {letter}
                        </label>
                        <input
                          id={`ea-opt-${letter}`}
                          type="text"
                          maxLength={MAX_OPTION_LEN}
                          value={qOpts[idx]}
                          onChange={(e) => {
                            const next = [...qOpts] as [string, string, string, string];
                            next[idx] = e.target.value;
                            setQOpts(next);
                          }}
                          placeholder={`Isi jawaban ${letter}`}
                          className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                        />
                      </div>
                    ))}
                  </div>

                  <label htmlFor="ea-q-key" className="mt-4 mb-1.5 block text-[15px] font-semibold">
                    Pilih jawaban yang benar
                  </label>
                  <select
                    id="ea-q-key"
                    value={qKey}
                    onChange={(e) => setQKey(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className="min-h-[52px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                  >
                    {LETTERS.map((letter, idx) => (
                      <option key={letter} value={idx}>
                        Jawaban benar: {letter}
                      </option>
                    ))}
                  </select>
                </>
              ) : qType === 'true_false' ? (
                <div className="mt-4">
                  <div className="mb-1.5 text-[15px] font-semibold">Pernyataan ini bernilai…</div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      [0, 'Benar'],
                      [1, 'Salah'],
                    ] as const).map(([idx, label]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setQKey(idx)}
                        className={`min-h-[50px] rounded-[12px] border text-[16px] font-semibold ${
                          qKey === idx
                            ? idx === 0
                              ? 'border-[#1b7f37] bg-[#1b7f37] text-white'
                              : 'border-[#c62828] bg-[#c62828] text-white'
                            : 'border-[#d8d8dd] bg-[#f5f5f7] text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <label htmlFor="ea-q-rubric" className="mt-4 mb-1.5 block text-[15px] font-semibold">
                    Pedoman / contoh jawaban benar (opsional)
                  </label>
                  <textarea
                    id="ea-q-rubric"
                    rows={3}
                    maxLength={MAX_ANSWER_KEY_LEN}
                    value={qAnswerKey}
                    onChange={(e) => setQAnswerKey(e.target.value)}
                    placeholder="Contoh: Proses tumbuhan membuat makanan dengan bantuan cahaya matahari."
                    className="w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 py-3 text-[16px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                  />
                </>
              )}

              <button
                type="submit"
                disabled={saving}
                className="mt-5 min-h-[54px] w-full rounded-[14px] bg-[#0066cc] text-[18px] font-semibold text-white disabled:opacity-60"
              >
                {saving ? 'Menyimpan…' : 'Simpan Soal'}
              </button>
              <button
                type="button"
                onClick={() => setEditingQ(null)}
                className="mt-2 min-h-[48px] w-full rounded-[14px] text-[16px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
              >
                Batal
              </button>
            </form>
          ) : (
            <section className="space-y-3">
              {/* Gemini AI Question Generator */}
              <form
                onSubmit={(e) => void handleGenerateAi(e)}
                className="rounded-[18px] border border-[#0066cc]/30 bg-white p-4 dark:border-[#4da3ff]/30 dark:bg-[#1c1c1e]"
              >
                <div className="flex items-center gap-2 text-[18px] font-bold">
                  <Sparkles size={19} className="text-[#0066cc] dark:text-[#4da3ff]" />
                  <span>Asisten AI Buat Soal</span>
                </div>
                <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                  Tulis perintah untuk membuat soal pilihan ganda atau esai otomatis. Sisa kuota: {remainingSlots} soal.
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {([
                    ['auto', 'Otomatis'],
                    ['mcq', 'PG'],
                    ['true_false', 'B / S'],
                    ['essay', 'Esai'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAiMode(key)}
                      className={`min-h-[40px] rounded-[10px] border text-[13px] font-semibold ${
                        aiMode === key
                          ? 'border-[#0066cc] bg-[#0066cc] text-white'
                          : 'border-[#d8d8dd] bg-[#f5f5f7] text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  maxLength={600}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Contoh: Buatkan 2 soal pilihan ganda dan 1 esai tentang pecahan kelas 4 SD"
                  aria-label="Perintah untuk asisten AI"
                  className="mt-3 w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-3.5 py-2.5 text-[15px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                />

                {aiError && (
                  <div
                    role="alert"
                    className="mt-2.5 rounded-[12px] bg-[#fdecec] px-3 py-2 text-[14px] font-medium text-[#c62828] dark:bg-[#c62828]/20 dark:text-[#ff6b61]"
                  >
                    {aiError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={aiBusy || remainingSlots <= 0}
                  className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#0066cc] text-[16px] font-semibold text-white disabled:opacity-60"
                >
                  <Sparkles size={17} />
                  {aiBusy ? 'Sedang membuat soal…' : 'Buat Soal dengan AI'}
                </button>

                {aiDrafts.length > 0 && (
                  <div className="mt-4 space-y-2.5 border-t border-[#ececf0] pt-3 dark:border-[#2c2c2e]">
                    <div className="text-[14px] font-bold">
                      Hasil AI ({aiDrafts.length} soal) — periksa sebelum ditambah:
                    </div>
                    {aiDrafts.map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] p-3 text-[14px] dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#0066cc] dark:bg-[#1c1c1e] dark:text-[#4da3ff]">
                            {d.type === 'essay'
                              ? 'Esai'
                              : d.type === 'true_false'
                                ? 'Benar / Salah'
                                : 'Pilihan Ganda'}
                          </span>
                          <button
                            type="button"
                            aria-label="Hapus draf soal"
                            onClick={() => setAiDrafts((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[#c62828] dark:text-[#ff6b61]"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="mt-1.5 font-semibold">{d.text}</div>
                        {d.type === 'mcq' ? (
                          <div className="mt-1 text-[#1b7f37] dark:text-[#4cd471]">
                            Benar: {LETTERS[d.correctIndex]}. {d.options[d.correctIndex]}
                          </div>
                        ) : d.type === 'true_false' ? (
                          <div className="mt-1 text-[#1b7f37] dark:text-[#4cd471]">
                            Jawaban: {d.correctIndex === 1 ? 'Salah' : 'Benar'}
                          </div>
                        ) : (
                          d.answerKey && (
                            <div className="mt-1 text-[#65656a] dark:text-[#a1a1a6]">
                              Pedoman: {d.answerKey}
                            </div>
                          )
                        )}
                      </div>
                    ))}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSaveAiDrafts(aiDrafts)}
                        className="min-h-[46px] rounded-[12px] bg-[#1b7f37] text-[15px] font-semibold text-white disabled:opacity-60"
                      >
                        {saving ? 'Menyimpan…' : 'Tambahkan Semua'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiDrafts([])}
                        className="min-h-[46px] rounded-[12px] border border-[#d8d8dd] bg-white text-[15px] font-semibold dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                      >
                        Buang
                      </button>
                    </div>
                  </div>
                )}
              </form>

              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
                <div className="text-[20px] font-bold">
                  {questions.length} / {MAX_QUESTIONS} soal aktif di Firebase
                </div>
                <div className="mt-1 text-[15px] text-[#65656a] dark:text-[#a1a1a6]">
                  Setiap perubahan langsung tampil di halaman /quiz/.
                </div>
                {questions.length < MAX_QUESTIONS && (
                  <button
                    type="button"
                    onClick={() => openEditQuestion('new')}
                    className="mt-3 min-h-[52px] w-full rounded-[14px] border border-[#0066cc] bg-white text-[17px] font-semibold text-[#0066cc] dark:border-[#4da3ff] dark:bg-[#1c1c1e] dark:text-[#4da3ff]"
                  >
                    + Tambah Soal Manual
                  </button>
                )}
              </div>

              {questions.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                        item.type === 'essay'
                          ? 'bg-[#fff3e0] text-[#b25e09] dark:bg-[#b25e09]/25 dark:text-[#ffb74d]'
                          : item.type === 'true_false'
                            ? 'bg-[#e8f5e9] text-[#1b7f37] dark:bg-[#1b7f37]/20 dark:text-[#4cd471]'
                            : 'bg-[#eaf2fd] text-[#0066cc] dark:bg-[#0066cc]/20 dark:text-[#4da3ff]'
                      }`}
                    >
                      {item.type === 'essay'
                        ? 'Esai'
                        : item.type === 'true_false'
                          ? 'Benar / Salah'
                          : 'Pilihan Ganda'}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[18px] font-semibold leading-snug">
                    {idx + 1}. {item.text}
                  </div>
                  {item.type === 'essay' ? (
                    item.answerKey && (
                      <div className="mt-2 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                        Pedoman: {item.answerKey}
                      </div>
                    )
                  ) : item.type === 'true_false' ? (
                    <div className="mt-2 text-[15px] text-[#1b7f37] dark:text-[#4cd471]">
                      Jawaban benar: {item.correctIndex === 1 ? 'Salah' : 'Benar'}
                    </div>
                  ) : (
                    <div className="mt-2 text-[15px] text-[#1b7f37] dark:text-[#4cd471]">
                      Jawaban benar: {LETTERS[item.correctIndex]}. {item.options[item.correctIndex]}
                    </div>
                  )}

                  {confirmDelQ === item.id ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteQuestion(item.id)}
                        className="min-h-[48px] rounded-[12px] bg-[#c62828] text-[16px] font-semibold text-white disabled:opacity-60"
                      >
                        Yakin hapus?
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelQ(null)}
                        className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[16px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openEditQuestion(item)}
                        className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[16px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelQ(item.id)}
                        className="min-h-[48px] rounded-[12px] border border-[#f2c6c6] bg-[#fdecec] text-[16px] font-semibold text-[#c62828] dark:border-[#c62828]/40 dark:bg-[#c62828]/20 dark:text-[#ff6b61]"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          )
        ) : (
          <section className="space-y-3">
            {hasPlaceholderRoster && (
              <div className="rounded-[18px] border border-[#0066cc]/30 bg-[#eaf2fd] p-4 dark:bg-[#0066cc]/15">
                <div className="text-[16px] font-bold text-[#004999] dark:text-[#99c8ff]">
                  Daftar 41 siswa resmi siap dipakai
                </div>
                <div className="mt-1 text-[14px] text-[#004999]/90 dark:text-[#99c8ff]/90">
                  Ganti daftar contoh (Siswa 01–40) dengan {INITIAL_STUDENTS.length} nama siswa dari absensi.
                </div>
                {confirmReplaceRoster ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleReplaceRoster()}
                      className="min-h-[48px] rounded-[12px] bg-[#0066cc] text-[15px] font-semibold text-white disabled:opacity-60"
                    >
                      {saving ? 'Memperbarui…' : 'Ya, Ganti'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReplaceRoster(false)}
                      className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-white text-[15px] font-semibold dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReplaceRoster(true)}
                    className="mt-3 min-h-[48px] w-full rounded-[12px] bg-[#0066cc] text-[16px] font-semibold text-white"
                  >
                    Pakai {INITIAL_STUDENTS.length} Nama Siswa Resmi
                  </button>
                )}
              </div>
            )}

            <form
              onSubmit={(e) => void handleAddStudent(e)}
              className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
            >
              <label htmlFor="ea-new-student" className="mb-1.5 block text-[16px] font-bold">
                Tambah nama anak
              </label>
              <input
                id="ea-new-student"
                type="text"
                maxLength={80}
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Ketik nama lengkap anak"
                className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />
              <button
                type="submit"
                disabled={saving}
                className="mt-3 min-h-[52px] w-full rounded-[14px] bg-[#0066cc] text-[17px] font-semibold text-white disabled:opacity-60"
              >
                {saving ? 'Menambahkan…' : 'Tambah'}
              </button>
            </form>

            <input
              type="search"
              value={siswaSearch}
              onChange={(e) => setSiswaSearch(e.target.value)}
              placeholder="Cari nama anak"
              aria-label="Cari nama anak"
              className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-white px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
            />

            <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
              Total: {students.length} anak
            </div>

            {filteredSiswa.map((s) => (
              <div
                key={s.id}
                className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
              >
                {renamingId === s.id ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      aria-label="Nama baru anak"
                      className="min-h-[50px] w-full rounded-[14px] border border-[#0066cc] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleRenameStudent(s.id)}
                        className="min-h-[48px] rounded-[12px] bg-[#0066cc] text-[16px] font-semibold text-white disabled:opacity-60"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[16px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-[19px] font-bold">{s.name}</div>
                    {confirmDelS === s.id ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDeleteStudent(s.id)}
                          className="min-h-[48px] rounded-[12px] bg-[#c62828] text-[16px] font-semibold text-white disabled:opacity-60"
                        >
                          Yakin hapus?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelS(null)}
                          className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[16px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelS(null);
                            setRenamingId(s.id);
                            setRenameVal(s.name);
                          }}
                          className="min-h-[48px] rounded-[12px] border border-[#d8d8dd] bg-[#f5f5f7] text-[16px] font-semibold dark:border-[#3a3a3c] dark:bg-[#2c2c2e]"
                        >
                          Ganti Nama
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelS(s.id)}
                          className="min-h-[48px] rounded-[12px] border border-[#f2c6c6] bg-[#fdecec] text-[16px] font-semibold text-[#c62828] dark:border-[#c62828]/40 dark:bg-[#c62828]/20 dark:text-[#ff6b61]"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </section>
        )}
      </main>

      <nav
        aria-label="Menu Kuis Kelas"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#d8d8dd] bg-white/95 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md dark:border-[#2c2c2e] dark:bg-[#1c1c1e]/95"
      >
        <div className="mx-auto grid max-w-[480px] grid-cols-3 gap-2">
          {([
            ['nilai', 'Nilai'],
            ['soal', 'Soal'],
            ['siswa', 'Siswa'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setEditingQ(null);
                setConfirmDelQ(null);
                setConfirmDelS(null);
                setConfirmResetId(null);
                setConfirmReplaceRoster(false);
                window.scrollTo(0, 0);
              }}
              className={`min-h-[52px] rounded-[14px] text-[17px] font-bold transition ${
                tab === key
                  ? 'bg-[#0066cc] text-white'
                  : 'bg-[#f5f5f7] text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
