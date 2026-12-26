import { readFile } from "node:fs/promises";
import { extname } from "node:path";

/** Load a source file as plain text. */
export async function extractTextFromFile(path: string): Promise<string> {
  const ext = extname(path).toLowerCase();
  const buffer = await readFile(path);

  if (ext === ".md" || ext === ".txt") {
    return buffer.toString("utf8");
  }

  if (ext === ".html" || ext === ".htm") {
    return htmlToText(buffer.toString("utf8"));
  }

  throw new Error(`Unsupported source type "${ext}". Use .md, .txt or .html.`);
}

export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(h[1-3])[^>]*>/gi, "\n# ")
    .replace(/<\/(h[1-3]|p|div|li|section|article)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}