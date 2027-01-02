import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Download, ExternalLink, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { exportCsv } from '../lib/data';
import {
  addQuizStudent,
  auth,
  deleteQuizQuestionWithKey,
  deleteQuizStudent,
  fetchQuizMeta,
  getUserQuizRole,
  listQuizQuestionsWithKeys,
  listQuizRoles,
  listQuizStudents,
  registerTeacherRole,
  renameQuizStudent,
  resetQuizStudentScore,
  saveQuizQuestionWithKey,
  seedInitialQuizDataOnce,
  signInAdminWithGoogle,
  signOutQuizAuth,
  type QuizMetaRecord,
  type QuizQuestionRecord,
  type QuizStudentRecord,
} from '../lib/firebase';
import { Card, CardTitle, ViewHead } from './Primitives';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizAdminTab({ onToast }: { onToast: (msg: string) => void }) {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [isAllowed, setIsAllowed] = useState(false);
  const [authError, setAuthError] = useState('');

  const [section, setSection] = useState<'scores' | 'questions' | 'students'>('scores');
  const [meta, setMeta] = useState<QuizMetaRecord>({ seeded: false, questionCount: 0 });
  const [students, setStudents] = useState<QuizStudentRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  // Question form
  const [editing, setEditing] = useState<QuizQuestionRecord | 'new' | null>(null);
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qKey, setQKey] = useState<0 | 1 | 2 | 3>(0);

  // Student form
  const [newName, setNewName] = useState('');

  // Teacher access form (Eka Ari)
  const [roles, setRoles] = useState<{ uid: string; role: string; displayName: string; email: string }[]>([]);
  const [teacherUid, setTeacherUid] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setIsAllowed(false);
        setAuthReady(true);
        return;
      }
      try {
        const role = await getUserQuizRole(user.uid, user.email, user.emailVerified);
        setIsAllowed(role === 'admin' || role === 'teacher');
        if (role !== 'admin' && role !== 'teacher') {
          setAuthError(`Akun ${user.email ?? ''} tidak memiliki akses admin Kuis Kelas.`);
        } else {
          setAuthError('');
        }
      } catch {
        setIsAllowed(false);
        setAuthError('Gagal memverifikasi peran Firebase.');
      } finally {
        setAuthReady(true);
      }
    });
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [m, s, q, r] = await Promise.all([
        fetchQuizMeta(),
        listQuizStudents(),
        listQuizQuestionsWithKeys(),
        listQuizRoles().catch(() => []),
      ]);
      setMeta(m);
      setStudents(s);
      setQuestions(q);
      setRoles(r);
    } catch {
      onToast('Gagal memuat data Firestore');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAllowed) void loadData();
  }, [isAllowed]);

  const handleGoogleConnect = async () => {
    setAuthError('');
    setBusy(true);
    try {
      await signInAdminWithGoogle();
    } catch {
      setAuthError('Login Google dibatalkan atau gagal.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedOnce = async () => {
    setBusy(true);
    try {
      await seedInitialQuizDataOnce();
      onToast('40 siswa dan 10 soal awal berhasil diisi');
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengisi data awal');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    exportCsv('kuis-kelas-rekap-nilai.csv', [
      ['Nama Siswa', 'Nilai Asli (Percobaan 1)', 'Total Percobaan', 'Tanggal Selesai'],
      ...students.map((s) => [
        s.name,
        typeof s.officialScore === 'number' && s.attemptCount > 0 ? String(s.officialScore) : 'Belum',
        String(s.attemptCount),
        s.officialAt || '-',
      ]),
    ]);
    onToast('Rekap CSV berhasil diunduh');
  };

  const openEditor = (item: QuizQuestionRecord | 'new') => {
    setEditing(item);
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

  const handleSaveQ = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const isNew = editing === 'new';
      await saveQuizQuestionWithKey({
        id: isNew ? undefined : editing?.id,
        order: isNew ? questions.length : editing?.order ?? 0,
        text: qText,
        options: qOpts,
        correctIndex: qKey,
        nextTotalCount: isNew ? questions.length + 1 : questions.length,
      });
      setEditing(null);
      onToast('Soal disimpan ke Firestore');
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan soal');
    } finally {
      setBusy(false);
    }
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await addQuizStudent(newName);
      setNewName('');
      onToast('Siswa ditambahkan');
      await loadData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menambah siswa');
    } finally {
      setBusy(false);
    }
  };

  const doneCount = students.filter((s) => s.attemptCount > 0 && typeof s.officialScore === 'number').length;

  return (
    <>
      <ViewHead title="Kuis Kelas" sub="Kelola nilai asli, 10 soal A–D, dan daftar siswa tersinkron Firestore." id="fy-h-quiz">
        <a
          href="/quiz/"
          target="_blank"
          rel="noopener noreferrer"
          className="fy-focus inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground no-underline hover:bg-[var(--fy-soft)]"
        >
          Buka /quiz <ExternalLink size={14} />
        </a>
        {isAllowed && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="fy-focus inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 px-4 text-[13.5px] font-semibold fy-primary"
          >
            <Download size={14} /> Unduh CSV
          </button>
        )}
      </ViewHead>

      {!authReady ? (
        <Card>
          <p className="text-[14px] text-muted-foreground">Memeriksa sesi Firebase…</p>
        </Card>
      ) : !isAllowed ? (
        <Card>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-[540px]">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                <ShieldCheck size={18} className="text-[var(--fy-mark)]" />
                Hubungkan Firebase Admin untuk akses data live
              </div>
              <p className="mt-1 text-[13.5px] text-muted-foreground">
                Dashboard Backroom Anda tetap seperti biasa. Karena Security Rules Firestore mengunci data nilai &amp; kunci jawaban secara ketat, hubungkan akun Google <strong>immszkyy@gmail.com</strong> saat ingin membaca atau mengubah data Kuis Kelas.
              </p>
              {authError && (
                <p className="mt-2 text-[13px] font-medium text-[var(--fy-rose)]">{authError}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleConnect}
                className="fy-focus h-11 cursor-pointer rounded-full border-0 px-5 text-[14px] font-semibold fy-primary disabled:opacity-60"
              >
                {busy ? 'Menghubungkan…' : 'Hubungkan Google'}
              </button>
              {fbUser && (
                <button
                  type="button"
                  onClick={() => void signOutQuizAuth()}
                  className="fy-focus h-11 cursor-pointer rounded-full border border-border bg-muted px-4 text-[13.5px] font-semibold text-foreground"
                >
                  Putuskan
                </button>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Card>
              <div className="text-[12.5px] font-medium text-muted-foreground">Total siswa</div>
              <div className="mt-1 text-[28px] font-bold">{students.length}</div>
            </Card>
            <Card>
              <div className="text-[12.5px] font-medium text-muted-foreground">Sudah mengerjakan</div>
              <div className="mt-1 text-[28px] font-bold text-[var(--fy-mark)]">{doneCount}</div>
            </Card>
            <Card>
              <div className="text-[12.5px] font-medium text-muted-foreground">Soal siap</div>
              <div className="mt-1 text-[28px] font-bold">{questions.length}/10</div>
            </Card>
            <Card>
              <div className="text-[12.5px] font-medium text-muted-foreground">Data awal</div>
              <div className="mt-1 text-[14px] font-semibold">
                {meta.seeded ? `Sudah diisi${meta.seededAt ? ` (${meta.seededAt})` : ''}` : 'Belum diisi'}
              </div>
              {!meta.seeded && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeedOnce}
                  className="fy-focus mt-2 h-8 cursor-pointer rounded-full border-0 px-3 text-[12px] font-semibold fy-primary"
                >
                  Isi Data Awal (1x)
                </button>
              )}
            </Card>
          </div>

          <Card>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <div className="text-[14px] font-semibold text-foreground">
                  Akses Eka Ari (tanpa buka Firestore Console)
                </div>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                  Setelah akun Eka Ari dibuat di Authentication → Users, cukup tempel <strong>User UID</strong>-nya di sini lalu simpan.
                </p>
                {roles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {roles.map((r) => (
                      <span
                        key={r.uid}
                        className="rounded-full bg-[var(--fy-soft)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--fy-text)]"
                      >
                        {r.displayName} ({r.role})
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    await registerTeacherRole(teacherUid, 'Eka Ari', teacherEmail);
                    setTeacherUid('');
                    setTeacherEmail('');
                    onToast('Akses Eka Ari berhasil diaktifkan');
                    await loadData();
                  } catch (err) {
                    onToast(err instanceof Error ? err.message : 'Gagal menyimpan akses Eka Ari');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  value={teacherUid}
                  onChange={(e) => setTeacherUid(e.target.value)}
                  placeholder="User UID Eka Ari"
                  className="h-9 w-full rounded-full border border-border bg-muted px-3.5 text-[13px] text-foreground outline-none sm:w-[210px]"
                />
                <input
                  type="email"
                  value={teacherEmail}
                  onChange={(e) => setTeacherEmail(e.target.value)}
                  placeholder="Email (opsional)"
                  className="h-9 w-full rounded-full border border-border bg-muted px-3.5 text-[13px] text-foreground outline-none sm:w-[170px]"
                />
                <button
                  type="submit"
                  disabled={busy || !teacherUid.trim()}
                  className="fy-focus h-9 cursor-pointer rounded-full border-0 px-4 text-[13px] font-semibold fy-primary disabled:opacity-50"
                >
                  Aktifkan
                </button>
              </form>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {([
                ['scores', 'Rekap Nilai'],
                ['questions', 'Kelola Soal'],
                ['students', 'Kelola Siswa'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSection(key);
                    setEditing(null);
                  }}
                  className={`fy-focus h-10 cursor-pointer rounded-full border px-4 text-[13.5px] font-semibold ${
                    section === key
                      ? 'border-transparent fy-primary'
                      : 'border-border bg-card text-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="text-[12.5px] text-muted-foreground">
              Terhubung: {fbUser?.email}{' '}
              <button
                type="button"
                onClick={() => void signOutQuizAuth()}
                className="ml-1 cursor-pointer border-0 bg-transparent font-semibold text-[var(--fy-text)] underline"
              >
                Keluar
              </button>
            </div>
          </div>

          {loading ? (
            <Card>
              <p className="text-[14px] text-muted-foreground">Memuat data Kuis Kelas…</p>
            </Card>
          ) : section === 'scores' ? (
            <Card>
              <CardTitle>Rekap Nilai Asli (Percobaan Pertama)</CardTitle>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-border text-[12px] uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 pr-3">Nama Siswa</th>
                      <th className="py-2 pr-3">Nilai Asli</th>
                      <th className="py-2 pr-3">Percobaan</th>
                      <th className="py-2 pr-3">Tanggal</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className="border-b border-border/60">
                        <td className="py-2.5 pr-3 font-medium">{s.name}</td>
                        <td className="py-2.5 pr-3 font-bold">
                          {s.attemptCount > 0 && typeof s.officialScore === 'number'
                            ? s.officialScore
                            : '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-muted-foreground">
                          {s.attemptCount === 0 ? 'Belum' : `${s.attemptCount}x`}
                        </td>
                        <td className="py-2.5 pr-3 text-muted-foreground">{s.officialAt || '-'}</td>
                        <td className="py-2.5 text-right">
                          {s.attemptCount > 0 && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                await resetQuizStudentScore(s.id);
                                onToast(`Nilai ${s.name} direset`);
                                await loadData();
                              }}
                              className="fy-focus inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-muted px-3 text-[12px] font-semibold text-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                            >
                              <RotateCcw size={12} /> Reset
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : section === 'questions' ? (
            editing !== null ? (
              <Card>
                <CardTitle>{editing === 'new' ? 'Soal Baru' : 'Ubah Soal'}</CardTitle>
                <form onSubmit={handleSaveQ} className="mt-3 grid gap-3">
                  <input
                    type="text"
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Pertanyaan"
                    className="h-11 rounded-xl border border-border bg-muted px-3.5 text-[14.5px] text-foreground outline-none"
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    {LETTERS.map((l, idx) => (
                      <input
                        key={l}
                        type="text"
                        value={qOpts[idx]}
                        onChange={(e) => {
                          const next = [...qOpts] as [string, string, string, string];
                          next[idx] = e.target.value;
                          setQOpts(next);
                        }}
                        placeholder={`Pilihan ${l}`}
                        className="h-11 rounded-xl border border-border bg-muted px-3.5 text-[14.5px] text-foreground outline-none"
                      />
                    ))}
                  </div>
                  <select
                    value={qKey}
                    onChange={(e) => setQKey(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className="h-11 rounded-xl border border-border bg-muted px-3.5 text-[14.5px] text-foreground outline-none"
                  >
                    {LETTERS.map((l, idx) => (
                      <option key={l} value={idx}>
                        Kunci jawaban: {l}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="fy-focus h-10 cursor-pointer rounded-full border-0 px-5 text-[13.5px] font-semibold fy-primary"
                    >
                      Simpan Soal
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="fy-focus h-10 cursor-pointer rounded-full border border-border bg-muted px-4 text-[13.5px] font-semibold text-foreground"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </Card>
            ) : (
              <Card>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Daftar Soal ({questions.length}/10)</CardTitle>
                  {questions.length < 10 && (
                    <button
                      type="button"
                      onClick={() => openEditor('new')}
                      className="fy-focus inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border-0 px-4 text-[13px] font-semibold fy-primary"
                    >
                      <Plus size={14} /> Tambah Soal
                    </button>
                  )}
                </div>
                <div className="mt-3 grid gap-2.5">
                  {questions.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/60 p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-semibold">
                          {idx + 1}. {item.text}
                        </div>
                        <div className="mt-0.5 text-[12.5px] text-muted-foreground">
                          Kunci: {LETTERS[item.correctIndex]} — {item.options[item.correctIndex]}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditor(item)}
                          className="fy-focus h-8 cursor-pointer rounded-full border border-border bg-card px-3 text-[12.5px] font-semibold text-foreground"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteQuizQuestionWithKey(
                              item.id,
                              questions.filter((q) => q.id !== item.id),
                            );
                            onToast('Soal dihapus');
                            await loadData();
                          }}
                          className="fy-focus inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-[12.5px] font-semibold text-[var(--fy-rose)]"
                        >
                          <Trash2 size={12} /> Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )
          ) : (
            <Card>
              <CardTitle>Daftar Siswa ({students.length})</CardTitle>
              <form onSubmit={handleAddStudent} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama siswa baru"
                  className="h-10 flex-1 rounded-full border border-border bg-muted px-4 text-[14px] text-foreground outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="fy-focus h-10 cursor-pointer rounded-full border-0 px-5 text-[13.5px] font-semibold fy-primary"
                >
                  Tambah Siswa
                </button>
              </form>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {students.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/60 px-3 py-2"
                  >
                    <input
                      type="text"
                      defaultValue={s.name}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val && val !== s.name) {
                          void renameQuizStudent(s.id, val).then(() => {
                            onToast('Nama siswa diperbarui');
                            return loadData();
                          });
                        }
                      }}
                      className="min-w-0 flex-1 border-0 bg-transparent text-[14px] font-medium text-foreground outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteQuizStudent(s.id);
                        onToast('Siswa dihapus');
                        await loadData();
                      }}
                      className="fy-focus grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-border bg-card text-[var(--fy-rose)]"
                      aria-label={`Hapus ${s.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </>
  );
}
