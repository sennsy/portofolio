const SALT = 'immszky-backroom-v1:';
// Default salted SHA-256 digest of the configured admin passcode
const DEFAULT_HASH = '1d0bd5a4bb4ba186497d10592d54956d4c279aee2e726152ba9581b12b316f95';
// Default salted SHA-256 digest of the configured teacher (Eka Ari) passcode
const EKA_DEFAULT_HASH = '1b8d1b1b4c022da1112c959db82c243603017330e3445f423483cfb7ed23cfba';
const HASH_STORAGE_KEY = 'immszky-backroom-passhash-v1';
const EKA_HASH_STORAGE_KEY = 'immszky-backroom-eka-passhash-v1';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(SALT + input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function getStoredPassHash(): string {
  try {
    const custom = localStorage.getItem(HASH_STORAGE_KEY);
    return custom && /^[a-f0-9]{64}$/.test(custom) ? custom : DEFAULT_HASH;
  } catch {
    return DEFAULT_HASH;
  }
}

export function getStoredEkaPassHash(): string {
  try {
    const custom = localStorage.getItem(EKA_HASH_STORAGE_KEY);
    return custom && /^[a-f0-9]{64}$/.test(custom) ? custom : EKA_DEFAULT_HASH;
  } catch {
    return EKA_DEFAULT_HASH;
  }
}

export async function verifyBackroomPasscode(passcode: string): Promise<boolean> {
  if (!passcode.trim()) return false;
  const candidate = await sha256Hex(passcode);
  return timingSafeEqual(candidate, getStoredPassHash());
}

export async function verifyOperatorLogin(
  operatorId: string,
  passcode: string,
): Promise<'admin' | 'teacher' | null> {
  if (!passcode.trim()) return null;
  const candidate = await sha256Hex(passcode);
  const op = operatorId.trim().toLowerCase().replace(/\s+/g, '');

  if (op === 'eka' || op === 'ekaari' || op === 'guru') {
    return timingSafeEqual(candidate, getStoredEkaPassHash()) ? 'teacher' : null;
  }
  if (timingSafeEqual(candidate, getStoredPassHash())) {
    return 'admin';
  }
  if (timingSafeEqual(candidate, getStoredEkaPassHash())) {
    return 'teacher';
  }
  return null;
}

export async function updateBackroomPasscode(
  currentPasscode: string,
  newPasscode: string,
): Promise<{ ok: boolean; error?: string }> {
  const validCurrent = await verifyBackroomPasscode(currentPasscode);
  if (!validCurrent) return { ok: false, error: 'Current passcode is incorrect.' };
  if (newPasscode.trim().length < 4) {
    return { ok: false, error: 'New passcode must be at least 4 characters.' };
  }
  const nextHash = await sha256Hex(newPasscode);
  try {
    localStorage.setItem(HASH_STORAGE_KEY, nextHash);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save passcode in browser storage.' };
  }
}

export function resetBackroomPasscodeToDefault() {
  try {
    localStorage.removeItem(HASH_STORAGE_KEY);
  } catch {
    // ignore
  }
}
