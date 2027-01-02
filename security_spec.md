# Kuis Kelas — Security Spec (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny:** Semua akses yang tidak secara eksplisit diizinkan wajib ditolak.
2. **Isolasi Nilai & Siswa:** Siswa/publik tanpa login tidak boleh membaca `quiz_students` atau `attempts` lewat browser SDK. Pencarian nama hanya melalui API server Vercel yang mengembalikan maksimal 6 `{ id, name }`.
3. **Isolasi Kunci Jawaban:** Kunci jawaban (`quiz_answer_keys`) tidak boleh berada di dalam dokumen soal publik (`quiz_questions`) dan tidak boleh dibaca oleh browser tanpa autentikasi guru/admin.
4. **Kunci Nilai Pertama (Immutable Official Score):** `officialScore` dan `officialAt` pada `quiz_students` ditulis secara atomik oleh server pada percobaan ke-1 (`attemptCount == 0`). Update berikutnya tidak boleh menimpa nilai pertama (kecuali reset eksplisit oleh admin).
5. **Integritas Peran & Anti-Eskalasi:** Pengguna biasa (termasuk teacher) tidak dapat membuat, mengubah, atau menghapus dokumen di `quiz_roles`. Akses admin berdasarkan `quiz_roles/{uid}.role == 'admin'` atau email terverifikasi `immszkyy@gmail.com` (`email_verified == true`).
6. **Validasi Ketat & Batas Ukuran:** Setiap string memiliki `.size()`, `options` memiliki tepat 4 string tidak kosong, `correctIndex` berupa `int` dalam rentang `0..3`, ID dokumen wajib lolos regex `^[a-zA-Z0-9_\-]+$`, dan timestamp wajib `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Anonymous `list` on `/quiz_students` → **DENY**
2. Anonymous `get` on `/quiz_students/s1/attempts/a1` → **DENY**
3. Anonymous `get` or `list` on `/quiz_answer_keys` → **DENY**
4. Spoofed admin email `immszkyy@gmail.com` with `email_verified: false` reading `/quiz_students` → **DENY**
5. Teacher (`role: 'teacher'`) attempting to write `/quiz_roles/{ownUid}` with `role: 'admin'` → **DENY**
6. Teacher attempting to create shadow field (`isSuper: true`) in `/quiz_questions/q1` → **DENY**
7. Teacher attempting to save `correctIndex: 7` (out of range `0..3`) in `/quiz_answer_keys/q1` → **DENY**
8. Teacher attempting to save `options` with 3 or 5 items (instead of 4) in `/quiz_questions/q1` → **DENY**
9. Teacher attempting to overwrite `officialScore` on an existing student with `attemptCount > 0` → **DENY**
10. Invalid client-supplied timestamp (`updatedAt` != `request.time`) on `/quiz_students/s1` → **DENY**
11. Poisoned document ID (`../../bad` or >128 chars) on `/quiz_students/{id}` → **DENY**
12. Teacher attempting to write `attempts` directly from client SDK → **DENY** (hanya server Admin SDK yang boleh menulis riwayat hasil grading)
