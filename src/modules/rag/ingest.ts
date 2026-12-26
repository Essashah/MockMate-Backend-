import type { Db } from "../../lib/supabase";
import { chunkText, hashContent } from "./chunk";
import type { Embedder } from "./embed";

export type SourceMeta = {
  title: string;
  author?: string;
  license: string;
  attribution: string;
  url?: string;
  subjectCode?: string;
};

export type IngestResult = {
  sourceId: string;
  chunks: number;
  skipped: boolean;
};

export async function ingestSource(
  db: Db,
  embed: Embedder,
  text: string,
  meta: SourceMeta,
): Promise<IngestResult> {
  const contentHash = hashContent(text);
  const chunks = chunkText(text);
  if (chunks.length === 0) {
    throw new Error("Source produced no chunks.");
  }

  const subjectId = meta.subjectCode ? await lookupSubjectId(db, meta.subjectCode) : null;

  const existing = await db
    .from("sources")
    .select("id, content_hash")
    .eq("title", meta.title)
    .eq("license", meta.license)
    .maybeSingle();

  if (existing.error) {
    throw new Error(`Failed to look up source: ${existing.error.message}`);
  }

  if (existing.data?.content_hash === contentHash) {
    return { sourceId: existing.data.id, chunks: 0, skipped: true };
  }

  const sourceId = existing.data?.id ?? crypto.randomUUID();
  const upsert = await db.from("sources").upsert(
    {
      id: sourceId,
      subject_id: subjectId,
      title: meta.title,
      author: meta.author ?? null,
      license: meta.license,
      attribution: meta.attribution,
      url: meta.url ?? null,
      content_hash: contentHash,
    },
    { onConflict: "title,license" },
  );

  if (upsert.error) {
    throw new Error(`Failed to save source: ${upsert.error.message}`);
  }

  const embeddings = await embed(
    chunks.map((chunk) => chunk.content),
    "document",
  );

  const removed = await db.from("source_chunks").delete().eq("source_id", sourceId);
  if (removed.error) {
    throw new Error(`Failed to replace chunks: ${removed.error.message}`);
  }

  const rows = chunks.map((chunk, index) => {
    const embedding = embeddings[index];
    if (!embedding) throw new Error(`Missing embedding for chunk ${index}.`);
    return {
      source_id: sourceId,
      content: chunk.content,
      section: chunk.section,
      embedding: JSON.stringify(embedding),
      tokens: chunk.tokens,
      content_hash: chunk.contentHash,
    };
  });

  // Insert in batches so a large book does not exceed the request size.
  for (let offset = 0; offset < rows.length; offset += 50) {
    const inserted = await db.from("source_chunks").insert(rows.slice(offset, offset + 50));
    if (inserted.error) {
      throw new Error(`Failed to save chunks: ${inserted.error.message}`);
    }
  }

  return { sourceId, chunks: rows.length, skipped: false };
}

async function lookupSubjectId(db: Db, code: string): Promise<string> {
  const { data, error } = await db.from("subjects").select("id").eq("code", code).maybeSingle();
  if (error) throw new Error(`Failed to look up subject: ${error.message}`);
  if (!data) throw new Error(`No subject has code ${code}.`);
  return data.id;
}
