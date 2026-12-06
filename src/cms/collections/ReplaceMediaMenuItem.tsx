"use client";

import { PopupList, toast, useConfig, useDocumentInfo, useField } from "@payloadcms/ui";
import { useRef, useState } from "react";

type ReplaceResponse = {
  errors?: { message?: string }[];
  message?: string;
};

/** Replaces the file on this media document, keeping its ID and existing references. */
export function ReplaceMediaMenuItem() {
  const { config } = useConfig();
  const { collectionSlug, id, isEditing } = useDocumentInfo();
  const { value: alt } = useField<string>({ path: "alt" });
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  if (collectionSlug !== "media" || !id || !isEditing) return null;

  const replaceFile = async (file: File) => {
    setBusy(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("alt", alt ?? "");

    try {
      const response = await fetch(
        `${config.serverURL}${config.routes.api}/media/${encodeURIComponent(String(id))}`,
        { method: "PATCH", credentials: "include", body: formData },
      );
      const result = (await response.json().catch(() => ({}))) as ReplaceResponse;

      if (!response.ok) {
        const message = result.errors?.map((error) => error.message).filter(Boolean).join(" ") || result.message;
        throw new Error(message || "The media file could not be replaced.");
      }

      toast.success("Media file replaced.");
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The media file could not be replaced.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PopupList.Button id="action-replace-media" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Replacing…" : "Replace file"}
      </PopupList.Button>
      <input
        ref={input}
        type="file"
        accept="image/*,video/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void replaceFile(file);
        }}
      />
    </>
  );
}
