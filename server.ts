import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from './api/_quizStore.js';
import quizQuestionsHandler from './api/quiz/questions.js';
import quizSearchStudentsHandler from './api/quiz/search-students.js';
import quizSubmitHandler from './api/quiz/submit.js';
import quizAuthLoginHandler from './api/quiz/auth/login.js';
import quizAdminDataHandler from './api/quiz/admin/data.js';
import quizAdminSaveHandler from './api/quiz/admin/save.js';
import { generateQuizQuestionsWithAI } from './api/_quizAi.js';

const PORT = 3000;
const HOST = '0.0.0.0';
const rootDir = import.meta.dirname;
const isProd = process.env.NODE_ENV === 'production';

type ServerlessHandler = (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown;

function adaptVercelHandler(handler: ServerlessHandler) {
  return async (req: Request, res: Response) => {
    const vReq: VercelRequest = {
      method: req.method,
      query: req.query as Record<string, string | string[] | undefined>,
      body: req.body,
      headers: req.headers as Record<string, string | string[] | undefined>,
    };
    const vRes: VercelResponse = {
      status: (code: number) => {
        res.status(code);
        return vRes;
      },
      json: (data: unknown) => {
        res.json(data);
        return vRes;
      },
      setHeader: (name: string, value: string) => {
        res.setHeader(name, value);
      },
      end: (chunk?: string) => {
        res.end(chunk);
      },
    };
    try {
      await handler(vReq, vRes);
    } catch (err) {
      console.error('API handler error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
      }
    }
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Quiz & Backroom API routes
  app.all('/api/quiz/questions', adaptVercelHandler(quizQuestionsHandler));
  app.all('/api/quiz/search-students', adaptVercelHandler(quizSearchStudentsHandler));
  app.all('/api/quiz/submit', adaptVercelHandler(quizSubmitHandler));
  app.all('/api/quiz/auth/login', adaptVercelHandler(quizAuthLoginHandler));
  app.all('/api/quiz/admin/data', adaptVercelHandler(quizAdminDataHandler));
  app.all('/api/quiz/admin/save', adaptVercelHandler(quizAdminSaveHandler));

  app.post('/api/quiz/ai/generate-questions', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const instruction = typeof body.instruction === 'string' ? body.instruction : '';
      const rawMode = body.mode;
      const mode: 'auto' | 'mcq' | 'true_false' | 'essay' =
        rawMode === 'mcq' || rawMode === 'true_false' || rawMode === 'essay' ? rawMode : 'auto';
      const rawMax = Number(body.maxAllowed);
      const maxAllowed = Number.isFinite(rawMax) ? Math.max(1, Math.min(10, Math.floor(rawMax))) : 5;

      const questions = await generateQuizQuestionsWithAI({ instruction, mode, maxAllowed });
      res.status(200).json({ questions });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
        res.status(502).json({
          error: 'Kunci API AI belum aktif atau tidak valid. Periksa panel Settings > Secrets.',
        });
        return;
      }
      if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
        res.status(429).json({
          error: 'Kuota AI sedang penuh. Tunggu sebentar lalu coba lagi.',
        });
        return;
      }
      res.status(400).json({ error: rawMsg || 'Gagal membuat soal dengan AI.' });
    }
  });

  // Redirect bare paths without trailing slash so relative links behave consistently
  app.use((req, res, next) => {
    if (req.method === 'GET') {
      const cleanPath = req.originalUrl.split('?')[0];
      if (cleanPath === '/quiz') return res.redirect(302, '/quiz/');
      if (cleanPath === '/backroom') return res.redirect(302, '/backroom/');
    }
    next();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        allowedHosts: true,
      },
      appType: 'mpa',
    });

    app.use(vite.middlewares);

    // SPA-style fallbacks for nested /quiz/* and /backroom/* paths
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      const urlPath = req.path;
      let htmlFile: string | null = null;
      if (urlPath.startsWith('/quiz/')) {
        htmlFile = path.resolve(rootDir, 'quiz/index.html');
      } else if (urlPath.startsWith('/backroom/')) {
        htmlFile = path.resolve(rootDir, 'backroom/index.html');
      } else if (urlPath === '/') {
        htmlFile = path.resolve(rootDir, 'index.html');
      }
      if (!htmlFile || !fs.existsSync(htmlFile)) return next();
      try {
        const template = fs.readFileSync(htmlFile, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(rootDir, 'dist');
    app.use(express.static(distDir));
    app.get('/quiz/{*splat}', (_req, res) => res.sendFile(path.join(distDir, 'quiz/index.html')));
    app.get('/backroom/{*splat}', (_req, res) => res.sendFile(path.join(distDir, 'backroom/index.html')));
    app.get('/', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
