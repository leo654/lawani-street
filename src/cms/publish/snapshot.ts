/** Writes the published snapshot (content/payload.db) from the editor's working database. */
import { createHash } from "node:crypto";
import { existsSync, renameSync, rmSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { databaseFiles, PRIVATE_TABLES } from "../database";

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** A fingerprint of the site's content (every table but the private ones). */
function fingerprint(file: string): string {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const hash = createHash("sha256");
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as Array<{ name: string }>;
    for (const { name } of tables) {
      if (PRIVATE_TABLES.includes(name) || name === "payload_migrations") continue;
      hash.update(`\u0000${name}\u0000`);
      for (const row of db.prepare(`SELECT * FROM ${quote(name)} ORDER BY rowid`).all()) hash.update(JSON.stringify(row));
    }
    return hash.digest("hex");
  } finally {
    db.close();
  }
}

/** Whether the editor holds content the snapshot doesn't have yet. */
export function contentChanged(contentDir: string): boolean {
  const { working, published } = databaseFiles(contentDir);
  if (!existsSync(working)) return false;
  if (!existsSync(published)) return true;
  return fingerprint(working) !== fingerprint(published);
}

/**
 * Copies the working database to the snapshot (a consistent copy, even while the editor runs) and
 * empties the private tables in the copy. Returns false when there was nothing new to copy.
 */
export function writeSnapshot(contentDir: string): boolean {
  const { working, published } = databaseFiles(contentDir);
  if (!existsSync(working) || !contentChanged(contentDir)) return false;
  const temporary = `${published}.next`;
  rmSync(temporary, { force: true });
  const source = new DatabaseSync(working, { readOnly: true });
  try {
    source.exec(`VACUUM INTO '${temporary.replace(/'/g, "''")}'`);
  } finally {
    source.close();
  }
  const copy = new DatabaseSync(temporary);
  try {
    const present = new Set((copy.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>).map((row) => row.name));
    copy.exec("BEGIN");
    for (const table of PRIVATE_TABLES) if (present.has(table)) copy.exec(`DELETE FROM ${quote(table)}`);
    copy.exec("COMMIT");
    copy.exec("VACUUM");
  } finally {
    copy.close();
  }
  if (!statSync(temporary).size) throw new Error("The snapshot came out empty.");
  renameSync(temporary, published);
  return true;
}

const columnsOf = (db: DatabaseSync, schema: string, table: string) =>
  (db.prepare(`PRAGMA ${schema}.table_info(${quote(table)})`).all() as Array<{ name: string }>).map((row) => row.name);

/**
 * The other way round: copies the snapshot's content into the editor's working database, for when
 * GitHub had newer content than this editor (published from another copy). Logins, sessions and
 * editor preferences stay as they are. All or nothing: on any error the editor is left untouched.
 */
export function loadSnapshot(contentDir: string): void {
  const { working, published } = databaseFiles(contentDir);
  const db = new DatabaseSync(working);
  try {
    db.exec("PRAGMA busy_timeout = 10000");
    db.exec("PRAGMA foreign_keys = OFF");
    db.exec(`ATTACH DATABASE '${published.replace(/'/g, "''")}' AS snapshot`);
    const names = (schema: string) =>
      (db.prepare(`SELECT name FROM ${schema}.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all() as Array<{ name: string }>)
        .map((row) => row.name)
        .filter((name) => !PRIVATE_TABLES.includes(name) && name !== "payload_migrations");
    const local = new Set(names("main"));
    const tables = names("snapshot").filter((name) => local.has(name));
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const table of tables) {
        const mine = new Set(columnsOf(db, "main", table));
        const shared = columnsOf(db, "snapshot", table).filter((column) => mine.has(column)).map(quote).join(", ");
        db.exec(`DELETE FROM main.${quote(table)}`);
        if (shared) db.exec(`INSERT INTO main.${quote(table)} (${shared}) SELECT ${shared} FROM snapshot.${quote(table)}`);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    db.exec("DETACH DATABASE snapshot");
  } finally {
    db.close();
  }
}
