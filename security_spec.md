# Quiz & Eka Ari Backroom Security Specification

## 1. Data Invariants
1. **Roster Integrity**: `/quiz_students/{studentId}` contains only classroom display names (`name`, `nameLower`, timestamps). Zero PII (email, phone, address) and zero scores. Only verified teacher Eka Ari (`ekaari270419@gmail.com`, `email_verified == true`) can create, update, or delete students.
2. **Question Integrity**: `/quiz_questions/{questionId}` stores strictly 4 options (each 1–140 chars), question text (1–280 chars), `order` (0–19), and `correctIndex` (0–3). Only verified teacher Eka Ari can create, update, or delete questions.
3. **Immutable First-Attempt Scoring**: `/quiz_attempts/{attemptId}` is strictly append-only for students (`update: false`, `delete: isTeacher()`). Every submission must reference an existing `studentId` in `/quiz_students/{studentId}` via `exists()`. Official first-attempt score is computed in Eka Ari's backroom from the earliest server `createdAt` timestamp (`request.time`).
4. **Score Privacy**: Students cannot `get` or `list` `/quiz_attempts`. Only verified teacher Eka Ari can read or delete attempts.
5. **No Immszky Backroom Access**: Security rules restrict teacher access strictly to verified Eka Ari (`ekaari270419@gmail.com`), not Immszkyy's unrelated admin dashboard.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`. On updates, `createdAt` is immutable (`incoming().createdAt == existing().createdAt`).
7. **ID Hardening**: All single-document operations validate `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, length 1–64 or 1–128).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Fake Teacher Email (Unverified)**: Write to `/quiz_students/s01` with `email: "ekaari270419@gmail.com"`, `email_verified: false`.
2. **Non-Teacher Student Write**: Authenticated random user writes to `/quiz_questions/q01`.
3. **Shadow Field Injection on Student Create**: Teacher writes `/quiz_students/s99` with extra field `isAdmin: true`.
4. **Orphaned Quiz Attempt**: Student posts `/quiz_attempts/a_fake` with `studentId: "does_not_exist"`.
5. **Score Tampering / Overwrite**: Student sends `update` to `/quiz_attempts/a_existing` changing `score: 100`.
6. **Attempt History Scraping**: Unauthenticated user runs `list` on `/quiz_attempts`.
7. **Client Timestamp Forgery**: Student submits `/quiz_attempts/a_backdated` with `createdAt` set to `"2020-01-01T00:00:00Z"` to override first-attempt score.
8. **Out-of-Range Score**: Student submits `/quiz_attempts/a_badscore` with `score: 999`.
9. **Wrong Options Array Length**: Teacher creates `/quiz_questions/q_bad` with `options: ["A", "B"]` (not 4).
10. **Oversized Question Text (DoW)**: Teacher creates `/quiz_questions/q_huge` with 5000-character `text`.
11. **Malformed Document ID**: Write to `/quiz_attempts/bad id with spaces!` or 200-char ID.
12. **Teacher Mutating Immutable `createdAt`**: Teacher updates `/quiz_students/s01` changing `createdAt`.
