import type { Db } from "../../lib/supabase";

// Rows are ordered by the database so clients never have to sort.
const SUBJECT_TOPICS_SELECT =
  "id, code, name, topics(id, code, name, sort_order, syllabus_points(id, code, statement, sort_order))";

export async function listSubjects(db: Db) {
  const { data, error } = await db.from("subjects").select("id, code, name").order("code");

  if (error) {
    throw new Error(`Failed to list subjects: ${error.message}`);
  }
  return data;
}

/** Returns null when no subject has this code. */
export async function getSubjectWithTopics(db: Db, code: string) {
  const { data, error } = await db
    .from("subjects")
    .select(SUBJECT_TOPICS_SELECT)
    .eq("code", code)
    .order("sort_order", { referencedTable: "topics" })
    .order("sort_order", { referencedTable: "topics.syllabus_points" })
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load subject topics: ${error.message}`);
  }
  return data;
}
