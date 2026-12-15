/**
 * "Publish site": writes the content snapshot (content/payload.db, without logins or editor
 * preferences), commits it with the uploads and pushes them to GitHub, which rebuilds the live site.
 * Runs git on this computer, as you: GitHub sign-in is whatever git already uses here (GitHub
 * Desktop sets it up), and nothing else is committed.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { contentChanged, writeSnapshot } from "./snapshot";

const run = promisify(execFile);

/** What publishing commits, relative to the project folder. */
export const CONTENT_PATHS = ["content/payload.db", "public/media"];

const contentDir = (root: string) => path.join(root, "content");

export type PublishStatus =
  | { linked: false; message: string }
  | { linked: true; branch: string; upstream: string | null; changes: number; ahead: number };

export type PublishResult = { ok: boolean; message: string; commit?: string };

async function git(root: string, args: string[]) {
  const { stdout } = await run("git", args, { cwd: root, timeout: 120_000, maxBuffer: 4 * 1024 * 1024 });
  return stdout.trim();
}

function errorOutput(error: unknown): string {
  const result = error as { stderr?: string; stdout?: string };
  return [result.stderr, result.stdout, (error as Error).message]
    .filter((part): part is string => Boolean(part))
    .join("\n");
}

/** Prefer Git's actual rejection over its preceding `To github.com:…` line. */
function reason(error: unknown): string {
  const lines = errorOutput(error)
    .split("\n")
    .map((text) => text.replace(/^(?:fatal|error|hint):\s*/, "").trim())
    .filter(Boolean);
  const line =
    lines.find((text) => /\[(?:rejected|remote rejected)\]|non-fast-forward|fetch first|failed to push some refs|permission denied|authentication failed|could not read from remote/i.test(text)) ??
    lines.find((text) => !/^To\s+\S+$/i.test(text));
  return line || "git did not say why.";
}

export async function publishStatus(root: string): Promise<PublishStatus> {
  try {
    await git(root, ["rev-parse", "--show-toplevel"]);
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
    return {
      linked: false,
      message: missing
        ? "Git isn't installed on this computer. Install GitHub Desktop, then open this project folder in it."
        : "This project folder isn't a copy of the site's GitHub repository yet. Add it in GitHub Desktop first.",
    };
  }
  const branch = await git(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const files = (await git(root, ["status", "--porcelain", "--", ...CONTENT_PATHS])).split("\n").filter(Boolean);
  // edits in the editor not yet in the snapshot count once, as the snapshot file
  const pending = contentChanged(contentDir(root)) && !files.some((line) => line.endsWith("content/payload.db"));
  const changes = files.length + (pending ? 1 : 0);
  let upstream: string | null = null;
  let ahead = 0;
  try {
    upstream = await git(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]);
    ahead = Number(await git(root, ["rev-list", "--count", "@{upstream}..HEAD"])) || 0;
  } catch {
    upstream = null;
  }
  return { linked: true, branch, upstream, changes, ahead };
}

export async function publishContent(root: string, now = new Date()): Promise<PublishResult> {
  // The snapshot is written either way, so a local build has the latest content too.
  try {
    writeSnapshot(contentDir(root));
  } catch (error) {
    return { ok: false, message: `Couldn't copy your content for publishing: ${(error as Error).message}` };
  }
  const status = await publishStatus(root);
  if (!status.linked) return { ok: false, message: `${status.message} (Your content is saved for the next build.)` };
  if (!status.upstream) {
    return { ok: false, message: `The branch "${status.branch}" isn't on GitHub yet. Publish it once from GitHub Desktop, then try again.` };
  }
  if (!status.changes && !status.ahead) return { ok: true, message: "Nothing new to publish: the live site already has your latest content." };

  let commit: string | undefined;
  try {
    if (status.changes) {
      const present = CONTENT_PATHS.filter((entry) => existsSync(path.join(root, entry)));
      await git(root, ["add", "--all", "--", ...present]);
      // Only the content is committed, even if other files are staged.
      const staged = (await git(root, ["diff", "--cached", "--name-only", "--", ...CONTENT_PATHS])).split("\n").filter(Boolean);
      if (staged.length) {
        const stamp = now.toISOString().slice(0, 16).replace("T", " ");
        await git(root, ["commit", "-m", `Publish content from the editor (${stamp} UTC)`, "--", ...staged]);
        commit = await git(root, ["rev-parse", "--short", "HEAD"]);
      }
    }
  } catch (error) {
    return { ok: false, message: `Couldn't save your content to git: ${reason(error)}` };
  }
  try {
    await git(root, ["push"]);
  } catch (error) {
    const output = errorOutput(error);
    if (/\[(?:rejected|remote rejected)\]|non-fast-forward|fetch first|failed to push some refs/i.test(output)) {
      return {
        ok: false,
        commit,
        message: `Saved locally${commit ? ` (${commit})` : ""}, but this copy is behind GitHub: ${reason(error)} Sync the branch with GitHub Desktop, then retry Publish site.`,
      };
    }
    return {
      ok: false,
      commit,
      message: `Saved locally${commit ? ` (${commit})` : ""}, but sending it to GitHub failed: ${reason(error)} Try again, or use Push in GitHub Desktop.`,
    };
  }
  return { ok: true, commit, message: "Published. GitHub is rebuilding the live site; it updates in a few minutes." };
}
