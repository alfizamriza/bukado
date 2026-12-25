import type { TemplateData } from "@/templates/types";

/** Pesan editor → iframe pratinjau. */
export const PREVIEW_MESSAGE = "bukado:preview";
/** Pesan iframe → editor saat siap menerima data. */
export const PREVIEW_READY = "bukado:preview-ready";

export type PreviewMessage = { type: typeof PREVIEW_MESSAGE; data: TemplateData; musicUrl: string | null };
