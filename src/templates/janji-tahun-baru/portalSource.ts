import starfieldSource from "./threeui/star-portal/starfieldSource";

const AUTHORED_LABEL = "Begin the journey";

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Salinan dokumen Star Portal untuk satu kado: label tombol holografik diganti teks penutup,
 * dan klik tombol dikirim ke halaman induk (iframe ber-sandbox tanpa same-origin, jadi
 * induk memverifikasi lewat `event.source`). Selebihnya dokumen asli tidak berubah.
 */
export function buildPortalSource(label: string): string {
  if (!starfieldSource.includes(AUTHORED_LABEL)) throw new Error("Star Portal source changed: button label not found");
  const bridge = `<script data-bukado-bridge>
document.addEventListener('click', function (event) {
  var button = event.target && event.target.closest ? event.target.closest('.holo-btn') : null;
  if (!button) return;
  event.preventDefault();
  try { window.parent.postMessage({ bukadoPortal: 'go' }, '*'); } catch (error) {}
}, true);
</script>`;
  return starfieldSource.replace(AUTHORED_LABEL, escapeHtml(label)).replace(/<\/body>/i, `${bridge}</body>`);
}
