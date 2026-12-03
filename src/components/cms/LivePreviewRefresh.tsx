"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** In the editor's live preview, the page re-renders each time a change is saved (local editing only). */
export default function LivePreviewRefresh() {
  const router = useRouter();
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => "");
  if (!origin) return null;
  return <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />;
}
