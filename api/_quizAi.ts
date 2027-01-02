import { GoogleGenAI } from '@google/genai';

const MODEL_ID = 'gemini-helium';

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Kunci GEMINI_API_KEY belum tersedia di server. Periksa panel Settings > Secrets.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

export interface GeneratedQuizQuestion {
  type: 'mcq' | 'essay';
  text: string;
  options: [string, string, string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}

const QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['mcq', 'essay'],
            description: 'Use "mcq" for pilihan ganda (multiple choice) or "essay" for esai (short/open answer).',
          },
          text: {
            type: 'string',
            description: 'Clear Indonesian question text, max 260 characters.',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'For mcq: exactly 4 concise options (A-D), max 120 chars each. For essay: empty array [].',
          },
          correctIndex: {
            type: 'integer',
            description: 'For mcq: 0, 1, 2, or 3 pointing to the single correct option. For essay: 0.',
          },
          answerKey: {
            type: 'string',
            description: 'For essay: clear sample answer or grading rubric in Indonesian (max 450 chars). For mcq: empty string.',
          },
        },
        required: ['type', 'text', 'options', 'correctIndex', 'answerKey'],
      },
    },
  },
  required: ['questions'],
};

export async function generateQuizQuestionsWithAI(params: {
  instruction: string;
  mode: 'auto' | 'mcq' | 'essay';
  maxAllowed: number;
}): Promise<GeneratedQuizQuestion[]> {
  const instruction = params.instruction.trim().slice(0, 600);
  if (!instruction) {
    throw new Error('Tuliskan perintah atau topik soal terlebih dahulu.');
  }
  const maxAllowed = Math.max(1, Math.min(10, Math.floor(params.maxAllowed)));
  const modeHint =
    params.mode === 'mcq'
      ? 'WAJIB buat semua soal bertipe "mcq" (pilihan ganda A-D).'
      : params.mode === 'essay'
        ? 'WAJIB buat semua soal bertipe "essay" (esai dengan answerKey/pedoman jawaban).'
        : 'Ikuti tipe soal yang diminta guru (bisa "mcq", "essay", atau campuran). Jika tidak disebut, gunakan pilihan ganda.';

  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: MODEL_ID,
    system_instruction: [
      'Anda adalah asisten pembuat soal sekolah dalam Bahasa Indonesia yang jelas, ramah anak, dan akurat.',
      modeHint,
      `Hasilkan maksimal ${maxAllowed} soal (jangan melebihi ${maxAllowed}).`,
      'Pastikan pertanyaan singkat (<= 260 karakter), pilihan ganda tepat 4 opsi yang tidak duplikat (masing-masing <= 120 karakter), dan kunci jawaban benar secara faktual.',
      'Untuk soal esai, kosongkan options ([]) dan isi answerKey dengan pedoman/contoh jawaban singkat (<= 450 karakter).',
    ].join(' '),
    input: instruction,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: QUESTION_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('AI tidak mengembalikan daftar soal. Coba perjelas perintah.');
  }

  let parsed: { questions?: unknown[] };
  try {
    parsed = JSON.parse(rawText) as { questions?: unknown[] };
  } catch {
    throw new Error('Format hasil AI tidak sesuai. Silakan coba ulang.');
  }

  const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
  const cleaned: GeneratedQuizQuestion[] = [];
  for (const item of rawList.slice(0, maxAllowed)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const text = String(obj.text ?? '').trim().slice(0, 280);
    if (!text) continue;

    const rawType = obj.type === 'essay' ? 'essay' : 'mcq';
    const effectiveType: 'mcq' | 'essay' =
      params.mode === 'mcq' ? 'mcq' : params.mode === 'essay' ? 'essay' : rawType;

    if (effectiveType === 'essay') {
      const answerKey = String(obj.answerKey ?? '').trim().slice(0, 600);
      cleaned.push({
        type: 'essay',
        text,
        options: [],
        correctIndex: 0,
        answerKey,
      });
    } else {
      const rawOpts = Array.isArray(obj.options) ? obj.options : [];
      const opts = rawOpts.slice(0, 4).map((o) => String(o ?? '').trim().slice(0, 140));
      if (opts.length !== 4 || opts.some((o) => !o)) continue;
      const keyNum = Number(obj.correctIndex);
      const correctIndex = (Number.isInteger(keyNum) && keyNum >= 0 && keyNum <= 3 ? keyNum : 0) as 0 | 1 | 2 | 3;
      cleaned.push({
        type: 'mcq',
        text,
        options: opts as [string, string, string, string],
        correctIndex,
        answerKey: '',
      });
    }
  }

  if (!cleaned.length) {
    throw new Error('AI belum menghasilkan soal yang valid. Coba ulangi perintah dengan lebih spesifik.');
  }
  return cleaned;
}
