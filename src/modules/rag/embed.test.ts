import { describe, expect, it, vi } from "vitest";
import { createGeminiEmbedder, EMBEDDING_DIMENSIONS, formatInput } from "./embed";

function vector(fill: number) {
  return Array.from({ length: EMBEDDING_DIMENSIONS }, () => fill);
}

describe("formatInput", () => {
  it("marks queries and documents differently", () => {
    expect(formatInput("define acceleration", "query")).toBe(
      "task: search result | query: define acceleration",
    );
    expect(formatInput("Acceleration is ...", "document")).toBe(
      "title: none | text: Acceleration is ...",
    );
  });
});

describe("createGeminiEmbedder", () => {
  it("asks for one embedding per input and returns 1024-d vectors", async () => {
    const embedContent = vi.fn(async ({ contents }: { contents: unknown[] }) => ({
      embeddings: contents.map((_, index) => ({ values: vector(index + 1) })),
    }));

    const embedder = createGeminiEmbedder("test", { models: { embedContent } });
    const texts = Array.from({ length: 9 }, (_, i) => `chunk ${i}`);
    const result = await embedder(texts, "document");

    expect(result).toHaveLength(9);
    expect(result[0]).toHaveLength(1024);
    expect(embedContent).toHaveBeenCalledTimes(2);
    expect(embedContent.mock.calls[0]?.[0]).toMatchObject({
      model: "gemini-embedding-2",
      config: { outputDimensionality: 1024 },
    });
  });

  it("retries a rate-limit error and then succeeds", async () => {
    const embedContent = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }))
      .mockResolvedValueOnce({ embeddings: [{ values: vector(0.2) }] });

    const embedder = createGeminiEmbedder("test", { models: { embedContent } });
    const result = await embedder(["force"], "query");

    expect(result).toHaveLength(1);
    expect(embedContent).toHaveBeenCalledTimes(2);
  });
});
