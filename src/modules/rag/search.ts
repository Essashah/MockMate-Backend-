import type { Db } from "../../lib/supabase";
import type { Embedder } from "./embed";

export type SourceHit = {
  id: string;
  sourceId: string;
  title: string;
  attribution: string;
  section: string | null;
  content: string;
  similarity: number;
};

export async function searchSources(
  db: Db,
  embed: Embedder,
  query: string,
  options: { matchCount?: number; subjectId?: string } = {},
): Promise<SourceHit[]> {
  const [embedding] = await embed([query], "query");
  if (!embedding) {
    throw new Error("Query embedding was empty.");
  }

  const { data, error } = await db.rpc("match_chunks", {
    query_embedding: JSON.stringify(embedding),
    match_count: options.matchCount ?? 5,
    filter_subject_id: options.subjectId,
  });

  if (error) {
    throw new Error(`Source search failed: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    sourceId: row.source_id,
    title: row.title,
    attribution: row.attribution,
    section: row.section,
    content: row.content,
    similarity: row.similarity,
  }));
}