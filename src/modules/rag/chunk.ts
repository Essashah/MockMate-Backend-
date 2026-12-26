import { createHash } from "node:crypto";

/** These sizes keep each chunk specific enough to retrieve. */
export const TARGET_TOKENS = 640;
export const MAX_TOKENS = 800;
export const OVERLAP_TOKENS = 100;

export type TextChunk = {
  content: string;
  section: string | null;
  tokens: number;
  contentHash: string;
};

/** Rough token count. Good enough for packing; the embedder reports the real count later. */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 4));
}

export function hashContent(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

type Section = { title: string | null; body: string };

const HEADING = /^(#{1,3})\s+(.+)$/;
const NUMBERED_HEADING = /^(?:chapter|section|module)\s+\d+[.:]?\s+\S/i;

/**
 * Split source text into overlapping chunks, keeping the nearest heading as `section`.
 * Accepts Markdown headings and plain "Chapter 2 ..." lines from PDF extraction.
 */
export function chunkText(raw: string): TextChunk[] {
  const sections = splitSections(normalize(raw));
  const chunks: TextChunk[] = [];

  for (const section of sections) {
    for (const content of pack(section.body)) {
      chunks.push({
        content,
        section: section.title,
        tokens: estimateTokens(content),
        contentHash: hashContent(`${section.title ?? ""}\n${content}`),
      });
    }
  }

  return chunks;
}

function normalize(raw: string): string {
  return raw.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function splitSections(text: string): Section[] {
  const sections: Section[] = [];
  let title: string | null = null;
  let lines: string[] = [];

  const flush = () => {
    const body = lines.join("\n").trim();
    if (body) sections.push({ title, body });
    lines = [];
  };

  for (const line of text.split("\n")) {
    const markdown = line.match(HEADING);
    if (markdown?.[2]) {
      flush();
      title = markdown[2].trim();
      continue;
    }
    if (NUMBERED_HEADING.test(line.trim()) && line.trim().length < 120) {
      flush();
      title = line.trim();
      continue;
    }
    lines.push(line);
  }
  flush();

  return sections.length > 0 ? sections : [{ title: null, body: text }];
}

function pack(body: string): string[] {
  const units = splitUnits(body);
  const chunks: string[] = [];
  let current: string[] = [];
  let tokens = 0;

  const emit = () => {
    const content = current.join("\n\n").trim();
    if (content) chunks.push(content);
  };

  for (const unit of units) {
    const unitTokens = estimateTokens(unit);
    if (unitTokens > MAX_TOKENS) {
      if (current.length > 0) {
        emit();
        current = [];
        tokens = 0;
      }
      chunks.push(...splitLong(unit));
      continue;
    }

    if (tokens + unitTokens > MAX_TOKENS && tokens >= TARGET_TOKENS / 2) {
      emit();
      current = overlapTail(current);
      tokens = estimateTokens(current.join("\n\n"));
    }

    current.push(unit);
    tokens += unitTokens;
  }

  if (current.length > 0) emit();
  return chunks;
}

function splitUnits(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function splitLong(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence;
    if (estimateTokens(next) > MAX_TOKENS && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function overlapTail(parts: string[]): string[] {
  const kept: string[] = [];
  let tokens = 0;
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const part = parts[i];
    if (!part) continue;
    const next = estimateTokens(part);
    if (tokens + next > OVERLAP_TOKENS && kept.length > 0) break;
    kept.unshift(part);
    tokens += next;
  }
  return kept;
}