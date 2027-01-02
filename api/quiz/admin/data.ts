import { isPasscodeEnvConfigured, verifySessionRequest } from '../../_quizAuth.js';
import {
  getGitHubConfigStatus,
  loadQuizState,
  setNoStore,
  type VercelRequest,
  type VercelResponse,
} from '../../_quizStore.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  const session = verifySessionRequest(req);
  if (!session) {
    return res.status(401).json({ error: 'Sesi berakhir. Silakan masuk ulang.' });
  }

  try {
    const { state, source } = await loadQuizState();
    const ghStatus = getGitHubConfigStatus();
    return res.status(200).json({
      role: session.role,
      operator: session.operator,
      source,
      githubReady: Boolean(ghStatus.config),
      githubIssue: ghStatus.issue,
      passcodesConfigured: isPasscodeEnvConfigured(),
      updatedAt: state.updatedAt,
      students: state.students,
      questions: state.questions,
      attempts: state.attempts,
    });
  } catch (err) {
    console.error('admin data load error:', err);
    return res.status(500).json({ error: 'Gagal memuat data kuis dari server.' });
  }
}
