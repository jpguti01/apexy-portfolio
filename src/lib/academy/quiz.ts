// Tutorial Quiz — Claude gera 3 questões MCQ do transcript pra reforçar aprendizado
// pós-completion. Acerto = +2 tokens via 'tutorial_quiz_passed'.

import Anthropic from '@anthropic-ai/sdk';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 1500;
const QUIZ_QUESTIONS = 3;
const QUIZ_PASS_THRESHOLD = 2; // 2 de 3 corretas pra ganhar tokens

export type QuizQuestion = {
  question: string;
  options: string[]; // 4 opções
  correctIndex: number; // 0-3
  rationale: string; // explicação curta após responder
};

export type Quiz = {
  questions: QuizQuestion[];
  generatedAt: string;
  modelUsed: string;
};

export type QuizGenResult =
  | { ok: true; quiz: Quiz; raw: string }
  | { ok: false; error: string };

function makeClient(): Anthropic {
  const useGateway = !!process.env.AI_GATEWAY_API_KEY;
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? 'https://ai-gateway.vercel.sh',
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

function getModelName(): string {
  return process.env.AI_GATEWAY_API_KEY ? `anthropic/${MODEL}` : MODEL;
}

const SYSTEM_PROMPT = `Você é um professor de saúde, nutrição e treino. Sua tarefa: criar um quiz curto de 3 questões de múltipla escolha sobre o conteúdo de um tutorial em vídeo.

Regras estritas:
- Idioma: português brasileiro
- Exatamente 3 questões
- Cada questão tem 4 opções (uma correta + 3 distratores plausíveis)
- correctIndex é o índice (0-3) da opção correta
- rationale: 1 frase curta explicando POR QUE a opção é correta (max 120 chars)
- Cubra os pontos principais do tutorial, não detalhes irrelevantes
- Distratores devem ser plausíveis mas claramente incorretos pra quem assistiu
- Tom direto, sem floreio, sem "qual das alternativas a seguir..."
- NUNCA faça pergunta sobre detalhes não cobertos no transcript

Responda APENAS com JSON válido neste formato exato, sem markdown:
{
  "questions": [
    {
      "question": "Quantos g/kg de proteína a nutri recomendou?",
      "options": ["0.8 g/kg", "1.2 g/kg", "1.8 g/kg", "2.5 g/kg"],
      "correctIndex": 2,
      "rationale": "Ela citou 1.8 g/kg como faixa ideal pra hipertrofia."
    },
    { ... }
  ]
}`;

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('no JSON object found');
  return JSON.parse(match[0]);
}

export function validateQuiz(raw: unknown): QuizQuestion[] {
  if (!raw || typeof raw !== 'object') throw new Error('not an object');
  const obj = raw as { questions?: unknown };
  if (!Array.isArray(obj.questions)) throw new Error('questions not array');
  if (obj.questions.length !== QUIZ_QUESTIONS) {
    throw new Error(`expected ${QUIZ_QUESTIONS} questions, got ${obj.questions.length}`);
  }
  const out: QuizQuestion[] = [];
  for (const q of obj.questions) {
    if (!q || typeof q !== 'object') throw new Error('question not object');
    const qq = q as Record<string, unknown>;
    const question = typeof qq.question === 'string' ? qq.question.trim() : '';
    if (!question) throw new Error('empty question');
    if (!Array.isArray(qq.options) || qq.options.length !== 4) {
      throw new Error('options must be array of 4');
    }
    const options = qq.options.map((o) => String(o).trim());
    if (options.some((o) => !o)) throw new Error('empty option');
    const correctIndex = Number(qq.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error('correctIndex out of range');
    }
    const rationale = typeof qq.rationale === 'string' ? qq.rationale.trim().slice(0, 200) : '';
    out.push({ question: question.slice(0, 280), options, correctIndex, rationale });
  }
  return out;
}

export async function generateQuiz(
  transcript: string,
  tutorialTitle: string
): Promise<QuizGenResult> {
  if (!transcript || transcript.length < 100) {
    return { ok: false, error: 'transcript_too_short' };
  }
  if (isBreakerOpen()) return { ok: false, error: 'anthropic_breaker_open' };

  const client = makeClient();
  const model = getModelName();

  const userMsg = `Tutorial: "${tutorialTitle}"\n\nTranscript:\n"""\n${transcript.slice(0, 20000)}\n"""\n\nGere o quiz de 3 questões seguindo as regras.`;

  try {
    const res = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    });
    const textBlock = res.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return { ok: false, error: 'no_text_block' };
    }
    const raw = textBlock.text;
    const parsed = extractJson(raw);
    const questions = validateQuiz(parsed);
    return {
      ok: true,
      raw,
      quiz: {
        questions,
        generatedAt: new Date().toISOString(),
        modelUsed: model,
      },
    };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: false, error: 'anthropic_billing' };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'quiz_gen_failed',
    };
  }
}

export type QuizScoreResult = {
  score: number;
  total: number;
  passed: boolean;
  passThreshold: number;
  correctIndices: number[];
};

export function scoreQuiz(quiz: QuizQuestion[], answers: number[]): QuizScoreResult {
  const total = quiz.length;
  if (answers.length !== total) {
    throw new Error(`expected ${total} answers, got ${answers.length}`);
  }
  let score = 0;
  const correctIndices: number[] = [];
  for (let i = 0; i < total; i++) {
    correctIndices.push(quiz[i].correctIndex);
    if (Number.isInteger(answers[i]) && answers[i] === quiz[i].correctIndex) score++;
  }
  return {
    score,
    total,
    passed: score >= QUIZ_PASS_THRESHOLD,
    passThreshold: QUIZ_PASS_THRESHOLD,
    correctIndices,
  };
}

export { QUIZ_PASS_THRESHOLD, QUIZ_QUESTIONS };
