// Cloud sync for test results (Supabase `results` table, see
// supabase/results.sql). localStorage stays the offline cache; this module
// merges cloud rows into it and pushes anything missing. Every operation
// fails soft: if the table doesn't exist yet (schema not run) or the network
// is down, the app keeps working entirely from local storage.

import { getClient } from "./auth.js";

const MAX_RESULTS = 200;
const TABLE = "results";

/** Dedupe key: one finished test per user per millisecond timestamp. */
export function resultKey(result) {
  return String(result?.timestamp ?? "");
}

/** Union of two result lists, deduped by timestamp, oldest-first, capped. */
export function mergeResults(a = [], b = []) {
  const byKey = new Map();
  for (const r of a) if (r && r.timestamp != null) byKey.set(resultKey(r), r);
  // Cloud copy wins on conflicts (same fields, but canonical).
  for (const r of b) if (r && r.timestamp != null) byKey.set(resultKey(r), r);

  return [...byKey.values()]
    .sort((x, y) => x.timestamp - y.timestamp)
    .slice(-MAX_RESULTS);
}

/** Local results that aren't in the cloud list yet. */
export function missingResults(local = [], cloud = []) {
  const known = new Set(cloud.map(resultKey));
  return local.filter((r) => r && r.timestamp != null && !known.has(resultKey(r)));
}

/** App result shape -> `results` table row. */
export function toRow(userId, r) {
  return {
    user_id: userId,
    timestamp: Number(r.timestamp),
    mode: r.mode ?? null,
    duration: r.duration != null ? Number(r.duration) : null,
    wpm: r.wpm != null ? Number(r.wpm) : null,
    raw_wpm: r.rawWpm != null ? Number(r.rawWpm) : null,
    accuracy: r.accuracy != null ? Number(r.accuracy) : null,
    consistency: r.consistency != null ? Number(r.consistency) : null,
    chars: r.chars ?? null,
  };
}

/** `results` table row -> app result shape. */
export function fromRow(row) {
  return {
    timestamp: Number(row.timestamp),
    mode: row.mode,
    duration: row.duration,
    wpm: row.wpm,
    rawWpm: row.raw_wpm,
    accuracy: row.accuracy,
    consistency: row.consistency,
    chars: row.chars,
  };
}

export async function fetchCloudResults(userId) {
  const supabase = await getClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .eq("user_id", userId)
    .order("timestamp", { ascending: true })
    .limit(MAX_RESULTS);

  if (error) return { rows: null, error };
  return { rows: (data ?? []).map(fromRow), error: null };
}

export async function insertResults(userId, results) {
  if (!results?.length) return { error: null };

  const supabase = await getClient();
  const rows = results.map((r) => toRow(userId, r));
  const { error } = await supabase
    .from(TABLE)
    .upsert(rows, { onConflict: "user_id,timestamp", ignoreDuplicates: true });

  return { error };
}

export async function deleteCloudResults(userId) {
  const supabase = await getClient();
  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq("user_id", userId);

  return { error };
}

/** True when the `results` table/schema isn't ready yet (not created, or
 *  grants missing — both fixed by running supabase/results.sql). */
export function isMissingTable(error) {
  if (!error) return false;
  const code = String(error.code ?? "");
  const message = String(error.message ?? "").toLowerCase();
  return (
    code === "42P01" ||
    code === "42501" ||
    code === "PGRST205" ||
    message.includes("permission denied") ||
    message.includes("could not find the table") ||
    (message.includes("results") && message.includes("does not exist"))
  );
}
