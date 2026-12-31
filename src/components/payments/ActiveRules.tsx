import { MEDIA_RETENTION_DAYS } from "@/lib/projects/retention";

/** Aturan masa aktif — ditampilkan sebelum pembayaran (wajib dipahami user). */
export function ActiveRules({ className, extend = false }: { className?: string; extend?: boolean }) {
  return (
    <div className={className}>
      <h3 className="font-heading text-lg font-extrabold text-ink">{extend ? "Aturan perpanjangan" : "Aturan masa aktif"}</h3>
      {extend ? (
        <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm text-muted">
          <li>Masih aktif: hari baru ditambahkan ke tanggal berakhir yang sekarang.</li>
          <li>Sudah berakhir: masa aktif mulai lagi sejak pembayaran lunas.</li>
          <li>Belum pernah publish: hari ditambahkan ke hari yang tersimpan, mulai dihitung saat Publish.</li>
          <li>Link &amp; QR tetap sama. Paket Selamanya membuat link aktif tanpa tanggal berakhir.</li>
          <PhotoRule />
        </ul>
      ) : (
        <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm text-muted">
          <li>
            Masa aktif dihitung sejak kamu pertama kali klik <b className="text-ink">Publish</b>, bukan sejak bayar.
          </li>
          <li>
            Kalau <b className="text-ink">30 hari setelah bayar</b> belum publish, masa aktif berjalan otomatis.
          </li>
          <li>Setelah masa aktif habis, link menampilkan halaman &ldquo;masa aktif berakhir&rdquo;. Perpanjang kapan saja; link &amp; QR tetap sama.</li>
          <PhotoRule />
          <li>Paket Selamanya tidak punya tanggal berakhir.</li>
        </ul>
      )}
    </div>
  );
}

function PhotoRule() {
  return (
    <li>
      Foto dihapus permanen <b className="text-ink">{MEDIA_RETENTION_DAYS} hari setelah masa aktif habis</b> bila tidak diperpanjang.
    </li>
  );
}
