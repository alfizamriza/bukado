import type { CSSProperties } from "react";
import Link from "next/link";
import { brand } from "@brand";
import { GiftIntro } from "@/components/brand/GiftIntro";
import { TemplateCard, TemplateThumb } from "@/components/catalog/TemplateCard";
import {
  CategoryIcon,
  EnvelopeArt,
  GiftArt,
  HomeSymbols,
  LogoUse,
  PhoneArt,
  QR_FRAMES,
  QrFrameArt,
  RibbonArt,
  StepArt,
  Wave,
} from "@/components/home/art";
import { CountUp, HomeEffects } from "@/components/home/HomeEffects";
import { MomentShowcase, type MomentBook } from "@/components/home/MomentShowcase";
import s from "@/components/home/home.module.css";
import { Reveal } from "@/components/motion/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalog, type Catalog } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { templateRegistry } from "@/templates/registry";

const CATEGORY_COPY: Record<string, { emoji: string; meta: string }> = {
  undangan: { emoji: "💍", meta: "Pernikahan · lamaran · syukuran" },
  ucapan: { emoji: "🎂", meta: "Ulang tahun · wisuda · terima kasih" },
  hadiah: { emoji: "🎁", meta: "Anniversary · kejutan · rindu" },
};

/** Isi "buku" per kategori di bagian Momen (MomentShowcase). */
const MOMENT_COPY: Record<string, { subtitle: string; footer: string; description: string; color: string }> = {
  undangan: {
    subtitle: "Kabar bahagia, dibuka dengan anggun",
    footer: "Pernikahan · Lamaran · Syukuran",
    description: "Undangan digital dengan cerita, foto, dan musik pilihanmu. Tamu cukup membuka satu link atau scan QR, dari HP mana saja.",
    color: "var(--brand-accent)",
  },
  ucapan: {
    subtitle: "Kata-kata yang sampai tepat waktu",
    footer: "Ulang tahun · Wisuda · Terima kasih",
    description: "Kartu ucapan interaktif untuk momen yang layak dirayakan. Tulis pesanmu, tambahkan foto dan lagu, lalu kirim lewat link.",
    color: "var(--brand-sun)",
  },
  hadiah: {
    subtitle: "Kejutan kecil yang diingat lama",
    footer: "Anniversary · Kejutan · Rindu",
    description: "Kado digital penuh kenangan: foto, surat, dan animasi yang dibuka pelan-pelan oleh orang tersayang.",
    color: "var(--brand-primary)",
  },
};

const ROMAN = ["I", "II", "III"];

function momentBooks(catalog: Catalog | null): MomentBook[] {
  const categories = catalog?.categories.length ? catalog.categories : FALLBACK_CATEGORIES;
  const templates = catalog?.templates ?? [];
  return categories.slice(0, 3).map((cat, i) => {
    const copy = MOMENT_COPY[cat.slug] ?? { subtitle: cat.description ?? "", footer: CATEGORY_COPY[cat.slug]?.meta ?? "", description: cat.description ?? "", color: "var(--brand-primary)" };
    const list = templates.filter((t) => t.category.slug === cat.slug);
    const paid = list.filter((t) => !t.isFree).map((t) => t.effectivePricePerDay);
    const first = list.find((t) => t.isFeatured) ?? list[0];
    return {
      slug: cat.slug,
      name: cat.name,
      kicker: `Momen · ${ROMAN[i] ?? i + 1}`,
      subtitle: copy.subtitle,
      footer: copy.footer,
      description: copy.description,
      color: copy.color,
      cover: first ? <TemplateThumb template={first} /> : <CategoryIcon kind={cat.slug} />,
      count: cat.templateCount,
      priceLabel: paid.length ? `mulai ${formatRupiah(Math.min(...paid))}/hari` : list.length ? "Gratis" : null,
      templates: list.slice(0, 4).map((t) => ({
        slug: t.slug,
        name: t.name,
        tagline: t.tagline,
        price: t.isFree ? "Gratis" : `mulai ${formatRupiah(t.effectivePricePerDay)}/hari`,
      })),
    };
  });
}

const STEPS = [
  { over: "LANGKAH", title: "Pilih 🎁", tag: "01", text: "Undangan, ucapan, atau hadiah. Coba demonya dulu, gratis.", rot: "-4deg" },
  { over: "LANGKAH", title: "Edit ✏️", tag: "02", text: "Ganti teks, foto, warna, font & musik. Draft tersimpan otomatis.", rot: "2deg" },
  { over: "LANGKAH", title: "Bagikan 🔗", tag: "03", text: `Dapat link ${brand.domain}/nama-kamu + QR cantik siap cetak.`, rot: "-3deg" },
  { over: "BONUS", title: "Selamanya ♾️", tag: "∞", text: "Kenangan tanpa tanggal kedaluwarsa. Link & QR tetap sama.", rot: "4deg" },
] as const;

/** Jumlah bagian terbanyak yang bisa diatur di satu template. */
const MAX_SECTIONS = Math.max(...[...templateRegistry.values()].map((d) => d.schema.sections.length));

export default async function HomePage() {
  // Katalog di-cache bersama; kalau DB belum siap, beranda tetap tampil tanpa data katalog.
  const catalog: Catalog | null = await getCatalog().catch(() => null);
  const templates = catalog?.templates ?? [];
  const featured = templates.filter((t) => t.isFeatured).slice(0, 3);
  const cheapestDay = templates.some((t) => !t.isFree) ? Math.min(...templates.filter((t) => !t.isFree).map((t) => t.effectivePricePerDay)) : null;
  const lifetimes = templates.flatMap((t) => (t.lifetimePrice !== null && !t.isFree ? [t.lifetimePrice] : []));
  const cheapestLifetime = lifetimes.length ? Math.min(...lifetimes) : null;

  return (
    <div className={s.page}>
      <GiftIntro />
      <HomeSymbols />
      <HomeEffects progressClass={s.progress} />
      <SiteHeader />

      <main>
        {/* ================= HERO ================= */}
        <section className={s.hero}>
          <div className={s.stage}>
            <EnvelopeArt className={`${s.prop} ${s.propEnv} ${s.bob} ${s.slow}`} />
            <div className={`${s.prop} ${s.propGift}`} data-parallax="0.18">
              <GiftArt lidClass={s.lid} />
            </div>
            <div className={`${s.prop} ${s.propRibbon}`} data-parallax="0.08">
              <RibbonArt />
            </div>
            <div className={`${s.prop} ${s.propPhone}`} data-parallax="0.32">
              <PhoneArt scanClass={s.scanLine} />
            </div>
            <span className={s.float} style={{ left: "22%", top: -30, width: 28 }} data-parallax="-0.4" aria-hidden="true">
              <svg viewBox="0 0 24 24" className={s.bob} fill="#FFB547">
                <use href="#hk-star" />
              </svg>
            </span>
            <span className={s.float} style={{ right: "20%", top: 40, width: 22 }} data-parallax="-0.3" aria-hidden="true">
              <svg viewBox="0 0 24 24" className={`${s.bob} ${s.slow}`} fill="#FF5FA2">
                <use href="#hk-heart" />
              </svg>
            </span>

            <div className={s.deviceWrap} data-device="">
              <div className={s.device}>
                <div className={s.screen}>
                  <div className={s.tabLogo}>
                    <svg width="34" height="34" aria-hidden="true">
                      <use href="#hk-logo" />
                    </svg>
                    {brand.name}
                  </div>
                  <div className={s.tabCta}>
                    <Link href="/katalog">Katalog</Link>
                    <Link href="/daftar">Mulai</Link>
                  </div>
                  <p className={s.kicker}>
                    Undangan, kartu ucapan &amp; hadiah digital — cukup kirim <b>link + QR</b>
                  </p>
                  <h1 className={s.title}>
                    <span className={s.word} style={{ "--i": 0 } as CSSProperties}>
                      Scan,
                    </span>{" "}
                    <span className={`${s.word} ${s.pink}`} style={{ "--i": 1 } as CSSProperties}>
                      buka,
                    </span>
                    <br />
                    <span className={s.word} style={{ "--i": 2 } as CSSProperties}>
                      senyum
                    </span>
                    <span className={s.bang}>!</span>
                  </h1>
                  <span className={s.subtitle}>{"{ siap dalam 5 menit }"}</span>
                  <div className={s.heroBtns}>
                    <Link href="/katalog" className="btn btn-sun">
                      Lihat katalog
                    </Link>
                    <Link href="#momen" className="btn btn-ghost">
                      Pilih momen
                    </Link>
                  </div>
                </div>
              </div>
              <div className={s.neck} />
              <div className={s.foot}>
                <a href="#langkah">Cara kerja &amp; aturan masa aktif ›</a>
              </div>
            </div>
          </div>
        </section>

        {/* ================= LANGKAH ================= */}
        <section className={s.steps} id="langkah">
          <Reveal>
            <h2 className={s.h2}>
              Bikin kado digital cuma <em>3</em> langkah!
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className={s.lead}>Tanpa coding, tanpa ribet. Edit dari HP, lihat hasilnya langsung, lalu bagikan.</p>
          </Reveal>

          <div className={s.tray}>
            <div className={s.cards}>
              {STEPS.map((step, i) => (
                <Reveal key={step.tag} variant="tilt" delay={i * 0.12}>
                  <article className={`${s.card} ${i === 3 ? s.cardBonus : ""}`} style={{ "--rot": step.rot } as CSSProperties}>
                    <div className={s.over}>{step.over}</div>
                    <h3>{step.title}</h3>
                    <span className={s.ribbonTag} style={i === 3 ? { background: "var(--brand-sun)" } : undefined}>
                      {step.tag}
                    </span>
                    <StepArt step={(i + 1) as 1 | 2 | 3 | 4} className={s.cardArt} />
                    <p>{step.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            <div className={s.cardActions}>
              <Reveal delay={0.1}>
                <small>
                  Template tersedia <CountUp to={templates.length || templateRegistry.size} className={s.count} />
                </small>
                <Link className={`btn ${s.btnDeep}`} href="/katalog">
                  Lihat katalog
                </Link>
              </Reveal>
              <Reveal delay={0.2}>
                <small>
                  Bagian bisa diatur <CountUp to={MAX_SECTIONS} className={s.count} />
                </small>
                <Link className={`btn ${s.btnDeep}`} href={featured[0] ? `/demo/${featured[0].slug}` : "/katalog"}>
                  Coba demo
                </Link>
              </Reveal>
              <Reveal delay={0.3}>
                <small>
                  Bentuk QR <CountUp to={QR_FRAMES.length} className={s.count} />
                </small>
                <a className={`btn ${s.btnDeep}`} href="#qr">
                  Desain QR
                </a>
              </Reveal>
              <Reveal delay={0.4}>
                <small>
                  Masa aktif hari <span className={s.count}>∞</span>
                </small>
                <a className="btn btn-sun" href="#paket">
                  Lihat harga
                </a>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ================= MOMEN ================= */}
        <Wave from="var(--brand-primary)" to="var(--brand-primary-800)" />
        <MomentShowcase
          heading={
            <>
              Ada template untuk <em>tiap</em> momen!
            </>
          }
          lead={
            <>
              Semua template bisa dicoba tanpa login. <b>Bayar hanya saat mau dipakai.</b>
            </>
          }
          books={momentBooks(catalog)}
        />

        {/* ================= UNGGULAN + HARGA ================= */}
        <Wave from="var(--brand-primary-800)" to="var(--brand-bg)" shape="smooth" />
        <section className={s.featured} id="paket">
          <Reveal>
            <h2 className={s.h2}>
              Template <em>favorit</em> minggu ini
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className={s.lead}>Pilih paket 7 hari, 30 hari, 1 tahun, Selamanya — atau atur sendiri jumlah harinya.</p>
          </Reveal>

          {featured.length ? (
            <div className={s.featuredGrid}>
              {featured.map((t, i) => (
                <Reveal key={t.id} variant="drop" delay={i * 0.1}>
                  <TemplateCard template={t} />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="text-muted">
              Katalog sedang disiapkan.{" "}
              <Link href="/katalog" className="font-bold text-primary underline">
                Buka katalog
              </Link>
            </p>
          )}

          {cheapestDay !== null ? (
            <Reveal className={s.priceStrip}>
              <div className={s.priceChip}>
                Harga mulai
                <b>{formatRupiah(cheapestDay)}/hari</b>
              </div>
              {cheapestLifetime !== null ? (
                <div className={`${s.priceChip} ${s.priceChipForever}`}>
                  Paket Selamanya mulai
                  <b>{formatRupiah(cheapestLifetime)}</b>
                </div>
              ) : null}
            </Reveal>
          ) : null}

          <Reveal className={s.rules}>
            <svg width="54" height="54" viewBox="0 0 64 64" style={{ flex: "none" }} aria-hidden="true">
              <LogoUse size={64} />
            </svg>
            <div>
              <b>Aturan masa aktif:</b> dihitung sejak kamu pertama kali klik <b>Publish</b>. Kalau 30 hari setelah bayar belum publish, masa aktif
              berjalan otomatis. Setelah habis, data disimpan 30 hari supaya bisa diperpanjang dengan link &amp; QR yang sama.
            </div>
          </Reveal>
        </section>

        {/* ================= QR ================= */}
        <Wave from="var(--brand-bg)" to="var(--brand-accent)" shape="smooth-alt" />
        <section className={s.qr} id="qr">
          <Reveal>
            <h2 className={s.h2}>
              QR-nya juga <em>lucu</em>!
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className={s.lead}>Pilih bingkai, warna, dan logo. Area kode tidak dipotong, jadi tetap terbaca kamera HP. Unduh PNG atau SVG.</p>
          </Reveal>
          <div className={s.qrRow}>
            {QR_FRAMES.map((f, i) => (
              <Reveal key={f.name} variant="pop" delay={i * 0.08} className={s.qrItem}>
                <QrFrameArt index={i} />
                {f.name}
              </Reveal>
            ))}
          </div>
          <p className={s.qrNote}>Pola di atas hanya hiasan. QR asli dibuat saat kamu publish.</p>
        </section>

        {/* ================= CTA ================= */}
        <section className={s.final}>
          <Reveal variant="pop">
            <h2 className={s.h2}>
              Siap bikin seseorang <em>senyum</em>?
            </h2>
          </Reveal>
          <Reveal delay={0.15} className={s.finalBtns}>
            <Link className="btn btn-sun" href="/katalog">
              Lihat katalog
            </Link>
            <Link className="btn btn-ghost" href="/daftar">
              Daftar gratis
            </Link>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/** Dipakai bila katalog belum bisa dimuat (mis. migrasi belum dijalankan). */
const FALLBACK_CATEGORIES = [
  { slug: "undangan", name: "Undangan", description: null, templateCount: 0 },
  { slug: "ucapan", name: "Ucapan", description: null, templateCount: 0 },
  { slug: "hadiah", name: "Hadiah", description: null, templateCount: 0 },
];
