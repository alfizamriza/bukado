/** Kirim tanda tangan/harapan penerima ke server (hanya mode live). null = berhasil. */
export async function sendResponse(giftSlug: string, form: FormData): Promise<string | null> {
  try {
    const res = await fetch(`/api/janji/${encodeURIComponent(giftSlug)}`, { method: "POST", body: form });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? "Gagal mengirim. Coba lagi.";
  } catch {
    return "Koneksi terputus. Coba lagi.";
  }
}
