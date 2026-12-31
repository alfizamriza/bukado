/** Salin teks ke clipboard. Hasil `false` berarti benar-benar gagal, jadi jangan tampilkan "Tersalin". */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

/** Cadangan untuk halaman tanpa HTTPS atau browser dalam aplikasi yang memblokir Clipboard API. */
function legacyCopy(text: string): boolean {
  const previous = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.cssText = "position:fixed;top:0;opacity:0";
  // Di luar dialog modal elemen tidak bisa difokus, jadi tempelkan di dalamnya.
  (document.querySelector("dialog:modal") ?? document.body).append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  if (previous instanceof HTMLElement) previous.focus();
  return ok;
}
