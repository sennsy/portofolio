import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  Plus,
  Rocket,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { exportCsv } from '../lib/data';
import {
  deployQuizChanges,
  downloadQuizStateJson,
  fetchQuizAdminData,
  parseUploadedQuizJson,
  resetStudentScore,
  saveLocalQuizState,
  type QuizAttemptRecord,
  type QuizQuestionRecord,
  type QuizStudentRecord,
} from '../lib/quizDeploy';
import { Card, CardTitle, ViewHead } from './Primitives';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizAdminTab({ onToast }: { onToast: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [githubReady, setGithubReady] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');

  const [section, setSection] = useState<'scores' | 'questions' | 'students'>('scores');
  const [students, setStudents] = useState<QuizStudentRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [attempts, setAttempts] = useState<Record<string, QuizAttemptRecord[]>>({});

  // Question form
  const [editing, setEditing] = useState<QuizQuestionRecord | 'new' | null>(null);
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qKey, setQKey] = useState<0 | 1 | 2 | 3>(0);

  // Student form
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchQuizAdminData();
      setGithubReady(data.githubReady);
      setUpdatedAt(data.updatedAt);
      setStudents(data.students);
      setQuestions(data.questions);
      setAttempts(data.attempts);
      setDirty(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memuat data kuis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const syncLocalDraft = (nextStudents: QuizStudentRecord[], nextQuestions: QuizQuestionRecord[]) => {
    setStudents(nextStudents);
    setQuestions(nextQuestions);
    setDirty(true);
    saveLocalQuizState({
      version: 1,
      updatedAt: new Date().toISOString(),
      students: nextStudents,
      questions: nextQuestions,
      attempts,
    });
  };

  const handlePrimaryAction = async () => {
    if (!githubReady) {
      downloadQuizStateJson({
        version: 1,
        updatedAt,
        students,
        questions,
        attempts,
      });
      setDirty(false);
      onToast('quiz-state.json diunduh — ganti data/quiz-state.json lalu deploy');
      return;
    }

    setDeploying(true);
    try {
      const res = await deployQuizChanges({ students, questions });
      if (res.ok) {
        setDirty(false);
        setUpdatedAt(res.updatedAt);
        onToast(res.message);
      } else {
        onToast(res.error);
      }
    } finally {
      setDeploying(false);
    }
  };

  const handleUploadJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text().catch(() => '');
    const parsed = parseUploadedQuizJson(text);
    if (!parsed.ok) {
      onToast(parsed.error);
      return;
    }
    setStudents(parsed.state.students);
    setQuestions(parsed.state.questions);
    setAttempts(parsed.state.attempts);
    setDirty(true);
    saveLocalQuizState(parsed.state);
    onToast(`File dimuat: ${parsed.state.students.length} siswa & ${parsed.state.questions.length} soal`);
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

  const handleSaveQ = (e: FormEvent) => {
    e.preventDefault();
    const trimmedText = qText.trim();
    const trimmedOpts = qOpts.map((o) => o.trim()) as [string, string, string, string];
    if (!trimmedText || trimmedOpts.some((o) => !o)) {
      onToast('Pertanyaan dan semua pilihan A–D wajib diisi');
      return;
    }
    const isNew = editing === 'new';
    const nextQuestions = isNew
      ? [
          ...questions,
          {
            id: `q_${Date.now().toString(36)}`,
            order: questions.length,
            text: trimmedText,
            options: trimmedOpts,
            correctIndex: qKey,
          },
        ]
      : questions.map((item) =>
          item.id === editing?.id
            ? { ...item, text: trimmedText, options: trimmedOpts, correctIndex: qKey }
            : item,
        );
    syncLocalDraft(students, nextQuestions);
    setEditing(null);
    onToast('Soal disimpan ke draf');
  };

  const handleAddStudent = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (students.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      onToast('Nama siswa sudah ada di daftar');
      return;
    }
    const nextStudents = [
      ...students,
      { id: `s_${Date.now().toString(36)}`, name: trimmed, attemptCount: 0 },
    ];
    syncLocalDraft(nextStudents, questions);
    setNewName('');
    onToast('Siswa ditambahkan ke draf');
  };

  const doneCount = students.filter(
    (s) => s.attemptCount > 0 && typeof s.officialScore === 'number',
  ).length;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => void handleUploadJson(e)}
      />

      <ViewHead
        title="Kuis Kelas"
        sub="Tanpa token & tanpa Firebase: atur soal/siswa, unduh JSON, lalu ganti data/quiz-state.json saat deploy."
        id="fy-h-quiz"
      >
        <a
          href="/quiz/"
          target="_blank"
          rel="noopener noreferrer"
          className="fy-focus inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground no-underline hover:bg-[var(--fy-soft)]"
        >
          Buka /quiz <ExternalLink size={14} />
        </a>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="fy-focus inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground hover:bg-muted"
        >
          <Upload size={14} /> Upload JSON
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          className="fy-focus inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground hover:bg-muted"
        >
          <Download size={14} /> CSV
        </button>
        <button
          type="button"
          disabled={deploying}
          onClick={() => void handlePrimaryAction()}
          className="fy-focus inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 px-4 text-[13.5px] font-semibold fy-primary disabled:opacity-60"
        >
          {githubReady ? <Rocket size={14} /> : <Download size={14} />}
          {deploying
            ? 'Mendeploy…'
            : githubReady
              ? dirty ? 'Simpan & Deploy *' : 'Simpan & Deploy'
              : dirty ? 'Unduh untuk Deploy *' : 'Unduh quiz-state.json'}
        </button>
      </ViewHead>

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
          <div className="text-[12.5px] font-medium text-muted-foreground">Jumlah soal</div>
          <div className="mt-1 text-[28px] font-bold">{questions.length}</div>
        </Card>
        <Card>
          <div className="text-[12.5px] font-medium text-muted-foreground">Cara deploy</div>
          <div className="mt-1 text-[13.5px] font-semibold">
            {githubReady ? 'Auto-Deploy aktif' : 'Upload / Deploy JSON'}
          </div>
          <div className="mt-0.5 text-[12px] text-muted-foreground">
            {githubReady
              ? 'Langsung tersimpan online'
              : 'Ganti file data/quiz-state.json di repo'}
          </div>
        </Card>
      </div>

      {!githubReady && (
        <Card>
          <div className="text-[13.5px] leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Cara update soal &amp; siswa (tanpa token/env var):</strong>{' '}
            ubah soal atau nama siswa di bawah → klik <strong>Unduh quiz-state.json</strong> → timpa file{' '}
            <strong>data/quiz-state.json</strong> di GitHub/proyek kamu → Vercel otomatis deploy. Nilai di{' '}
            <strong>/quiz/</strong> dihitung otomatis 0–100 sesuai jumlah soal (contoh: 1 benar dari 2 soal = <strong>50</strong>).
          </div>
        </Card>
      )}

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
        <button
          type="button"
          onClick={() => void loadData()}
          className="fy-focus h-9 cursor-pointer rounded-full border border-border bg-card px-3.5 text-[12.5px] font-semibold text-foreground hover:bg-muted"
        >
          Muat Ulang
        </button>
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
                            setBusy(true);
                            const res = await resetStudentScore(s.id);
                            setBusy(false);
                            onToast(res.ok ? res.message : res.error);
                            if (res.ok) await loadData();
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
              <CardTitle>Daftar Soal ({questions.length}/20)</CardTitle>
              {questions.length < 20 && (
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
                      onClick={() => {
                        const remaining = questions
                          .filter((q) => q.id !== item.id)
                          .map((q, i) => ({ ...q, order: i }));
                        syncLocalDraft(students, remaining);
                        onToast('Soal dihapus dari draf');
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
                      const nextStudents = students.map((st) =>
                        st.id === s.id ? { ...st, name: val } : st,
                      );
                      syncLocalDraft(nextStudents, questions);
                      onToast('Nama diubah di draf');
                    }
                  }}
                  className="min-w-0 flex-1 border-0 bg-transparent text-[14px] font-medium text-foreground outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextStudents = students.filter((st) => st.id !== s.id);
                    syncLocalDraft(nextStudents, questions);
                    onToast('Siswa dihapus dari draf');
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
  );
}
