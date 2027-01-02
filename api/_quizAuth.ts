import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { VercelRequest } from './_quizStore.js';

export type QuizRole = 'admin' | 'teacher';

export interface SessionPayload {
  role: QuizRole;
  operator: string;
  exp: number;
}

const SALT = 'immszky-backroom-v1:';
// Salted SHA-256 fallback digests (used only when ADMIN_PASSCODE / EKA_PASSCODE env vars are unset)
const DEFAULT_ADMIN_HASH = '1d0bd5a4bb4ba186497d10592d54956d4c279aee2e726152ba9581b12b316f95';
const DEFAULT_EKA_HASH = '1b8d1b1b4c022da1112c959db82c243603017330e3445f423483cfb7ed23cfba';

// Ephemeral fallback secret keeps signatures valid within a single instance when env var is unset
const EPHEMERAL_SECRET = randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.QUIZ_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(SALT + input, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function getExpectedHash(role: QuizRole): { hash: string; usingEnv: boolean } {
  const envVal = role === 'admin'
    ? process.env.ADMIN_PASSCODE?.trim()
    : process.env.EKA_PASSCODE?.trim();
  if (envVal) {
    return { hash: sha256Hex(envVal), usingEnv: true };
  }
  return {
    hash: role === 'admin' ? DEFAULT_ADMIN_HASH : DEFAULT_EKA_HASH,
    usingEnv: false,
  };
}

export function isPasscodeEnvConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE?.trim() && process.env.EKA_PASSCODE?.trim());
}

export function verifyServerOperatorLogin(
  operatorId: string,
  passcode: string,
): { role: QuizRole; operator: string; usingDefaultPasscode: boolean } | null {
  if (!passcode || !passcode.trim()) return null;
  const candidate = sha256Hex(passcode);
  const op = operatorId.trim().toLowerCase().replace(/\s+/g, '');

  const admin = getExpectedHash('admin');
  const eka = getExpectedHash('teacher');

  if (op === 'eka' || op === 'ekaari' || op === 'guru') {
    return safeEqualHex(candidate, eka.hash)
      ? { role: 'teacher', operator: 'Eka Ari', usingDefaultPasscode: !eka.usingEnv }
      : null;
  }

  if (safeEqualHex(candidate, admin.hash)) {
    return { role: 'admin', operator: 'Immszkyy', usingDefaultPasscode: !admin.usingEnv };
  }
  if (safeEqualHex(candidate, eka.hash)) {
    return { role: 'teacher', operator: 'Eka Ari', usingDefaultPasscode: !eka.usingEnv };
  }
  return null;
}

export function signSessionToken(role: QuizRole, operator: string): string {
  const payload: SessionPayload = {
    role,
    operator,
    exp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionRequest(req: VercelRequest): SessionPayload | null {
  const rawHeader = req.headers.authorization;
  const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expectedSig = createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (
      (parsed.role !== 'admin' && parsed.role !== 'teacher') ||
      typeof parsed.operator !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}
