import OpenAI from 'openai';

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error('OPENAI_API_KEY missing — required for academy embeddings');
  }
  if (!client) {
    client = new OpenAI({ apiKey: key });
  }
  return client;
}

export async function generateTextEmbedding(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('embedding requires non-empty text');
  }
  const res = await getClient().embeddings.create({
    model: 'text-embedding-3-small',
    input: trimmed,
  });
  return res.data[0].embedding;
}

export type TutorialEmbedInput = {
  title: string;
  description?: string | null;
  keywords: string[];
};

export async function generateTutorialEmbedding(t: TutorialEmbedInput): Promise<number[]> {
  const text = `${t.title}\n\n${t.description ?? ''}\n\nKeywords: ${t.keywords.join(', ')}`;
  return generateTextEmbedding(text);
}

export async function generateChapterEmbedding(c: { title: string }): Promise<number[]> {
  return generateTextEmbedding(c.title);
}
