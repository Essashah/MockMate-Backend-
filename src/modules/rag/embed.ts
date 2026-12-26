import { GoogleGenAI } from "@google/genai";

export const EMBEDDING_MODEL = "gemini-embedding-2";
export const EMBEDDING_DIMENSIONS = 1024;

const BATCH_SIZE = 8;
const MAX_ATTEMPTS = 4;

export type EmbedInputType = "query" | "document";

export type Embedder = (texts: string[], inputType: EmbedInputType) => Promise<number[][]>;

type EmbedClient = {
  models: {
    embedContent: (request: {
      model: string;
      contents: Array<{ parts: Array<{ text: string }> }>;
      config: { outputDimensionality: number };
    }) => Promise<{ embeddings?: Array<{ values?: number[] }> }>;
  };
};

export function createGeminiEmbedder(apiKey: string, client: EmbedClient = new GoogleGenAI({ apiKey })): Embedder {
  return async (texts, inputType) => {
    if (texts.length === 0) return [];

    const vectors: number[][] = [];
    for (let offset = 0; offset < texts.length; offset += BATCH_SIZE) {
      const batch = texts.slice(offset, offset + BATCH_SIZE);
      const response = await withBackoff(() =>
        client.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: batch.map((text) => ({ parts: [{ text: formatInput(text, inputType) }] })),
          config: { outputDimensionality: EMBEDDING_DIMENSIONS },
        }),
      );

      const rows = response.embeddings ?? [];
      if (rows.length !== batch.length) {
        throw new Error(`Gemini returned ${rows.length} embeddings for ${batch.length} inputs.`);
      }

      for (const row of rows) {
        const embedding = row.values;
        if (!embedding || embedding.length !== EMBEDDING_DIMENSIONS) {
          throw new Error(
            `Gemini embedding dimension was ${embedding?.length ?? 0}, expected ${EMBEDDING_DIMENSIONS}.`,
          );
        }
        vectors.push(embedding);
      }
    }

    return vectors;
  };
}

export function formatInput(text: string, inputType: EmbedInputType): string {
  return inputType === "query"
    ? `task: search result | query: ${text}`
    : `title: none | text: ${text}`;
}

async function withBackoff<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS || !isRetryable(error)) break;
      await sleep(250 * 2 ** (attempt - 1));
    }
  }
  throw lastError;
}

function isRetryable(error: unknown): boolean {
  const status =
    typeof error === "object" && error && "status" in error
      ? Number(error.status)
      : typeof error === "object" && error && "statusCode" in error
        ? Number(error.statusCode)
        : undefined;
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /429|RESOURCE_EXHAUSTED|rate limit|timeout|ECONNRESET|503|502/i.test(message);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
