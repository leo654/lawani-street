"use client";

import { Button, toast, useConfig } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import type { PublishResult, PublishStatus } from "./git";

const report = (result: PublishResult) => (result.ok ? toast.success(result.message) : toast.error(result.message, { duration: 12_000 }));

/**
 * The editor's "Publish site" button (top bar): sends your published content to GitHub, which
 * rebuilds the live site. Shows how much is waiting; what happened comes up as a notice.
 */
export function PublishSite() {
  const { config } = useConfig();
  const url = `${config.serverURL}${config.routes.api}/publish-site`;
  const [status, setStatus] = useState<PublishStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(url, { credentials: "include" });
      if (response.ok) setStatus(await response.json());
    } catch {
      // the editor is offline; the button still tries when pressed
    }
  }, [url]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const every = setInterval(refresh, 20_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [refresh]);

  const publish = async () => {
    setBusy(true);
    try {
      const response = await fetch(url, { method: "POST", credentials: "include" });
      report(await response.json());
    } catch {
      report({ ok: false, message: "The editor couldn't be reached. Is the site still running on this computer?" });
    }
    setBusy(false);
    refresh();
  };

  const waiting = status?.linked ? status.changes + status.ahead : 0;
  const incoming = status?.linked && status.behind ? ` GitHub has ${status.behind} newer change${status.behind === 1 ? "" : "s"}; publishing brings them in first.` : "";
  const title = !status
    ? "Send your published content to the live site"
    : !status.linked
      ? status.message
      : waiting
        ? `Unpublished changes on "${status.branch}". Publishing sends them straight to GitHub, which rebuilds the live site.${incoming}`
        : `The live site has your latest content.${incoming}`;

  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <Button buttonStyle={waiting ? "primary" : "secondary"} size="small" margin={false} disabled={busy || (status?.linked === false)} onClick={publish} tooltip={title}>
        {busy ? "Publishing…" : waiting ? `Publish site (${waiting})` : "Publish site"}
      </Button>
    </div>
  );
}
