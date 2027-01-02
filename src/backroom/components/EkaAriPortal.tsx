import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  getUserQuizRole,
  listQuizQuestionsWithKeys,
  listQuizStudents,
  listStudentAttempts,
  addQuizStudent,
  deleteQuizQuestionWithKey,
  deleteQuizStudent,
  renameQuizStudent,
  saveQuizQuestionWithKey,
  signInTeacherWithEmail,
  signOutQuizAuth,
  type QuizAttemptRecord,
  type QuizQuestionRecord,
  type QuizStudentRecord,
} from '../lib/firebase';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

type ParentTab = 'nilai' | 'soal' | 'siswa';
type NilaiFilter = 'semua' | 'sudah' | 'belum';

function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : '';
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Email atau kata sandi belum cocok. Silakan coba lagi.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Format email kurang tepat. Periksa lagi ya.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  return 'Belum bisa masuk. Periksa internet lalu coba lagi.';
}

export function EkaAriLogin({
  onBack,
  onSuccess,
}: {
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Isi email dan kata sandi dulu ya.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const cred = await signInTeacherWithEmail(email, password);
      const role = await getUserQuizRole(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified,
      );
      if (role !== 'teacher' && role !== 'admin') {
        await signOutQuizAuth();
        setError('Akun ini belum didaftarkan untuk membuka Kuis Kelas.');
        setBusy(false);
        return;
      }
      onSuccess();
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-8 text-[#1d1d1f] dark:bg-black dark:text-[#f5f5f7]">
      <div className="mx-auto max-w-[420px]">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex min-h-[44px] items-center rounded-xl px-2 text-[16px] font-medium text-[#0066cc] dark:text-[#4da3ff]"
        >
          ← Kembali
        </button>

        <div className="rounded-[22px] border border-[#d8d8dd] bg-white p-6 shadow-sm dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
          <h1 className="m-0 text-[28px] font-bold tracking-[-0.02em]">Halo, Eka Ari</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-[#65656a] dark:text-[#a1a1a6]">
            Masuk pakai email dan kata sandi untuk melihat nilai anak, atur soal, dan nama siswa.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="ea-email" className="mb-1.5 block text-[15px] font-semibold">
                Email
              </label>
              <input
                id="ea-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="nama@email.com"
                disabled={busy}
                className="min-h-[52px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />
            </div>

            <div>
              <label htmlFor="ea-pass" className="mb-1.5 block text-[15px] font-semibold">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="ea-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Masukkan kata sandi"
                  disabled={busy}
                  className="min-h-[52px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 pr-28 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1.5 text-[14px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
                >
                  {showPass ? 'Sembunyi' : 'Lihat'}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[14px] bg-[#fdecec] px-4 py-3 text-[15px] font-medium text-[#c62828] dark:bg-[#c62828]/20 dark:text-[#ff6b61]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[54px] w-full rounded-[14px] bg-[#0066cc] text-[18px] font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? 'Sebentar ya…' : 'Masuk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function EkaAriDashboard({ onSignedOut }: { onSignedOut: () => void }) {
  const [tab, setTab] = useState<ParentTab>('nilai');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [students, setStudents] = useState<QuizStudentRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [attemptsByStudent, setAttemptsByStudent] = useState<Record<string, QuizAttemptRecord[]>>({});

  // Nilai tab states
  const [filter, setFilter] = useState<NilaiFilter>('semua');
  const [nilaiSearch, setNilaiSearch] = useState('');
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);

  // Soal tab states
  const [editingQ, setEditingQ] = useState<QuizQuestionRecord | 'new' | null>(null);
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qKey, setQKey] = useState<0 | 1 | 2 | 3>(0);
  const [confirmDelQ, setConfirmDelQ] = useState<string | null>(null);
  const [savingQ, setSavingQ] = useState(false);

  // Siswa tab states
  const [siswaSearch, setSiswaSearch] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [confirmDelS, setConfirmDelS] = useState<string | null>(null);
  const [savingS, setSavingS] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [sList, qList] = await Promise.all([
        listQuizStudents(),
        listQuizQuestionsWithKeys(),
      ]);
      setStudents(sList);
      setQuestions(qList);
    } catch {
      setError('Data belum berhasil dimuat. Periksa internet lalu ketuk Muat ulang.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(t);
  }, [notice]);

  const doneCount = students.filter((s) => s.attemptCount > 0 && typeof s.officialScore === 'number').length;
  const todoCount = Math.max(0, students.length - doneCount);

  const filteredNilai = useMemo(() => {
    const q = nilaiSearch.trim().toLowerCase();
    return students.filter((s) => {
      const isDone = s.attemptCount > 0 && typeof s.officialScore === 'number';
      if (filter === 'sudah' && !isDone) return false;
      if (filter === 'belum' && isDone) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, filter, nilaiSearch]);

  const filteredSiswa = useMemo(() => {
    const q = siswaSearch.trim().toLowerCase();
    return students.filter((s) => !q || s.name.toLowerCase().includes(q));
  }, [students, siswaSearch]);

  const toggleHistory = async (studentId: string) => {
    if (openHistoryId === studentId) {
      setOpenHistoryId(null);
      return;
    }
    setOpenHistoryId(studentId);
    if (!attemptsByStudent[studentId]) {
      try {
        const list = await listStudentAttempts(studentId);
        setAttemptsByStudent((prev) => ({ ...prev, [studentId]: list }));
      } catch {
        setNotice('Belum bisa membuka riwayat ulang.');
      }
    }
  };

  const openEditQuestion = (item: QuizQuestionRecord | 'new') => {
    setEditingQ(item);
    setConfirmDelQ(null);
    if (item === 'new') {
      setQText('');
      setQOpts(['', '', '', '']);
      setQKey(0);
    } else {
      setQText(item.text);
      setQOpts([...item.options] as [string, string, string, string]);
      setQKey(item.correctIndex);
    }
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || qOpts.some((o) => !o.trim())) {
      setError('Mohon isi pertanyaan dan keempat jawaban A sampai D.');
      return;
    }
    setSavingQ(true);
    setError('');
    try {
      const isNew = editingQ === 'new';
      await saveQuizQuestionWithKey({
        id: isNew ? undefined : editingQ?.id,
        order: isNew ? questions.length : editingQ?.order ?? 0,
        text: qText,
        options: qOpts,
        correctIndex: qKey,
        nextTotalCount: isNew ? questions.length + 1 : questions.length,
      });
      setEditingQ(null);
      setNotice('Soal berhasil disimpan.');
      await loadAll();
    } catch {
      setError('Soal belum tersimpan. Coba lagi sebentar.');
    } finally {
      setSavingQ(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    setSavingQ(true);
    setError('');
    try {
      const remaining = questions.filter((item) => item.id !== id);
      await deleteQuizQuestionWithKey(id, remaining);
      setConfirmDelQ(null);
      setNotice('Soal sudah dihapus.');
      await loadAll();
    } catch {
      setError('Gagal menghapus soal.');
    } finally {
      setSavingQ(false);
    }
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newStudentName.trim();
    if (!trimmed) {
      setError('Ketik nama anak dulu ya.');
      return;
    }
    if (students.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Nama anak itu sudah ada di daftar.');
      return;
    }
    setSavingS(true);
    setError('');
    try {
      await addQuizStudent(trimmed);
      setNewStudentName('');
      setNotice('Nama anak berhasil ditambahkan.');
      await loadAll();
    } catch {
      setError('Belum berhasil menambah nama anak.');
    } finally {
      setSavingS(false);
    }
  };

  const handleRenameStudent = async (studentId: string) => {
    const trimmed = renameVal.trim();
    if (!trimmed) {
      setError('Nama tidak boleh kosong.');
      return;
    }
    if (students.some((s) => s.id !== studentId && s.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Nama itu sudah dipakai anak lain.');
      return;
    }
    setSavingS(true);
    setError('');
    try {
      await renameQuizStudent(studentId, trimmed);
      setRenamingId(null);
      setNotice('Nama berhasil diganti. Nilainya tetap aman.');
      await loadAll();
    } catch {
      setError('Gagal mengganti nama.');
    } finally {
      setSavingS(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setSavingS(true);
    setError('');
    try {
      await deleteQuizStudent(studentId);
      setConfirmDelS(null);
      setNotice('Nama anak sudah dihapus.');
      await loadAll();
    } catch {
      setError('Gagal menghapus nama anak.');
    } finally {
      setSavingS(false);
    }
  };

  const handleSignOut = async () => {
    await signOutQuizAuth();
    onSignedOut();
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] pb-28 text-[17px] leading-[1.45] text-[#1d1d1f] dark:bg-black dark:text-[#f5f5f7]">
      {/* Simple Sticky Header */}
      <header className="sticky top-0 z-20 border-b border-[#d8d8dd] bg-[#f5f5f7]/95 px-4 py-3 backdrop-blur-md dark:border-[#2c2c2e] dark:bg-black/95">
        <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
          <div>
            <div className="text-[19px] font-bold leading-tight">Halo, Eka Ari</div>
            <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">Kuis Kelas</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] rounded-[12px] border border-[#d8d8dd] bg-white px-4 text-[15px] font-semibold text-[#1d1d1f] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[480px] px-4 pt-4">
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
            <button
              type="button"
              onClick={() => void loadAll()}
              className="mt-2 font-semibold underline"
            >
              Muat ulang
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-8 text-center text-[16px] text-[#65656a] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#a1a1a6]">
            Sedang memuat data…
          </div>
        ) : tab === 'nilai' ? (
          <section className="space-y-3">
            {/* Summary Card */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
                <div className="text-[14px] text-[#65656a] dark:text-[#a1a1a6]">Sudah mengerjakan</div>
                <div className="mt-1 text-[30px] font-bold leading-none text-[#1b7f37] dark:text-[#4cd471]">
                  {doneCount}
                </div>
                <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                  dari {students.length} anak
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

            {/* 3 Big Filter Buttons */}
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

            {/* Search */}
            <input
              type="search"
              value={nilaiSearch}
              onChange={(e) => setNilaiSearch(e.target.value)}
              placeholder="Cari nama anak"
              aria-label="Cari nama anak"
              className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-white px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
            />

            {/* Student Cards */}
            {filteredNilai.length === 0 ? (
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-6 text-center text-[16px] text-[#65656a] dark:border-[#3a3a3c] dark:bg-[#1c1c1e] dark:text-[#a1a1a6]">
                Tidak ada nama yang cocok.
              </div>
            ) : (
              filteredNilai.map((s) => {
                const isDone = s.attemptCount > 0 && typeof s.officialScore === 'number';
                const hasRetakes = s.attemptCount > 1;
                const historyOpen = openHistoryId === s.id;
                const hist = attemptsByStudent[s.id];

                return (
                  <div
                    key={s.id}
                    className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-[19px] font-bold leading-snug">{s.name}</div>
                        <span
                          className={`mt-1.5 inline-block rounded-full px-3 py-0.5 text-[14px] font-semibold ${
                            isDone
                              ? 'bg-[#eaf6ed] text-[#1b7f37] dark:bg-[#1b7f37]/20 dark:text-[#4cd471]'
                              : 'bg-[#efefef] text-[#65656a] dark:bg-[#2c2c2e] dark:text-[#a1a1a6]'
                          }`}
                        >
                          {isDone ? 'Sudah' : 'Belum'}
                        </span>
                        {isDone && s.officialAt && (
                          <div className="mt-1 text-[14px] text-[#65656a] dark:text-[#a1a1a6]">
                            Selesai {s.officialAt}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        {isDone ? (
                          <>
                            <div className="text-[12px] font-medium text-[#65656a] dark:text-[#a1a1a6]">
                              Nilai Pertama
                            </div>
                            <div className="text-[36px] font-bold leading-none tabular-nums">
                              {s.officialScore}
                            </div>
                          </>
                        ) : (
                          <div className="text-[15px] text-[#65656a] dark:text-[#a1a1a6]">—</div>
                        )}
                      </div>
                    </div>

                    {hasRetakes && (
                      <div className="mt-3 border-t border-[#ececf0] pt-3 dark:border-[#2c2c2e]">
                        <button
                          type="button"
                          onClick={() => void toggleHistory(s.id)}
                          className="text-[15px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
                        >
                          {historyOpen
                            ? 'Tutup riwayat latihan'
                            : `Lihat ${s.attemptCount - 1} latihan ulang (nilai asli tetap ${s.officialScore})`}
                        </button>
                        {historyOpen && (
                          <div className="mt-2 space-y-1 text-[15px] text-[#65656a] dark:text-[#a1a1a6]">
                            {!hist ? (
                              <div>Memuat…</div>
                            ) : (
                              hist.map((a) => (
                                <div key={a.id}>
                                  {a.isOfficial
                                    ? `Percobaan 1 (Nilai asli): ${a.score}`
                                    : `Ulang ke-${a.attemptNumber}: ${a.score}`}
                                  {a.createdAt ? ` · ${a.createdAt}` : ''}
                                </div>
                              ))
                            )}
                          </div>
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
              onSubmit={handleSaveQuestion}
              className="rounded-[18px] border border-[#d8d8dd] bg-white p-5 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
            >
              <h2 className="m-0 text-[22px] font-bold">
                {editingQ === 'new' ? 'Tambah Soal Baru' : 'Ubah Soal'}
              </h2>

              <label htmlFor="ea-q-text" className="mt-4 mb-1.5 block text-[15px] font-semibold">
                Tulis pertanyaan
              </label>
              <textarea
                id="ea-q-text"
                rows={2}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Contoh: 5 + 7 = ?"
                className="w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 py-3 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />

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

              <button
                type="submit"
                disabled={savingQ}
                className="mt-5 min-h-[54px] w-full rounded-[14px] bg-[#0066cc] text-[18px] font-semibold text-white disabled:opacity-60"
              >
                {savingQ ? 'Menyimpan…' : 'Simpan Soal'}
              </button>
              <button
                type="button"
                disabled={savingQ}
                onClick={() => setEditingQ(null)}
                className="mt-2 min-h-[48px] w-full rounded-[14px] text-[16px] font-semibold text-[#0066cc] dark:text-[#4da3ff]"
              >
                Batal
              </button>
            </form>
          ) : (
            <section className="space-y-3">
              <div className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]">
                <div className="text-[20px] font-bold">{questions.length} / 10 soal siap</div>
                <div className="mt-1 text-[15px] text-[#65656a] dark:text-[#a1a1a6]">
                  Lengkapi 10 soal agar kuis bisa dibuka orang tua.
                </div>
                {questions.length < 10 && (
                  <button
                    type="button"
                    onClick={() => openEditQuestion('new')}
                    className="mt-3 min-h-[52px] w-full rounded-[14px] bg-[#0066cc] text-[17px] font-semibold text-white"
                  >
                    + Tambah Soal
                  </button>
                )}
              </div>

              {questions.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
                >
                  <div className="text-[18px] font-semibold leading-snug">
                    {idx + 1}. {item.text}
                  </div>
                  <div className="mt-2 text-[15px] text-[#1b7f37] dark:text-[#4cd471]">
                    Jawaban benar: {LETTERS[item.correctIndex]}. {item.options[item.correctIndex]}
                  </div>

                  {confirmDelQ === item.id ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={savingQ}
                        onClick={() => void handleDeleteQuestion(item.id)}
                        className="min-h-[48px] rounded-[12px] bg-[#c62828] text-[16px] font-semibold text-white"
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
            <form
              onSubmit={handleAddStudent}
              className="rounded-[18px] border border-[#d8d8dd] bg-white p-4 dark:border-[#3a3a3c] dark:bg-[#1c1c1e]"
            >
              <label htmlFor="ea-new-student" className="mb-1.5 block text-[16px] font-bold">
                Tambah nama anak
              </label>
              <input
                id="ea-new-student"
                type="text"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Ketik nama lengkap anak"
                className="min-h-[50px] w-full rounded-[14px] border border-[#d8d8dd] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#3a3a3c] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />
              <button
                type="submit"
                disabled={savingS}
                className="mt-3 min-h-[52px] w-full rounded-[14px] bg-[#0066cc] text-[17px] font-semibold text-white disabled:opacity-60"
              >
                Tambah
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
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      aria-label="Nama baru anak"
                      className="min-h-[50px] w-full rounded-[14px] border border-[#0066cc] bg-[#f5f5f7] px-4 text-[17px] text-[#1d1d1f] outline-none dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={savingS}
                        onClick={() => void handleRenameStudent(s.id)}
                        className="min-h-[48px] rounded-[12px] bg-[#0066cc] text-[16px] font-semibold text-white"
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
                          disabled={savingS}
                          onClick={() => void handleDeleteStudent(s.id)}
                          className="min-h-[48px] rounded-[12px] bg-[#c62828] text-[16px] font-semibold text-white"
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

      {/* Bottom 3-Tab Thumb-Friendly Navigation */}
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
