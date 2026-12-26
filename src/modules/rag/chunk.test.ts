import { describe, expect, it } from "vitest";
import { chunkText, estimateTokens, MAX_TOKENS } from "./chunk";

const paragraph = (label: string, sentences: number) =>
  Array.from(
    { length: sentences },
    (_, i) => `${label} sentence ${i + 1} explains the idea in enough words to count.`,
  ).join(" ");

describe("chunkText", () => {
  it("keeps the nearest heading as the section", () => {
    const chunks = chunkText(`# Speed\n\n${paragraph("Speed", 4)}\n\n## Acceleration\n\n${paragraph("Accel", 4)}`);

    expect(chunks.map((chunk) => chunk.section)).toEqual(["Speed", "Acceleration"]);
  });

  it("splits a long section and overlaps consecutive chunks", () => {
    const body = Array.from({ length: 40 }, (_, i) => paragraph(`Block ${i + 1}`, 8)).join("\n\n");
    const chunks = chunkText(`# Motion\n\n${body}`);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.tokens <= MAX_TOKENS + 20)).toBe(true);

    const first = chunks[0]?.content ?? "";
    const second = chunks[1]?.content ?? "";
    const lastParagraph = first.split("\n\n").at(-1) ?? "";
    expect(second.includes(lastParagraph)).toBe(true);
  });

  it("is stable: the same text yields the same hashes", () => {
    const text = `# Density\n\n${paragraph("Density", 6)}`;
    expect(chunkText(text).map((chunk) => chunk.contentHash)).toEqual(
      chunkText(text).map((chunk) => chunk.contentHash),
    );
  });

  it("estimates more tokens for longer text", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("a".repeat(40))).toBe(10);
  });
});
