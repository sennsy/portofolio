import { signSessionToken, verifyServerOperatorLogin } from '../../_quizAuth.js';
import {
  parseJsonBody,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../../_quizStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const body = parseJsonBody(req);
  const operatorId = typeof body.operatorId === 'string' ? body.operatorId.slice(0, 40) : '';
  const passcode = typeof body.passcode === 'string' ? body.passcode.slice(0, 128) : '';

  if (!passcode.trim()) {
    return res.status(400).json({ error: 'Masukkan passcode terlebih dahulu.' });
  }

  const match = verifyServerOperatorLogin(operatorId, passcode);
  if (!match) {
    return res.status(401).json({ error: 'Passcode salah. Silakan coba lagi.' });
  }

  const token = signSessionToken(match.role, match.operator);
  return res.status(200).json({
    token,
    role: match.role,
    operator: match.operator,
    usingDefaultPasscode: match.usingDefaultPasscode,
  });
}
