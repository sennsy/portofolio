/**
 * Security Rules verification matrix for Kuis Kelas (reference spec for Firebase Emulator).
 * Each case maps 1:1 to the "Dirty Dozen" payloads documented in security_spec.md.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Anonymous list on /quiz_students', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Anonymous get on /quiz_students/s1/attempts/a1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Anonymous read on /quiz_answer_keys', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified admin email spoof reading /quiz_students', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Teacher escalating /quiz_roles/{uid} to admin', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field (isSuper: true) on /quiz_questions/q1', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Out-of-range correctIndex (7) on /quiz_answer_keys/q1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Invalid options length (3 instead of 4) on /quiz_questions/q1', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Teacher overwriting officialScore on existing student', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forged client timestamp on /quiz_students/s1', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Poisoned document ID (>128 chars or slashes)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Teacher creating /quiz_students/s1/attempts/a1 directly', expected: 'PERMISSION_DENIED' },
] as const;
