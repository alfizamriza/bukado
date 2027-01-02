"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { saveQrConfig } from "@/app/(app)/dashboard/projek/[projectId]/actions";
import { buildQrSvg, qrContrast, type QrConfig } from "@/lib/qr";
import { canDoodle } from "@/lib/qr-doodle";
import { readsBack } from "@/lib/qr-read";
import { QR_SHAPE_LABEL, QR_SHAPES, shapeAroundUnitSquare, type QrShape } from "@/lib/qr-shapes";

const STYLES: { value: QrConfig["style"]; label: string }[] = [
  { value: "rounded", label: "Bulat" },
  { value: "dots", label: "Titik" },
  { value: "square", label: "Kotak" },
];

const PRESETS: { fg: string; bg: string }[] = [
  { fg: "#2b1d5c", bg: "#ffffff" },
  { fg: "#7c5cff", bg: "#ffffff" },
  { fg: "#a8462f", bg: "#fff6ee" },
  { fg: "#4f6b4a", bg: "#f3f5ef" },
  { fg: "#000000", bg: "#ffffff" },
  { fg: "#0b5bd3", bg: "#ffffff" },
  { fg: "#d6455d", bg: "#ffffff" },
];

/** Warna gaya Coretan: tinta, kertas, dan isi gambar. */
const INKS: { label: string; fg: string; bg: string; tint: string }[] = [
  { label: "Ungu dan merah muda", fg: "#5b2290", bg: "#ffffff", tint: "#ffc9da" },
  { label: "Merah bata dan persik", fg: "#a33322", bg: "#fff6ee", tint: "#f8cdbb" },
  { label: "Biru dan kuning", fg: "#1b4b9b", bg: "#ffffff", tint: "#ffe08a" },
  { label: "Hijau dan kuning muda", fg: "#1f5c3a", bg: "#fbfaf0", tint: "#e6eb9a" },
  { label: "Hitam dan kuning", fg: "#1e1e1e", bg: "#ffffff", tint: "#ffd84d" },
  { label: "Merah tua dan merah muda", fg: "#9c1040", bg: "#fff5f7", tint: "#ffc2c9" },
];
const newSeed = () => Math.floor(Math.random() * 1_000_000);
/** Berapa kali susunan diganti sendiri bila hasilnya belum terbaca. */
const MAX_TRIES = 8;

/** Ikon kecil bentuk QR, dari poligon yang sama dengan hasil jadinya. */
function ShapeIcon({ shape }: { shape: QrShape }) {
  if (shape === "square") {
    return (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2.5" />
      </svg>
    );
  }
  const points = shapeAroundUnitSquare(shape);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return (
    <svg viewBox={`${x} ${y} ${Math.max(...xs) - x} ${Math.max(...ys) - y}`} width="28" height="28" fill="currentColor" aria-hidden="true">
      <polygon points={points.map((p) => p.map((v) => v.toFixed(3)).join(",")).join(" ")} />
    </svg>
  );
}

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Desain QR + unduh PNG/SVG. QR dibuat di browser dari link hadiah. */
export function QrDesigner({ projectId, url, slug, initial, canSave }: { projectId: string; url: string; slug: string; initial: QrConfig; canSave: boolean }) {
  const [config, setConfig] = useState(initial);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [lastDoodle, setLastDoodle] = useState<QrConfig["doodle"]>(initial.doodle);
  const [checked, setChecked] = useState<{ svg: string; ok: boolean } | null>(null);
  const tries = useRef(0);
  const svg = useMemo(() => buildQrSvg(url, config, 1024), [url, config]);
  const lowContrast = qrContrast(config) < 3;
  const doodle = canDoodle(url) ? config.doodle : undefined;
  const scans = doodle && checked?.svg === svg ? checked.ok : null;

  // Gaya Coretan dipindai setiap kali berubah; susunan yang tidak terbaca diganti sendiri.
  const drawing = Boolean(doodle);
  useEffect(() => {
    if (!drawing) return;
    let live = true;
    const timer = setTimeout(async () => {
      const ok = await readsBack(svg, url).catch(() => false);
      if (!live) return;
      if (!ok && tries.current++ < MAX_TRIES) return setConfig((c) => (c.doodle ? { ...c, doodle: { ...c.doodle, seed: newSeed() } } : c));
      setChecked({ svg, ok });
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [drawing, svg, url]);

  const update = (patch: Partial<QrConfig>) => {
    tries.current = 0;
    setConfig((c) => ({ ...c, ...patch }));
    setSaveError(null);
  };

  const updateDoodle = (patch: Partial<NonNullable<QrConfig["doodle"]>>) => doodle && update({ doodle: { ...doodle, ...patch } });
  const setDoodle = (on: boolean) => {
    if (on === drawing) return;
    setLastDoodle(config.doodle ?? lastDoodle);
    if (!on) return update({ doodle: undefined });
    const ink = INKS.find((i) => i.tint === lastDoodle?.tint) ?? INKS[0]!;
    update({ fg: ink.fg, bg: ink.bg, doodle: { says: lastDoodle?.says ?? "Kado untuk kamu", seed: lastDoodle?.seed ?? newSeed(), tint: ink.tint } });
  };

  const downloadPng = async () => {
    const img = new Image();
    const src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("render"));
      img.src = src;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 1024;
    canvas.height = img.naturalHeight || 1024;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(src);
    canvas.toBlob((b) => b && download(`qr-${slug}.png`, b), "image/png");
  };

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
      <div className="grid content-start gap-3">
        {/* SVG buatan sendiri dari data QR + label yang sudah di-escape. */}
        <div className="mx-auto w-full max-w-[320px] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary px-4 py-2 text-sm" onClick={downloadPng}>
            Unduh PNG
          </button>
          <button type="button" className="btn btn-outline px-4 py-2 text-sm" onClick={() => download(`qr-${slug}.svg`, new Blob([svg], { type: "image/svg+xml" }))}>
            Unduh SVG
          </button>
        </div>
        {drawing ? (
          <p role="status" className={`text-center text-sm font-bold ${scans === false ? "text-accent-600" : "text-ink"}`}>
            {scans === null ? "Memeriksa…" : scans ? "✓ Bisa dipindai" : "Belum terbaca. Tekan Acak gambar."}
          </p>
        ) : null}
        <p className="text-center text-xs text-muted">{drawing ? "Cetak minimal 5 cm, lalu coba pindai dengan HP sebelum dibagikan." : "Selalu coba pindai sebelum mencetak."}</p>
      </div>

      <div className="grid content-start gap-5">
        {canDoodle(url) ? (
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-bold text-ink">Jenis QR</legend>
            <div className="flex flex-wrap gap-2">
              {[false, true].map((on) => (
                <button
                  key={String(on)}
                  type="button"
                  aria-pressed={drawing === on}
                  onClick={() => setDoodle(on)}
                  className={`min-h-11 rounded-full border-2 px-4 py-1.5 text-sm font-bold ${drawing === on ? "border-primary bg-lavender/60" : "border-lavender bg-white"}`}
                >
                  {on ? "Coretan" : "Biasa"}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        {doodle ? (
          <>
            <div className="grid gap-1.5">
              <label htmlFor="qr-says" className="text-sm font-bold text-ink">
                Tulisan di dalam QR
              </label>
              <input id="qr-says" className="field" maxLength={24} value={doodle.says} onChange={(e) => updateDoodle({ says: e.target.value })} />
              <p className="text-xs text-muted">Paling rapi sampai 18 huruf. Kosongkan kalau mau gambar saja.</p>
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-bold text-ink">Warna tinta</legend>
              <div className="flex flex-wrap gap-2">
                {INKS.map((ink) => (
                  <button
                    key={ink.fg}
                    type="button"
                    aria-label={ink.label}
                    aria-pressed={config.fg === ink.fg}
                    onClick={() => update({ fg: ink.fg, bg: ink.bg, doodle: { ...doodle, tint: ink.tint } })}
                    className={`grid h-11 w-11 place-items-center rounded-full ring-2 ${config.fg === ink.fg ? "ring-primary" : "ring-lavender"}`}
                    style={{ background: ink.tint }}
                  >
                    <span className="h-5 w-5 rounded-full" style={{ background: ink.fg }} />
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <button type="button" className="btn btn-outline px-4 py-2 text-sm" onClick={() => updateDoodle({ seed: newSeed() })}>
                Acak gambar
              </button>
            </div>
          </>
        ) : (
          <>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-bold text-ink">Bentuk QR</legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {QR_SHAPES.map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    aria-pressed={config.shape === shape}
                    onClick={() => update({ shape })}
                    className={`grid justify-items-center gap-1.5 rounded-xl border-2 px-1 py-2.5 text-center text-xs font-bold leading-tight ${config.shape === shape ? "border-primary bg-lavender/60 text-primary" : "border-lavender bg-white text-muted"}`}
                  >
                    <ShapeIcon shape={shape} />
                    {QR_SHAPE_LABEL[shape]}
                  </button>
                ))}
              </div>
              {config.shape !== "square" ? (
                <p className="text-xs text-muted">Kode asli tetap utuh di tengah; titik di sekelilingnya hanya hiasan. Karena kodenya lebih kecil, cetak minimal 4 cm.</p>
              ) : null}
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-bold text-ink">Gaya titik</legend>
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    aria-pressed={config.style === s.value}
                    onClick={() => update({ style: s.value })}
                    className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold ${config.style === s.value ? "border-primary bg-lavender/60" : "border-lavender bg-white"}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-bold text-ink">Warna</legend>
              <div className="flex flex-wrap items-center gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.fg + p.bg}
                    type="button"
                    aria-label={`Warna ${p.fg} di atas ${p.bg}`}
                    onClick={() => update(p)}
                    className={`grid h-9 w-9 place-items-center rounded-full ring-2 ${config.fg === p.fg && config.bg === p.bg ? "ring-primary" : "ring-lavender"}`}
                    style={{ background: p.bg }}
                  >
                    <span className="h-4 w-4 rounded-full" style={{ background: p.fg }} />
                  </button>
                ))}
                <label className="ml-2 flex items-center gap-1 text-xs font-bold text-muted">
                  QR
                  <input type="color" value={config.fg} onChange={(e) => update({ fg: e.target.value })} className="h-8 w-10 cursor-pointer rounded" />
                </label>
                <label className="flex items-center gap-1 text-xs font-bold text-muted">
                  Latar
                  <input type="color" value={config.bg} onChange={(e) => update({ bg: e.target.value })} className="h-8 w-10 cursor-pointer rounded" />
                </label>
              </div>
              {lowContrast ? (
                <p className="text-sm font-medium text-accent-600" role="alert">
                  Warna QR dan latar terlalu mirip. QR bisa sulit dipindai.
                </p>
              ) : null}
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm font-bold text-ink">
                <input type="checkbox" className="h-4 w-4 accent-primary" checked={config.logo} onChange={(e) => update({ logo: e.target.checked })} />
                Logo kado di tengah
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-ink">
                <input type="checkbox" className="h-4 w-4 accent-primary" checked={config.frame === "card"} onChange={(e) => update({ frame: e.target.checked ? "card" : "none" })} />
                Bingkai &amp; tulisan
              </label>
            </div>

            {config.frame === "card" ? (
              <div className="grid gap-1.5">
                <label htmlFor="qr-label" className="text-sm font-bold text-ink">
                  Tulisan di bawah QR
                </label>
                <input id="qr-label" className="field" maxLength={32} value={config.label} onChange={(e) => update({ label: e.target.value })} />
              </div>
            ) : null}
          </>
        )}

        {canSave ? (
          <div className="flex items-center gap-3">
            <LoadingButton
              className="btn btn-sun px-4 py-2 text-sm"
              pending={saving}
              pendingText="Menyimpan…"
              disabled={lowContrast || scans === false}
              onClick={() =>
                startSave(async () => {
                  const r = await saveQrConfig({ projectId, config });
                  setSaveError(r.ok ? null : r.error);
                  if (r.ok) toast("Desain QR tersimpan.");
                })
              }
            >
              Simpan desain
            </LoadingButton>
            {saveError ? (
              <span className="text-sm font-medium text-accent-600" role="alert">
                {saveError}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
