import { parseEnv } from "../src/config/env";
import { createAdminClient } from "../src/lib/supabase";
import { createGeminiEmbedder } from "../src/modules/rag/embed";
import { extractTextFromFile } from "../src/modules/rag/extract";
import { ingestSource } from "../src/modules/rag/ingest";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function required(name: string): string {
  const value = arg(name);
  if (!value) {
    throw new Error(`Missing --${name}.`);
  }
  return value;
}

const file = required("file");
const title = required("title");
const license = required("license");
const attribution = required("attribution");

const env = parseEnv(process.env);
if (!env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is required to ingest a source.");
}

const text = await extractTextFromFile(file);
const result = await ingestSource(createAdminClient(env), createGeminiEmbedder(env.GEMINI_API_KEY), text, {
  title,
  license,
  attribution,
  author: arg("author"),
  url: arg("url"),
  subjectCode: arg("subject"),
});

if (result.skipped) {
  console.log(`Skipped ${title}: already ingested.`);
} else {
  console.log(`Ingested ${title}: ${result.chunks} chunks.`);
}