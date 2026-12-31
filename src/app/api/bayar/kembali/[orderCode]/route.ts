/**
 * Tujuan tombol "Kembali ke merchant" di form DOKU. Form itu biasanya berada di
 * dalam iframe halaman bayar kita, jadi halaman kecil ini membawa jendela utama
 * (bukan iframe-nya) kembali ke /bayar/<kode>. Harus publik: di dalam iframe,
 * cookie login SameSite=Lax tidak ikut terkirim pada navigasi dari DOKU.
 * Tidak membaca data apa pun dan tidak mengubah status order.
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/bayar/kembali/[orderCode]">) {
  const { orderCode } = await params;
  // Pola ketat ini juga yang membuat kode aman ditulis langsung ke HTML.
  if (!/^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/.test(orderCode)) return new Response("Pesanan tidak ditemukan", { status: 404 });

  const target = `/bayar/${orderCode}`;
  const html = `<!doctype html>
<html lang="id">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Kembali ke pesanan</title>
<body style="font-family:system-ui,sans-serif;text-align:center;padding:3rem 1rem">
<p><a href="${target}" target="_top">Kembali ke pesanan</a></p>
<script>window.top.location.replace(location.origin + "${target}");</script>
</body>
</html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
