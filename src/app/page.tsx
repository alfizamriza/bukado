import type { CSSProperties } from "react";
import Link from "next/link";
import { GiftIntro } from "@/components/brand/GiftIntro";
import { TemplateCard } from "@/components/catalog/TemplateCard";
import { HomeMotion } from "@/components/home/HomeMotion";
import s from "@/components/home/home.module.css";
import { PriceChecklist } from "@/components/home/PriceChecklist";
import { Doodle, HeroIllustration, Illustration, type DoodleName } from "@/components/meja/Doodle";
import { Reveal } from "@/components/motion/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { MEDIA_RETENTION_DAYS } from "@/lib/projects/retention";
import { getCatalog, type Catalog } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { QR_SHAPE_LABEL, QR_SHAPES } from "@/lib/qr-shapes";

const STEPS: { art: DoodleName; title: string; text: string; tilt: string }[] = [
  { art: "kado", title: "Pilih", text: "Undangan, ucapan, atau hadiah. Coba demonya dulu, gratis.", tilt: "-2deg" },
  { art: "surat", title: "Edit", text: "Ganti teks, foto, warna, font & musik. Draft tersimpan otomatis.", tilt: "1.5deg" },
  { art: "qr", title: "Bagikan", text: "Dapat link sendiri + QR cantik siap cetak.", tilt: "-1deg" },
  { art: "hati", title: "Selamanya", text: "Kenangan tanpa tanggal kedaluwarsa. Link & QR tetap sama.", tilt: "2deg" },
];

/** Coretan di kiri dan kanan lembar surat (layar lebar saja). */
const SIDE_DOODLES: { name: DoodleName; drift: number; style: CSSProperties }[] = [
  { name: "kaset", drift: 0.22, style: { left: 6, top: 250, rotate: "-8deg" } },
  { name: "bunga", drift: 0.4, style: { right: 8, top: 160, rotate: "8deg" } },
  { name: "kue", drift: -0.12, style: { right: 6, top: 610, rotate: "-6deg" } },
  { name: "kamera", drift: 0.16, style: { left: 4, top: 780, rotate: "8deg" } },
];

const TILTS = ["-3deg", "2deg", "-1.5deg", "3deg"];

export default async function HomePage() {
  // Katalog di-cache bersama; kalau DB belum siap, beranda tetap tampil tanpa data katalog.
  const catalog: Catalog | null = await getCatalog().catch(() => null);
  const templates = catalog?.templates ?? [];
  const picks = [...templates.filter((t) => t.isFeatured), ...templates.filter((t) => !t.isFeatured)].slice(0, 4);
  const paid = templates.filter((t) => !t.isFree);
  const cheapestDay = paid.length ? Math.min(...paid.map((t) => t.effectivePricePerDay)) : null;
  const lifetimes = paid.flatMap((t) => (t.lifetimePrice !== null ? [t.lifetimePrice] : []));
  const lifetimeText = lifetimes.length ? ` (mulai ${formatRupiah(Math.min(...lifetimes))})` : "";

  return (
    <div className="meja flex min-h-screen flex-col overflow-x-clip">
      <GiftIntro />
      <HomeMotion />
      <SiteHeader />

      <main className={s.main}>
        {SIDE_DOODLES.map((d) => (
          <div key={d.name} className={s.side} style={d.style} data-parallax={d.drift}>
            <Doodle name={d.name} className="h-full w-full" />
          </div>
        ))}

        <div className={`sheet ${s.letter}`}>
          <section className={`paper-grid ${s.hero}`}>
            <div>
              <p className={s.kicker}>Undangan, kartu ucapan &amp; hadiah digital. Cukup kirim link + QR.</p>
              <h1 className={s.title}>
                Scan,
                <br />
                buka,
                <br />
                <span className={s.hand}>senyum!</span>
              </h1>
              <div className={s.actions}>
                <Link href="/katalog" className="btn btn-primary">
                  Lihat katalog
                </Link>
                <Link href="#momen" className="btn btn-outline">
                  Pilih momen
                </Link>
              </div>
            </div>
            <HeroIllustration className={`${s.red} ${s.heroArt}`} />
          </section>
          <div className={s.fold} />
          <section className={s.steps} id="langkah">
            <Reveal variant="left">
              <h2 className={`${s.h2} ${s.red}`}>Bikin kado digital cuma 3 langkah</h2>
              <p className={s.lead}>Tanpa coding, tanpa ribet. Edit dari HP, lihat hasilnya langsung, lalu bagikan.</p>
            </Reveal>
            <div className={s.notes}>
              {STEPS.map((step, i) => (
                <Reveal key={step.title} variant="up" delay={i * 0.08}>
                  <div className={s.note} style={{ "--tilt": step.tilt } as CSSProperties} data-spotlight>
                    <Doodle name={step.art} className={s.noteArt} />
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal variant="grow" className={s.bushesSlot}>
              <Illustration name="semak-bunga" className={s.bushes} />
            </Reveal>
          </section>
        </div>

        <section className={s.section} id="momen">
          <Reveal variant="left">
            <h2 className={s.h2}>Ada template untuk tiap momen</h2>
            <p className={s.lead}>Cukup masuk untuk mencoba semua demo. Bayar hanya saat mau dipakai.</p>
          </Reveal>
          {catalog?.categories.length ? (
            <nav aria-label="Pilih momen" className={s.moments}>
              {catalog.categories.map((c) => (
                <Link key={c.id} href={`/katalog?kategori=${c.slug}`} className="btn btn-ghost px-4 py-2.5">
                  {c.name}
                </Link>
              ))}
            </nav>
          ) : null}
          <div className={s.table} data-spotlight>
            <Doodle name="kucing" className={s.cat} />
            {picks.length ? (
              <div className={s.polaroids}>
                {picks.map((t, i) => (
                  <Reveal key={t.id} variant="drop" delay={i * 0.1} className="h-full">
                    <div className={s.tilt} data-tilt data-spotlight data-cursor-label="Lihat">
                      <TemplateCard template={t} index={i} tilt={TILTS[i]} />
                    </div>
                  </Reveal>
                ))}
              </div>
            ) : (
              <p>
                Katalog sedang disiapkan.{" "}
                <Link href="/katalog" className="font-bold underline">
                  Buka katalog
                </Link>
              </p>
            )}
          </div>
        </section>

        <section id="paket">
          <Reveal variant="up">
            <div className={s.price} data-spotlight>
              <h2 className={`${s.h2} ${s.red}`}>{cheapestDay !== null ? `Mulai ${formatRupiah(cheapestDay)} per hari` : "Bayar sesuai kebutuhan"}</h2>
              <PriceChecklist
                rows={["Coba semua demo gratis", `Paket 7 hari, 30 hari, 1 tahun, atau Selamanya${lifetimeText}`, "Link & QR tetap sama saat diperpanjang"]}
              />
              <div className={s.priceMore}>
                <Link href="/katalog" className="btn btn-primary">
                  Pilih template
                </Link>
              </div>
            </div>
          </Reveal>
          <p className={s.rules}>
            <b>Aturan masa aktif:</b> dihitung sejak kamu pertama kali klik <b>Publish</b>. Kalau 30 hari setelah bayar belum publish, masa aktif berjalan
            otomatis. Setelah habis, foto disimpan {MEDIA_RETENTION_DAYS} hari lalu dihapus. Link &amp; QR tetap sama saat diperpanjang.
          </p>
        </section>

        <section className={s.section} id="qr">
          <Reveal variant="left">
            <h2 className={s.h2}>QR-nya juga lucu</h2>
            <p className={s.lead}>Pilih bentuk, warna, dan logo. Kode aslinya utuh di tengah, jadi tetap terbaca kamera HP. Unduh PNG atau SVG.</p>
          </Reveal>
          <div className={s.qrRow}>
            {QR_SHAPES.filter((shape) => shape !== "square").map((shape, i) => (
              <Reveal key={shape} variant="pop" delay={i * 0.08} className={s.qrItem}>
                <div className={s.tilt} data-tilt>
                  {/* eslint-disable-next-line @next/next/no-img-element -- SVG dari route sendiri */}
                  <img src={`/api/qr-contoh/${shape}.svg`} alt={`Contoh QR bentuk ${QR_SHAPE_LABEL[shape].toLowerCase()}`} width={300} height={300} loading="lazy" />
                </div>
                {QR_SHAPE_LABEL[shape]}
              </Reveal>
            ))}
          </div>
          <p className={s.qrNote}>Coba scan: contoh di atas membuka katalog Bukado. QR kadomu dibuat saat kamu publish.</p>
        </section>

        <section className={s.end}>
          <Doodle name="balon" className={s.party} style={{ left: 30, rotate: "-8deg" }} />
          <Doodle name="terompet" className={s.party} style={{ right: 30 }} />
          <Reveal variant="pop" as="h2" className={s.h2}>
            Siap bikin seseorang <span className={`${s.hand} ${s.red}`}>senyum?</span>
          </Reveal>
          <div className={s.actions}>
            <Link className="btn btn-primary" href="/katalog">
              Lihat katalog
            </Link>
            <Link className="btn btn-ghost" href="/daftar">
              Daftar gratis
            </Link>
          </div>
          <Reveal variant="grow" className={s.bushesSlot}>
            <Illustration name="semak-bunga" className={s.bushes} />
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
