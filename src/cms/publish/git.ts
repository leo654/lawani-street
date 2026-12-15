/**
 * "Publish site": writes the content snapshot (content/payload.db, without logins or editor
 * preferences), commits it with the uploads and sends them straight to GitHub, which rebuilds the
 * live site. Runs git on this computer, as you: GitHub sign-in is whatever git already uses here.
 *
 * No syncing by hand first. When GitHub has newer commits (code changes, a publish from another
 * copy), publishing brings them in and puts your content on top, then pushes:
 *  - content: the editor on this computer wins. If GitHub's snapshot changed too, this editor's
 *    content is what goes live. If only GitHub's changed, the editor loads it, so it shows what's live.
 *  - code you haven't committed here is set aside while syncing and put back afterwards. If GitHub
 *    changed the same files, nothing is touched and the notice names them.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { contentChanged, loadSnapshot, writeSnapshot } from "./snapshot";

const run = promisify(execFile);

/** What publishing commits, relative to the project folder. */
export const CONTENT_PATHS = ["content/payload.db", "public/media"];

const isContent = (file: string) => CONTENT_PATHS.some((entry) => file === entry || file.startsWith(`${entry}/`));

const contentDir = (root: string) => path.join(root, "content");

export type PublishStatus =
  | { linked: false; message: string }
  | { linked: true; branch: string; upstream: string | null; changes: number; ahead: number; behind: number };

export type PublishResult = { ok: boolean; message: string; commit?: string };

type Target = { remote: string; branch: string };

async function gitOutput(root: string, args: string[]) {
  return run("git", args, {
    cwd: root,
    // never stop for an editor (rebase) or a typed password: report instead
    env: { ...process.env, GIT_EDITOR: "true", GIT_TERMINAL_PROMPT: "0" },
    timeout: 180_000,
    maxBuffer: 16 * 1024 * 1024,
  });
}

async function git(root: string, args: string[]) {
  return (await gitOutput(root, args)).stdout.trim();
}

async function attempt(root: string, args: string[]) {
  try {
    return await git(root, args);
  } catch {
    return null;
  }
}

const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

const list = (files: string[]) => (files.length > 4 ? `${files.slice(0, 4).join(", ")} and ${files.length - 4} more` : files.join(", "));

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function errorOutput(error: unknown): string {
  const result = error as { stderr?: string; stdout?: string };
  return [result.stderr, result.stdout, (error as Error).message]
    .filter((part): part is string => Boolean(part))
    .join("\n");
}

/** Prefer Git's actual rejection over its preceding `To github.com:…` line. */
function reason(error: unknown): string {
  const all = errorOutput(error)
    .split("\n")
    .map((text) => text.replace(/^(?:fatal|error|hint):\s*/, "").trim())
    .filter(Boolean);
  const line =
    all.find((text) => /\[(?:rejected|remote rejected)\]|non-fast-forward|fetch first|failed to push some refs|permission denied|authentication failed|could not read from remote/i.test(text)) ??
    all.find((text) => !/^To\s+\S+$/i.test(text));
  return line || "git did not say why.";
}

const behindGitHub = (error: unknown) => /\[rejected\]|non-fast-forward|fetch first/i.test(errorOutput(error));

/** Files changed here and not committed (untracked included), from `git status -z`. */
async function uncommitted(root: string): Promise<string[]> {
  const { stdout } = await gitOutput(root, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
  const entries = stdout.split("\0");
  const files: string[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (entry.length < 4) continue;
    files.push(entry.slice(3));
    // a rename or copy is followed by its original path
    if (/^[RC]/.test(entry)) files.push(entries[++index] ?? "");
  }
  return files.filter(Boolean);
}

/** Whether git is halfway through a rebase or merge here (from an earlier attempt or by hand). */
async function midOperation(root: string): Promise<boolean> {
  for (const marker of ["rebase-merge", "rebase-apply", "MERGE_HEAD"]) {
    const where = await attempt(root, ["rev-parse", "--git-path", marker]);
    if (where && existsSync(path.resolve(root, where))) return true;
  }
  return false;
}

/** The branch on GitHub this one publishes to; links main to origin's main if that was never set up. */
async function targetOf(root: string, branch: string): Promise<Target | null> {
  const remote = await attempt(root, ["config", "--get", `branch.${branch}.remote`]);
  const merge = await attempt(root, ["config", "--get", `branch.${branch}.merge`]);
  if (remote && remote !== "." && merge) return { remote, branch: merge.replace(/^refs\/heads\//, "") };
  if (!(await attempt(root, ["remote", "get-url", "origin"]))) return null;
  const onGitHub = await attempt(root, ["ls-remote", "--heads", "origin", branch]);
  if (!onGitHub) return null;
  await git(root, ["fetch", "--quiet", "--no-tags", "origin", branch]);
  await git(root, ["branch", `--set-upstream-to=origin/${branch}`, branch]);
  return { remote: "origin", branch };
}

const count = async (root: string, range: string) => Number(await attempt(root, ["rev-list", "--count", range])) || 0;

/**
 * Rebases this branch onto GitHub's. Content conflicts keep this computer's version (in a rebase,
 * "theirs" is the commit being replayed: ours). Any other conflict undoes the whole sync.
 */
async function rebaseOntoGitHub(root: string): Promise<string | null> {
  let step: Promise<unknown> = git(root, ["rebase", "--autostash", "@{upstream}"]);
  for (let round = 0; round < 200; round++) {
    try {
      await step;
      return null;
    } catch (error) {
      if (!(await midOperation(root))) return `Couldn't bring in GitHub's changes: ${reason(error)}`;
      const conflicted = lines(await git(root, ["diff", "--name-only", "--diff-filter=U"]));
      const code = conflicted.filter((file) => !isContent(file));
      if (code.length) {
        await attempt(root, ["rebase", "--abort"]);
        return `GitHub's newer changes clash with commits on this computer in ${list(code)}. Nothing was changed; sort those files out, then publish again.`;
      }
      if (!conflicted.length) {
        // the replayed commit came out empty: GitHub already has the same change
        step = git(root, ["rebase", "--skip"]);
        continue;
      }
      for (const file of conflicted) {
        if ((await attempt(root, ["checkout", "--theirs", "--", file])) === null) await git(root, ["rm", "--quiet", "--", file]);
      }
      await git(root, ["add", "--all", "--", ...conflicted]);
      step = git(root, ["rebase", "--continue"]);
    }
  }
  await attempt(root, ["rebase", "--abort"]);
  return "Couldn't bring in GitHub's changes: the sync didn't settle. Nothing was changed.";
}

type Sync = { ok: true; broughtIn: number } | { ok: false; message: string };

/** Fetches GitHub's branch and, if it's ahead, brings its commits in under this copy's. */
async function syncWithGitHub(root: string, target: Target): Promise<Sync> {
  try {
    await git(root, ["fetch", "--quiet", "--no-tags", target.remote, target.branch]);
  } catch (error) {
    return { ok: false, message: `Couldn't reach GitHub: ${reason(error)}` };
  }
  const behind = await count(root, "HEAD..@{upstream}");
  if (!behind) return { ok: true, broughtIn: 0 };
  const incoming = lines(await git(root, ["diff", "--name-only", "--no-renames", "HEAD...@{upstream}"]));
  const clash = (await uncommitted(root)).filter((file) => incoming.includes(file));
  if (clash.length) {
    return {
      ok: false,
      message: `GitHub has newer versions of files changed on this computer but not committed: ${list(clash)}. Commit or undo those changes, then publish again.`,
    };
  }
  const failed = await rebaseOntoGitHub(root);
  return failed ? { ok: false, message: failed } : { ok: true, broughtIn: behind };
}

export async function publishStatus(root: string): Promise<PublishStatus> {
  try {
    await git(root, ["rev-parse", "--show-toplevel"]);
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
    return {
      linked: false,
      message: missing
        ? "Git isn't installed on this computer. Install GitHub Desktop (it includes git), then try again."
        : "This project folder isn't a copy of the site's GitHub repository.",
    };
  }
  const branch = await git(root, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const files = (await git(root, ["status", "--porcelain", "--", ...CONTENT_PATHS])).split("\n").filter(Boolean);
  // edits in the editor not yet in the snapshot count once, as the snapshot file
  const pending = contentChanged(contentDir(root)) && !files.some((line) => line.endsWith("content/payload.db"));
  const changes = files.length + (pending ? 1 : 0);
  const upstream = await attempt(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]);
  // as of the last time this copy heard from GitHub; publishing checks again
  const ahead = upstream ? await count(root, "@{upstream}..HEAD") : 0;
  const behind = upstream ? await count(root, "HEAD..@{upstream}") : 0;
  return { linked: true, branch, upstream, changes, ahead, behind };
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
  if (status.branch === "HEAD") return { ok: false, message: "This copy isn't on a branch right now (detached HEAD). Switch it to main, then publish." };
  if (await midOperation(root)) {
    return { ok: false, message: "Git is halfway through a rebase or merge in this folder. Finish or abort it (git rebase --abort), then publish again." };
  }
  let target: Target | null;
  try {
    target = await targetOf(root, status.branch);
  } catch (error) {
    return { ok: false, message: `Couldn't reach GitHub: ${reason(error)}` };
  }
  if (!target) return { ok: false, message: `The branch "${status.branch}" isn't on GitHub. Switch this copy to main, then publish.` };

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
  const saved = commit ? `Your content is saved on this computer (${commit}), but not published yet. ` : "";
  const snapshotAtHead = () => attempt(root, ["rev-parse", "HEAD:content/payload.db"]);
  const ownSnapshot = await snapshotAtHead();

  let broughtIn = 0;
  for (let round = 1; round <= 3; round++) {
    const sync = await syncWithGitHub(root, target);
    if (!sync.ok) return { ok: false, commit, message: `${saved}${sync.message}` };
    broughtIn += sync.broughtIn;
    const fromGitHub = broughtIn ? ` Brought in ${plural(broughtIn, "newer change")} from GitHub first.` : "";

    // the snapshot only changes in a sync when GitHub's content came in (this editor's wins any
    // clash): show it in the editor, so the next publish doesn't undo it
    let loaded = "";
    if ((await snapshotAtHead()) !== ownSnapshot && contentChanged(contentDir(root))) {
      try {
        loadSnapshot(contentDir(root));
        loaded = " GitHub had newer content, so the editor now shows it.";
      } catch (error) {
        return { ok: false, commit, message: `GitHub had newer content, but the editor couldn't load it: ${(error as Error).message}` };
      }
    }

    if (!(await count(root, "@{upstream}..HEAD"))) {
      return { ok: true, commit, message: `Nothing new to publish: the live site already has your latest content.${fromGitHub}${loaded}` };
    }
    try {
      await git(root, ["push", target.remote, `HEAD:refs/heads/${target.branch}`]);
      const sent = commit ? await git(root, ["rev-parse", "--short", "HEAD"]) : undefined;
      return { ok: true, commit: sent, message: `Published. GitHub is rebuilding the live site; it updates in a few minutes.${fromGitHub}${loaded}` };
    } catch (error) {
      // GitHub moved on while this was publishing: sync again and retry
      if (round < 3 && behindGitHub(error)) continue;
      return { ok: false, commit, message: `${saved}Sending it to GitHub failed: ${reason(error)} Try again in a moment.` };
    }
  }
  return { ok: false, commit, message: `${saved}GitHub kept changing while publishing. Try again in a moment.` };
}
