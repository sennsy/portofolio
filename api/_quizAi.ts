import { GoogleGenAI } from '@google/genai';

const GEMINI_MODEL_ID = 'gemini-3.5-flash-lite';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_MODEL = 'deepseek-chat';
const REQUEST_TIMEOUT_MS = 20_000;

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Kunci API AI belum tersedia di server. Tambahkan DEEPSEEK_API_KEY atau GEMINI_API_KEY di Settings > Secrets.');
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
  type: 'mcq' | 'true_false' | 'essay';
  text: string;
  options: [string, string, string, string] | [string, string] | [];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey: string;
}

interface DeepSeekResponse {
  choices?: {
    message?: {
      content?: string | null;
    };
  }[];
  error?: {
    message?: string;
  };
}

function sanitizeQuestions(
  rawText: string,
  mode: 'auto' | 'mcq' | 'true_false' | 'essay',
  maxAllowed: number,
): GeneratedQuizQuestion[] {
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

    const rawType: 'mcq' | 'true_false' | 'essay' =
      obj.type === 'essay' ? 'essay' : obj.type === 'true_false' ? 'true_false' : 'mcq';
    const effectiveType: 'mcq' | 'true_false' | 'essay' =
      mode === 'mcq' || mode === 'true_false' || mode === 'essay' ? mode : rawType;

    if (effectiveType === 'essay') {
      const answerKey = String(obj.answerKey ?? '').trim().slice(0, 600);
      cleaned.push({
        type: 'essay',
        text,
        options: [],
        correctIndex: 0,
        answerKey,
      });
    } else if (effectiveType === 'true_false') {
      const keyNum = Number(obj.correctIndex);
      const correctIndex: 0 | 1 = keyNum === 1 ? 1 : 0;
      cleaned.push({
        type: 'true_false',
        text,
        options: ['Benar', 'Salah'],
        correctIndex,
        answerKey: '',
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

async function generateWithDeepSeek(
  apiKey: string,
  instruction: string,
  modeHint: string,
  maxAllowed: number,
): Promise<string> {
  const systemPrompt = [
    'Anda adalah asisten pembuat soal sekolah dalam Bahasa Indonesia yang jelas, ramah anak, dan akurat.',
    modeHint,
    `Hasilkan maksimal ${maxAllowed} soal (jangan melebihi ${maxAllowed}).`,
    'Kembalikan HANYA JSON valid dengan format:',
    '{"questions":[{"type":"mcq"|"essay","text":"pertanyaan <= 260 karakter","options":["A","B","C","D"],"correctIndex":0,"answerKey":""}]}',
    'Aturan: mcq wajib 4 opsi unik <= 120 karakter, correctIndex 0..3, answerKey "". essay wajib options [], correctIndex 0, answerKey <= 450 karakter.',
  ].join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: instruction },
        ],
      }),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as DeepSeekResponse;
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error('API_KEY_INVALID: Kunci API DeepSeek tidak valid atau belum aktif.');
      }
      if (res.status === 402) {
        throw new Error('Saldo/kuota DeepSeek tidak mencukupi.');
      }
      if (res.status === 429) {
        throw new Error('RESOURCE_EXHAUSTED: Terlalu banyak permintaan ke DeepSeek.');
      }
      throw new Error(`Gagal memanggil DeepSeek (${data.error?.message || `HTTP ${res.status}`}).`);
    }
    const rawText = data.choices?.[0]?.message?.content?.trim();
    if (!rawText) {
      throw new Error('AI tidak mengembalikan daftar soal. Coba perjelas perintah.');
    }
    return rawText;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Permintaan ke DeepSeek melebihi batas waktu. Coba lagi.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function generateWithGeminiFast(
  instruction: string,
  modeHint: string,
  maxAllowed: number,
): Promise<string> {
  const ai = getGeminiClient();
  const interactionPromise = ai.interactions.create({
    model: GEMINI_MODEL_ID,
    system_instruction: [
      'Anda adalah asisten pembuat soal sekolah dalam Bahasa Indonesia yang jelas, ramah anak, dan akurat.',
      modeHint,
      `Hasilkan maksimal ${maxAllowed} soal (jangan melebihi ${maxAllowed}).`,
      'Kembalikan HANYA JSON valid: {"questions":[{"type":"mcq"|"true_false"|"essay","text":"<=260 karakter","options":["A","B","C","D"],"correctIndex":0,"answerKey":""}]}',
      'Aturan: mcq wajib 4 opsi unik (<=120 karakter), correctIndex 0..3, answerKey "". true_false wajib options ["Benar","Salah"], correctIndex 0 (Benar) atau 1 (Salah), answerKey "". essay wajib options [], correctIndex 0, answerKey singkat (<=450 karakter).',
    ].join('\n'),
    input: instruction,
    // Fast flash-lite + minimal thinking keeps question generation around 1-2 seconds.
    generation_config: {
      thinking_level: 'minimal',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
    },
    store: false,
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Permintaan AI terlalu lama. Silakan coba lagi.'));
    }, REQUEST_TIMEOUT_MS);
  });

  try {
    const interaction = await Promise.race([interactionPromise, timeoutPromise]);
    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('AI tidak mengembalikan daftar soal. Coba perjelas perintah.');
    }
    return rawText;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function generateQuizQuestionsWithAI(params: {
  instruction: string;
  mode: 'auto' | 'mcq' | 'true_false' | 'essay';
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
      : params.mode === 'true_false'
        ? 'WAJIB buat semua soal bertipe "true_false" (pernyataan Benar/Salah dengan options ["Benar","Salah"] dan correctIndex 0=Benar atau 1=Salah).'
        : params.mode === 'essay'
          ? 'WAJIB buat semua soal bertipe "essay" (esai dengan answerKey/pedoman jawaban).'
          : 'Ikuti tipe soal yang diminta guru (bisa "mcq", "true_false", "essay", atau campuran). Jika tidak disebut, gunakan pilihan ganda.';

  const deepseekKey = process.env.DEEPSEEK_API_KEY?.trim();
  const rawText = deepseekKey
    ? await generateWithDeepSeek(deepseekKey, instruction, modeHint, maxAllowed)
    : await generateWithGeminiFast(instruction, modeHint, maxAllowed);

  return sanitizeQuestions(rawText, params.mode, maxAllowed);
}
