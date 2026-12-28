"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Reveal, useInView } from "@/components/motion/Reveal";
import { parseCoords } from "@/lib/coords";
import { formatDateId, formatTimeId, list, section, str, themeStyle, wibToEpoch } from "../shared/helpers";
import { DemoRibbon, MusicButton, Photo } from "../shared/parts";
import type { RenderMode, TemplateProps } from "../types";
import { benangRestuSpec } from "./spec";
import { BR_CSS } from "./styles";

type Acara = { nama: string; tanggal: string; mulai: string; selesai: string; tempat: string; keterangan: string };
type Foto = { gambar: string; keterangan: string };
type Rekening = { bank: string; nomor: string; atasNama: string };
type Warna = { warna: string; nama: string };
type Catatan = { ikon: string; judul: string; isi: string };

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTH_LONG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function ymd(value: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return m ? [+m[1]!, +m[2]!, +m[3]!] : null;
}

/** Tautan "Simpan ke Google Kalender" untuk satu acara (zona WIB). */
function calendarUrl(a: Acara, where: string): string | null {
  const d = ymd(a.tanggal);
  if (!d) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${d[0]}${pad(d[1])}${pad(d[2])}`;
  let dates: string;
  if (/^\d{2}:\d{2}$/.test(a.mulai)) {
    const [h, mi] = a.mulai.split(":").map(Number) as [number, number];
    const end = /^\d{2}:\d{2}$/.test(a.selesai) ? a.selesai.split(":").map(Number) : [Math.min(h + 2, 23), mi];
    dates = `${day}T${pad(h)}${pad(mi)}00/${day}T${pad(end[0]!)}${pad(end[1]!)}00`;
  } else {
    const next = new Date(Date.UTC(d[0], d[1] - 1, d[2] + 1));
    dates = `${day}/${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
  }
  const params = new URLSearchParams({ action: "TEMPLATE", text: a.nama, dates, ctz: "Asia/Jakarta" });
  if (a.tempat || where) params.set("location", a.tempat || where);
  if (a.keterangan) params.set("details", a.keterangan);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Nomor WA → format internasional tanpa "+" (wa.me). */
function waNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

/* ---------------------------------------------------------------- bagian kecil */

/** Benang bergelombang dengan satu simpul; "terjahit" saat terlihat. */
function Knot() {
  const { ref, inView } = useInView<SVGSVGElement>(0.6);
  return (
    <svg ref={ref} viewBox="0 0 320 46" className={`br-knot ${inView ? "on" : ""}`} aria-hidden="true">
      <path
        d="M0 23 C40 8 70 38 110 23 S140 4 152 18 C160 30 172 30 170 18 C168 8 152 10 156 24 C160 38 190 40 210 23 S280 8 320 23"
        style={{ ["--len" as string]: 420 }}
      />
      <circle cx="161" cy="21" r="3.2" />
    </svg>
  );
}

function Section({ id, kicker, title, children }: { id: string; kicker?: string; title?: string; children: ReactNode }) {
  return (
    <section id={`br-${id}`} className="br-sec">
      {kicker || title ? (
        <Reveal variant="fade" className="mb-8 text-center">
          {kicker ? <p className="br-kicker">{kicker}</p> : null}
          {title ? <h2 className="br-head mt-2 text-4xl sm:text-5xl">{title}</h2> : null}
        </Reveal>
      ) : null}
      {children}
    </section>
  );
}

function CopyButton({ value, label = "Salin", tone = "solid" }: { value: string; label?: string; tone?: "solid" | "light" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={tone === "light" ? "rounded-full px-4 py-1.5 text-sm font-semibold" : "br-btn ghost px-4 py-1.5 text-sm"}
      style={tone === "light" ? { background: "var(--t-bg)", color: "var(--t-primary)" } : undefined}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? "Tersalin ✓" : label}
    </button>
  );
}

function Icon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const paths: Record<string, ReactNode> = {
    jam: (
      <>
        <circle cx="12" cy="12" r="8.5" {...common} />
        <path d="M12 7.5V12l3 2" {...common} />
      </>
    ),
    parkir: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="4" {...common} />
        <path d="M10 16.5v-9h3a2.6 2.6 0 0 1 0 5.2h-3" {...common} />
      </>
    ),
    kamera: (
      <>
        <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3V18H4z" {...common} />
        <circle cx="12" cy="13" r="3.2" {...common} />
      </>
    ),
    anak: (
      <>
        <circle cx="12" cy="7" r="2.8" {...common} />
        <path d="M7 20v-3.5a5 5 0 0 1 10 0V20M9.5 13.5 7 11M14.5 13.5 17 11" {...common} />
      </>
    ),
    hati: <path d="M12 19s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 7a3.9 3.9 0 0 1 7 2.4C19 14.6 12 19 12 19z" {...common} />,
  };
  return (
    <span className="br-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22">
        {paths[name] ?? paths.hati}
      </svg>
    </span>
  );
}

/* ---------------------------------------------------------------- sampul */

function Bow() {
  return (
    <svg viewBox="0 0 84 52" className="br-bow" aria-hidden="true">
      <g fill="var(--t-accent)" stroke="color-mix(in srgb, var(--t-accent) 60%, #000)" strokeWidth="1.2">
        <path d="M42 24 C28 6 8 4 6 16 C4 28 24 32 42 24z" />
        <path d="M42 24 C56 6 76 4 78 16 C80 28 60 32 42 24z" />
        <path d="M40 26 L30 50 L37 46 L41 51z M44 26 L54 50 L47 46 L43 51z" />
        <ellipse cx="42" cy="24" rx="6" ry="7" />
      </g>
    </svg>
  );
}

function Gate({
  phase,
  judul,
  namaSatu,
  namaDua,
  tanggal,
  sapaan,
  onOpen,
}: {
  phase: "closed" | "opening";
  judul: string;
  namaSatu: string;
  namaDua: string;
  tanggal: string;
  sapaan: string;
  onOpen: () => void;
}) {
  return (
    <div className={`br-gate ${phase === "opening" ? "open" : ""}`} role="dialog" aria-modal="true" aria-label="Sampul undangan">
      <div className="br-door l" />
      <div className="br-door r" />
      <div className="br-ribbon" />
      <div className="br-gate-card br-gate-in">
        <Bow />
        <p className="br-kicker mt-4">{judul}</p>
        <h1 className="br-head br-gate-names mt-3">
          {namaSatu}
          <span className="br-amp">&amp;</span>
          {namaDua}
        </h1>
        {tanggal ? <p className="mt-3 text-sm font-medium">{formatDateId(tanggal)}</p> : null}
        <div className="br-band mx-auto my-5 w-40" />
        {sapaan ? <p className="br-muted text-sm">{sapaan}</p> : null}
        <button type="button" className="br-btn br-pull mt-5" onClick={onOpen} disabled={phase === "opening"}>
          Tarik pita &amp; buka undangan
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- kalender & hitung mundur */

function MonthCalendar({ date }: { date: string }) {
  const d = ymd(date);
  const { ref, inView } = useInView<HTMLDivElement>(0.5);
  if (!d) return null;
  const [y, m, day] = d;
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  return (
    <div ref={ref} className={inView ? "br-on" : ""}>
      <p className="br-head mb-4 text-center text-2xl">
        {MONTH_LONG[m - 1]} {y}
      </p>
      <div className="br-cal" role="grid" aria-label={`Kalender ${MONTH_LONG[m - 1]} ${y}, tanggal ${day} ditandai`}>
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((w) => (
          <span key={w} className="dow" role="columnheader">
            {w}
          </span>
        ))}
        {cells.map((c, i) => (
          <span key={i} className={`d ${c === day ? "mark" : ""}`} role="gridcell" aria-current={c === day ? "date" : undefined}>
            {c ?? ""}
            {c === day ? (
              <svg viewBox="0 0 50 50" className="br-ring" aria-hidden="true">
                <path d="M25 4 C40 3 47 14 46 26 C45 39 34 46 23 46 C11 45 4 36 5 24 C6 12 15 5 27 6" />
              </svg>
            ) : null}
          </span>
        ))}
      </div>
    </div>
  );
}

function Countdown({ target }: { target: string }) {
  const epoch = wibToEpoch(target);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  if (epoch === null) return null;
  if (now === null) return <div className="h-20" aria-hidden="true" />;
  const diff = Math.max(0, epoch - now);
  if (diff === 0) return <p className="br-head text-center text-2xl">Hari bahagia telah tiba</p>;
  const parts = [
    ["Hari", Math.floor(diff / 86_400_000)],
    ["Jam", Math.floor(diff / 3_600_000) % 24],
    ["Menit", Math.floor(diff / 60_000) % 60],
    ["Detik", Math.floor(diff / 1000) % 60],
  ] as const;
  return (
    <div className="br-count" role="timer" aria-live="off">
      {parts.map(([label, value]) => (
        <div key={label}>
          <b key={value} className="br-tick">
            {String(value).padStart(2, "0")}
          </b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- galeri */

function Gallery({ items }: { items: Foto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % items.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + items.length) % items.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items.length]);
  const current = open === null ? null : items[open];
  return (
    <>
      <div className="br-strip pb-8">
        {items.map((f, i) => (
          <Reveal key={i} variant="up" delay={(i % 3) * 0.08}>
            <button type="button" className="br-shot" onClick={() => setOpen(i)} aria-label={`Perbesar ${f.keterangan || `foto ${i + 1}`}`}>
              <div className="aspect-[4/5] overflow-hidden rounded-[.7rem]">
                <Photo src={f.gambar} alt={f.keterangan || `Foto ${i + 1}`} rounded=".7rem" />
              </div>
              {f.keterangan ? <p className="br-muted mt-2 truncate px-1 text-xs">{f.keterangan}</p> : null}
            </button>
          </Reveal>
        ))}
      </div>
      {current ? (
        <div className="br-light" role="dialog" aria-modal="true" aria-label="Galeri foto" onClick={() => setOpen(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <div className="aspect-[4/5] overflow-hidden rounded-2xl">
              <Photo src={current.gambar} alt={current.keterangan || "Foto"} rounded="1rem" />
            </div>
            <figcaption className="mt-3 text-center text-sm text-white/85">
              {current.keterangan} <span className="text-white/50">· {open! + 1}/{items.length}</span>
            </figcaption>
          </figure>
          {items.length > 1 ? (
            <>
              <button type="button" className="nav left-3" aria-label="Foto sebelumnya" onClick={(e) => (e.stopPropagation(), setOpen((open! - 1 + items.length) % items.length))}>
                ‹
              </button>
              <button type="button" className="nav right-3" aria-label="Foto berikutnya" onClick={(e) => (e.stopPropagation(), setOpen((open! + 1) % items.length))}>
                ›
              </button>
            </>
          ) : null}
          <button type="button" className="absolute right-4 top-4 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white" onClick={() => setOpen(null)}>
            Tutup
          </button>
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- RSVP lewat WhatsApp */

function Rsvp({ whatsapp, couple, mode }: { whatsapp: string; couple: string; mode: RenderMode }) {
  const [nama, setNama] = useState("");
  const [hadir, setHadir] = useState<"hadir" | "ragu" | "tidak">("hadir");
  const [jumlah, setJumlah] = useState("1");
  const [ucapan, setUcapan] = useState("");
  const [draft, setDraft] = useState<string | null>(null);
  const status = { hadir: "Insyaallah hadir", ragu: "Masih ragu", tidak: "Berhalangan hadir" }[hadir];
  const live = mode === "live";

  return (
    <form
      className="br-card stitch grid gap-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const text = [
          `Halo ${couple}, saya ${nama.trim()}.`,
          `Konfirmasi: ${status}${hadir === "hadir" ? ` (${jumlah} orang)` : ""}.`,
          ucapan.trim() ? `\nUcapan & doa:\n${ucapan.trim()}` : "",
        ]
          .filter(Boolean)
          .join("\n");
        if (live) window.open(`https://wa.me/${waNumber(whatsapp)}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
        else setDraft(text);
      }}
    >
      <label className="grid gap-1.5 text-sm font-medium">
        Nama Anda
        <input className="br-input" required maxLength={60} value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" />
      </label>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">Kehadiran</legend>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["hadir", "Hadir"],
              ["ragu", "Ragu"],
              ["tidak", "Berhalangan"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="cursor-pointer rounded-xl px-1 py-2.5 text-center text-[.8rem] font-semibold transition sm:text-sm"
              style={
                hadir === value
                  ? { background: "var(--t-primary)", color: "var(--t-bg)" }
                  : { background: "var(--t-bg)", boxShadow: "inset 0 0 0 1.5px color-mix(in srgb, var(--t-accent) 35%, transparent)" }
              }
            >
              <input type="radio" name="br-hadir" value={value} checked={hadir === value} onChange={() => setHadir(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {hadir === "hadir" ? (
        <label className="grid gap-1.5 text-sm font-medium">
          Jumlah tamu
          <select className="br-input" value={jumlah} onChange={(e) => setJumlah(e.target.value)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} orang
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="grid gap-1.5 text-sm font-medium">
        Ucapan &amp; doa <span className="br-muted text-xs font-normal">(opsional)</span>
        <textarea className="br-input" rows={3} maxLength={400} value={ucapan} onChange={(e) => setUcapan(e.target.value)} />
      </label>
      <button type="submit" className="br-btn w-full">
        Kirim lewat WhatsApp
      </button>
      {draft ? (
        <div className="rounded-xl p-3 text-sm" style={{ background: "var(--t-bg)" }} role="status">
          <p className="br-kicker mb-1">Contoh pesan · terkirim lewat WhatsApp setelah undangan terbit</p>
          <p className="whitespace-pre-line">{draft}</p>
        </div>
      ) : null}
    </form>
  );
}

/* ---------------------------------------------------------------- utama */

export default function BenangRestu({ data, mode, musicUrl }: TemplateProps) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">(mode === "preview" ? "open" : "closed");
  useEffect(() => {
    if (phase !== "opening") return;
    const t = setTimeout(() => setPhase("open"), 1300);
    return () => clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase !== "closed") return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [phase]);

  const sampul = section<Record<string, unknown>>(data, "sampul") ?? { visible: true };
  const pembuka = section(data, "pembuka");
  const mempelai = section(data, "mempelai");
  const hitung = section(data, "hitungMundur");
  const acara = section(data, "acara");
  const lokasi = section(data, "lokasi");
  const pedoman = section(data, "pedoman");
  const galeri = section(data, "galeri");
  const rsvp = section(data, "rsvp");
  const hadiah = section(data, "hadiah");
  const penutup = section(data, "penutup");

  const namaSatu = str(sampul.namaSatu) || "Mempelai";
  const namaDua = str(sampul.namaDua) || "Mempelai";
  const tanggal = str(sampul.tanggal);
  const kota = str(sampul.kota);
  const couple = `${namaSatu} & ${namaDua}`;
  const daftarAcara = list<Acara>(acara?.daftar);
  const fotoGaleri = list<Foto>(galeri?.foto);
  const rekening = list<Rekening>(hadiah?.rekening);
  const warna = list<Warna>(pedoman?.warna);
  const catatan = list<Catatan>(pedoman?.catatan);
  const titik = lokasi ? parseCoords(str(lokasi.titik)) : null;
  const arah = lokasi ? str(lokasi.peta) || (titik ? `https://www.google.com/maps/dir/?api=1&destination=${titik.lat},${titik.lng}` : "") : "";

  return (
    <div style={themeStyle(benangRestuSpec, data)} className="br">
      <style>{BR_CSS}</style>
      {mode === "demo" ? <DemoRibbon /> : null}

      {phase !== "open" ? (
        <Gate
          phase={phase}
          judul={str(sampul.judul) || "Undangan Pernikahan"}
          namaSatu={namaSatu}
          namaDua={namaDua}
          tanggal={tanggal}
          sapaan={str(sampul.sapaan)}
          onOpen={() => setPhase("opening")}
        />
      ) : null}

      {phase !== "closed" ? (
        <div className="br-shell">
          {/* ---------- panel mempelai (menempel di layar lebar) ---------- */}
          <aside className="br-aside br-weave">
            <div className="br-aside-inner">
              <p className="br-kicker">{str(sampul.judul) || "Undangan Pernikahan"}</p>
              <Reveal variant="pop" className="br-arch">
                <Photo src={str(sampul.foto)} alt={couple} rounded="0" />
              </Reveal>
              <h1 className="br-head br-aside-names">
                {namaSatu}
                <span className="br-amp">&amp;</span>
                {namaDua}
              </h1>
              <div className="br-band w-44" />
              <p className="text-sm font-medium">
                {tanggal ? formatDateId(tanggal) : null}
                {kota ? <span className="br-muted block">{kota}</span> : null}
              </p>
            </div>
          </aside>

          <main className="br-main">
            {pembuka ? (
              <Section id="pembuka">
                <Reveal className="grid gap-5 text-center">
                  {str(pembuka.salam) ? <p className="br-kicker">{str(pembuka.salam)}</p> : null}
                  {str(pembuka.pengantar) ? <p className="text-lg leading-relaxed">{str(pembuka.pengantar)}</p> : null}
                  {str(pembuka.kutipan) ? (
                    <figure className="br-card stitch mt-2 px-7 py-8">
                      <blockquote className="br-head text-2xl italic leading-snug">“{str(pembuka.kutipan)}”</blockquote>
                      {str(pembuka.sumber) ? <figcaption className="mt-3 text-sm font-semibold" style={{ color: "var(--t-accent)" }}>{str(pembuka.sumber)}</figcaption> : null}
                    </figure>
                  ) : null}
                </Reveal>
              </Section>
            ) : null}

            {mempelai ? (
              <>
                <Knot />
                <Section id="mempelai" kicker="Dua helai benang" title="Mempelai">
                  <div className="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
                    {[
                      { nama: str(mempelai.namaLengkapSatu) || namaSatu, ortu: str(mempelai.orangTuaSatu), foto: str(mempelai.fotoSatu), ig: str(mempelai.instagramSatu) },
                      { nama: str(mempelai.namaLengkapDua) || namaDua, ortu: str(mempelai.orangTuaDua), foto: str(mempelai.fotoDua), ig: str(mempelai.instagramDua) },
                    ].map((p, i) => (
                      <Reveal key={i} variant={i === 0 ? "left" : "right"} delay={i * 0.1} className={`br-card grid justify-items-center gap-3 p-5 text-center ${i === 1 ? "sm:mt-12" : ""}`}>
                        <div className="aspect-[3/4] w-full max-w-[13rem] overflow-hidden" style={{ borderRadius: "999px 999px 1rem 1rem" }}>
                          <Photo src={p.foto} alt={p.nama} rounded="999px 999px 1rem 1rem" />
                        </div>
                        <h3 className="br-head text-[1.7rem]">{p.nama}</h3>
                        {p.ortu ? <p className="br-muted text-sm leading-relaxed">{p.ortu}</p> : null}
                        {p.ig ? (
                          <a className="br-chip" href={`https://instagram.com/${p.ig.replace(/^@/, "")}`} target="_blank" rel="noopener noreferrer">
                            @{p.ig.replace(/^@/, "")}
                          </a>
                        ) : null}
                      </Reveal>
                    ))}
                  </div>
                </Section>
              </>
            ) : null}

            {hitung && str(hitung.target) ? (
              <>
                <Knot />
                <Section id="hitung" kicker="Simpan tanggalnya" title={str(hitung.judul) || "Hari yang kami tandai"}>
                  <Reveal variant="up" className="br-card grid gap-6 p-6 sm:p-8">
                    <MonthCalendar date={str(hitung.target)} />
                    <Countdown target={str(hitung.target)} />
                  </Reveal>
                </Section>
              </>
            ) : null}

            {daftarAcara.length ? (
              <>
                <Knot />
                <Section id="acara" kicker="Rangkaian" title="Acara">
                  <ol className="br-tl">
                    {daftarAcara.map((a, i) => {
                      const d = ymd(a.tanggal);
                      const cal = calendarUrl(a, lokasi ? str(lokasi.nama) : "");
                      return (
                        <Reveal as="li" key={i} variant="left" delay={i * 0.08} className="br-ev">
                          <div className="br-date" aria-hidden="true">
                            <span>{d ? MONTH_SHORT[d[1] - 1] : ""}</span>
                            <b>{d ? d[2] : "–"}</b>
                          </div>
                          <article className="br-card p-5">
                            <h3 className="br-head text-2xl">{a.nama}</h3>
                            <p className="mt-1 text-sm font-medium">{formatDateId(a.tanggal)}</p>
                            {a.mulai ? (
                              <p className="br-muted text-sm">
                                {formatTimeId(a.mulai)}
                                {a.selesai ? ` – ${formatTimeId(a.selesai)}` : " – selesai"}
                              </p>
                            ) : null}
                            {a.tempat ? <p className="mt-2 text-sm font-semibold">{a.tempat}</p> : null}
                            {a.keterangan ? <p className="br-muted mt-1 text-sm">{a.keterangan}</p> : null}
                            {cal ? (
                              <a href={cal} target="_blank" rel="noopener noreferrer" className="br-btn ghost mt-4 px-4 py-2 text-xs">
                                + Simpan ke kalender
                              </a>
                            ) : null}
                          </article>
                        </Reveal>
                      );
                    })}
                  </ol>
                </Section>
              </>
            ) : null}

            {lokasi && (str(lokasi.nama) || str(lokasi.alamat) || titik) ? (
              <>
                <Knot />
                <Section id="lokasi" kicker="Arah pulang ke pelaminan" title="Lokasi">
                  <Reveal variant="up" className="br-card overflow-hidden p-3">
                    {titik ? (
                      <div className="br-map">
                        <iframe
                          title={`Peta ${str(lokasi.nama) || "lokasi acara"}`}
                          src={`https://maps.google.com/maps?q=${titik.lat},${titik.lng}&z=16&output=embed`}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    ) : (
                      <div className="br-map br-weave grid place-items-center">
                        <svg viewBox="0 0 24 32" className="br-pin" aria-hidden="true">
                          <path d="M12 31s10-11 10-19A10 10 0 0 0 2 12c0 8 10 19 10 19z" fill="var(--t-primary)" />
                          <circle cx="12" cy="12" r="4" fill="var(--t-bg)" />
                        </svg>
                      </div>
                    )}
                    <div className="grid gap-1 px-3 pb-3 pt-5 text-center">
                      {str(lokasi.nama) ? <h3 className="br-head text-2xl">{str(lokasi.nama)}</h3> : null}
                      {str(lokasi.alamat) ? <p className="br-muted text-sm leading-relaxed">{str(lokasi.alamat)}</p> : null}
                      {arah ? (
                        <a href={arah} target="_blank" rel="noopener noreferrer" className="br-btn mx-auto mt-4">
                          Petunjuk arah
                        </a>
                      ) : null}
                    </div>
                  </Reveal>
                </Section>
              </>
            ) : null}

            {pedoman && (str(pedoman.busana) || warna.length || catatan.length) ? (
              <>
                <Knot />
                <Section id="pedoman" kicker="Untuk para tamu" title="Pedoman kecil">
                  {str(pedoman.busana) || warna.length ? (
                    <Reveal variant="up" className="br-card mb-5 p-6 text-center">
                      <p className="br-kicker mb-2">Busana</p>
                      {str(pedoman.busana) ? <p className="leading-relaxed">{str(pedoman.busana)}</p> : null}
                      {warna.length ? (
                        <div className="mt-5 flex flex-wrap justify-center gap-5">
                          {warna.map((w, i) => (
                            <div key={i} className="br-swatch">
                              <i style={{ backgroundColor: w.warna }} />
                              {w.nama ? <span className="br-muted">{w.nama}</span> : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </Reveal>
                  ) : null}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {catatan.map((c, i) => (
                      <Reveal key={i} variant="up" delay={(i % 2) * 0.08} className="br-card flex gap-3 p-4">
                        <Icon name={c.ikon} />
                        <div>
                          <h3 className="font-semibold">{c.judul}</h3>
                          {c.isi ? <p className="br-muted mt-0.5 text-sm leading-relaxed">{c.isi}</p> : null}
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </Section>
              </>
            ) : null}

            {fotoGaleri.length ? (
              <>
                <Knot />
                <Section id="galeri" kicker="Helai demi helai" title="Galeri">
                  <Gallery items={fotoGaleri} />
                </Section>
              </>
            ) : null}

            {rsvp && str(rsvp.whatsapp) ? (
              <>
                <Knot />
                <Section id="rsvp" kicker="Konfirmasi kehadiran" title={str(rsvp.judul) || "Akankah Anda datang?"}>
                  <Reveal variant="up" className="grid gap-4">
                    {str(rsvp.pesan) ? <p className="br-muted text-center leading-relaxed">{str(rsvp.pesan)}</p> : null}
                    {str(rsvp.batas) ? (
                      <p className="text-center text-sm font-semibold" style={{ color: "var(--t-primary)" }}>
                        Mohon konfirmasi sebelum {formatDateId(str(rsvp.batas))}
                      </p>
                    ) : null}
                    <Rsvp whatsapp={str(rsvp.whatsapp)} couple={couple} mode={mode} />
                  </Reveal>
                </Section>
              </>
            ) : null}

            {hadiah && (rekening.length || str(hadiah.alamatKado)) ? (
              <>
                <Knot />
                <Section id="hadiah" kicker="Tanda kasih" title="Titip hadiah">
                  {str(hadiah.pesan) ? (
                    <Reveal variant="fade">
                      <p className="br-muted mb-6 text-center leading-relaxed">{str(hadiah.pesan)}</p>
                    </Reveal>
                  ) : null}
                  <div className="grid gap-4">
                    {rekening.map((r, i) => (
                      <Reveal key={i} variant="tilt" delay={i * 0.08} rest="none">
                        <div className="br-gift">
                          <p className="text-xs font-bold uppercase tracking-[.25em] opacity-80">{r.bank}</p>
                          <p className="mt-3 font-mono text-2xl tracking-wider">{r.nomor}</p>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <p className="text-sm opacity-85">{r.atasNama ? `a.n. ${r.atasNama}` : ""}</p>
                            <CopyButton value={r.nomor} tone="light" />
                          </div>
                        </div>
                      </Reveal>
                    ))}
                    {str(hadiah.alamatKado) ? (
                      <Reveal variant="up" className="br-card stitch grid justify-items-center gap-3 p-6 text-center">
                        <p className="br-kicker">Kirim kado ke</p>
                        <p className="leading-relaxed">{str(hadiah.alamatKado)}</p>
                        <CopyButton value={str(hadiah.alamatKado)} label="Salin alamat" />
                      </Reveal>
                    ) : null}
                  </div>
                </Section>
              </>
            ) : null}

            {penutup ? (
              <>
                <Knot />
                <Section id="penutup">
                  <Reveal className="grid justify-items-center gap-5 text-center">
                    {str(penutup.pesan) ? <p className="text-lg leading-relaxed">{str(penutup.pesan)}</p> : null}
                    <p className="br-kicker mt-2">Kami yang berbahagia</p>
                    <p className="br-head text-5xl">{str(penutup.tandaTangan) || couple}</p>
                    {str(penutup.tagar) ? <span className="br-chip">{str(penutup.tagar)}</span> : null}
                    <div className="br-band mt-4 w-56" />
                  </Reveal>
                </Section>
              </>
            ) : null}

            <footer className={`${mode === "demo" ? "pb-28" : "pb-10"} br-muted pt-2 text-center text-xs`}>Dibuat dengan Bukado</footer>
          </main>
        </div>
      ) : null}

      <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} />
    </div>
  );
}
