"use client";

import { useEffect, useState } from "react";
import { getTemplateDefinition } from "@/templates/registry";
import type { TemplateData } from "@/templates/types";
import { PREVIEW_MESSAGE, PREVIEW_READY, type PreviewMessage } from "@/components/editor/preview-protocol";

/** Menerima data terbaru dari editor (postMessage, origin sama) lalu merender template. */
export function PreviewClient({
  componentKey,
  initialData,
  initialMusicUrl,
}: {
  componentKey: string;
  initialData: TemplateData;
  initialMusicUrl: string | null;
}) {
  const [state, setState] = useState({ data: initialData, musicUrl: initialMusicUrl });
  const def = getTemplateDefinition(componentKey);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const msg = event.data as PreviewMessage | undefined;
      if (msg?.type !== PREVIEW_MESSAGE) return;
      setState({ data: msg.data, musicUrl: msg.musicUrl });
    };
    window.addEventListener("message", onMessage);
    if (window.parent !== window) window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!def) return null;
  const { Component } = def;
  return <Component data={state.data} mode="preview" musicUrl={state.musicUrl} />;
}
