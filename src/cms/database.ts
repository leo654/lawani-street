/**
 * Where the editor keeps content. Two SQLite files in content/:
 *  - editor.db: the editor's working database on this computer. It also holds your login, sessions and
 *    editor preferences, so it is never committed (.gitignore).
 *  - payload.db: the published snapshot the live site is built from. "Publish site" writes it from
 *    editor.db without the private tables, then commits it.
 */
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";

export function databaseFiles(contentDir: string) {
  const override = process.env.DATABASE_URL?.startsWith("file:") ? process.env.DATABASE_URL.slice("file:".length) : null;
  return { working: override ?? path.join(contentDir, "editor.db"), published: path.join(contentDir, "payload.db") };
}

/** Tables that are about the people using the editor, not the site. */
export const PRIVATE_TABLES = [
  "users_sessions",
  "users",
  "payload_preferences_rels",
  "payload_preferences",
  "payload_locked_documents_rels",
  "payload_locked_documents",
  "payload_kv",
];

/**
 * The database URL: the published snapshot for static builds, the working copy for the editor (made
 * from the snapshot the first time). DATABASE_URL (a file: URL) stands in for the working copy.
 */
export function databaseUrl(contentDir: string, exporting: boolean): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const { working, published } = databaseFiles(contentDir);
  if (exporting) return `file:${published}`;
  if (!existsSync(working) && existsSync(published)) copyFileSync(published, working);
  return `file:${working}`;
}
