"use client";

import { useCallback, useRef, useState } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { formatCoords, parseCoords } from "@/lib/coords";
import { emptyItem } from "@/templates/editor-model";
import type { Field, ListField, ScalarField } from "@/templates/types";
import { SignaturePad, type SignaturePadHandle } from "@/templates/shared/SignaturePad";
import { AudioInput } from "./AudioInput";
import { CameraCapture } from "./CameraCapture";
import { ImageCropper } from "./ImageCropper";

/** Pesan error per path, mis. "sections.acara.daftar.0.nama". */
export type ErrorMap = Record<string, string>;

const inputClass = (error?: string) => `field ${error ? "border-accent-600" : ""}`;

function Label({ htmlFor, field }: { htmlFor: string; field: { label: string; required?: boolean } }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-bold text-ink">
      {field.label}
      {field.required ? <span className="text-accent-600"> *</span> : null}
    </label>
  );
}

function Hint({ id, help, error, count }: { id: string; help?: string; error?: string; count?: string }) {
  if (error)
    return (
      <p id={id} className="text-sm font-medium text-accent-600" role="alert">
        {error}
      </p>
    );
  if (!help && !count) return null;
  return (
    <p id={id} className="flex justify-between gap-2 text-xs text-muted">
      <span>{help}</span>
      {count ? <span className="tabular-nums">{count}</span> : null}
    </p>
  );
}

export function ScalarInput({
  field,
  value,
  onChange,
  id,
  error,
  uploadUrl,
}: {
  field: ScalarField;
  value: string;
  onChange: (value: string) => void;
  id: string;
  error?: string;
  uploadUrl: string;
}) {
  const hintId = `${id}-hint`;
  const common = { id, "aria-invalid": error ? true : undefined, "aria-describedby": hintId } as const;
  let control: React.ReactNode;
  let count: string | undefined;

  switch (field.type) {
    case "text":
      count = field.max ? `${value.length}/${field.max}` : undefined;
      control = (
        <input {...common} type="text" inputMode={field.inputMode} className={inputClass(error)} value={value} maxLength={field.max ?? 120} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
      );
      break;
    case "textarea":
      count = field.max ? `${value.length}/${field.max}` : undefined;
      control = (
        <textarea
          {...common}
          className={`${inputClass(error)} min-h-20 resize-y`}
          rows={field.rows ?? 3}
          value={value}
          maxLength={field.max ?? 2000}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "date":
      control = <input {...common} type="date" className={inputClass(error)} value={value} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "time":
      control = <input {...common} type="time" className={inputClass(error)} value={value} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "datetime":
      control = <input {...common} type="datetime-local" className={inputClass(error)} value={value} onChange={(e) => onChange(e.target.value.slice(0, 16))} />;
      break;
    case "url":
      control = <input {...common} type="url" inputMode="url" className={inputClass(error)} value={value} placeholder={field.placeholder ?? "https://"} onChange={(e) => onChange(e.target.value.trim())} />;
      break;
    case "color":
      control = (
        <div className="flex items-center gap-2">
          <input {...common} type="color" className="h-11 w-14 cursor-pointer rounded-xl border-2 border-lavender" value={value || "#7c5cff"} onChange={(e) => onChange(e.target.value)} />
          {value ? (
            <button type="button" className="text-sm font-semibold text-primary hover:underline" onClick={() => onChange("")}>
              Hapus
            </button>
          ) : null}
        </div>
      );
      break;
    case "coords": {
      const parsed = parseCoords(value);
      control = (
        <div className="grid gap-1">
          <input
            {...common}
            type="text"
            inputMode="decimal"
            className={inputClass(error)}
            value={value}
            placeholder="-6.2088, 106.8456"
            onChange={(e) => onChange(e.target.value)}
            // Link/angka yang ditempel disimpan dalam bentuk baku "lat,lng".
            onBlur={() => {
              if (parsed) onChange(formatCoords(parsed));
            }}
          />
          <span className="text-xs text-muted">
            {parsed
              ? `✓ ${parsed.lat}, ${parsed.lng}`
              : "Di Google Maps, klik kanan lokasi → klik angka koordinat untuk menyalin. Bisa juga tempel link Google Maps."}
          </span>
        </div>
      );
      break;
    }
    case "select":
      control = (
        <select {...common} className={inputClass(error)} value={value} onChange={(e) => onChange(e.target.value)}>
          {field.required ? null : <option value="">—</option>}
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "image":
      control = <ImageInput id={id} aspect={field.aspect} value={value} onChange={onChange} uploadUrl={uploadUrl} label={field.label} camera={field.camera} draw={field.draw} />;
      break;
    case "audio":
      // Rute upload suara bersebelahan dengan rute gambar projek yang sama.
      control = <AudioInput id={id} value={value} onChange={onChange} uploadUrl={uploadUrl.replace(/\/images$/, "/audio")} label={field.label} />;
      break;
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} field={field} />
      {control}
      <Hint id={hintId} help={field.help} error={error} count={count} />
    </div>
  );
}

function ImageInput({
  id,
  aspect,
  value,
  onChange,
  uploadUrl,
  label,
  camera,
  draw,
}: {
  id: string;
  aspect: number;
  value: string;
  onChange: (v: string) => void;
  uploadUrl: string;
  label: string;
  camera?: boolean;
  draw?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraUnavailable = useCallback(() => {
    setCameraOpen(false);
    setError("Kamera tidak tersedia. Pilih foto dari galeri.");
    fileRef.current?.click();
  }, []);

  const upload = async (blob: Blob) => {
    setFile(null);
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", blob, `gambar.${blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg"}`);
      const res = await fetch(uploadUrl, { method: "POST", body: form });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error ?? "Gagal mengunggah gambar.");
      onChange(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className="grid w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-lavender/60 text-2xl text-muted ring-1 ring-lavender"
        style={{ aspectRatio: String(aspect) }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- gambar Storage milik user
          <img src={value} alt={label} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true">🖼️</span>
        )}
      </div>
      <div className="grid gap-1">
        <div className="flex flex-wrap gap-2">
          {draw ? (
            <LoadingButton id={id} className="btn btn-outline px-3 py-1.5 text-sm" pending={uploading} pendingText="Mengunggah…" onClick={() => setDrawOpen(true)}>
              {value ? "Gambar ulang" : "✍️ Gambar"}
            </LoadingButton>
          ) : (
            <LoadingButton id={id} className="btn btn-outline px-3 py-1.5 text-sm" pending={uploading} pendingText="Mengunggah…" onClick={() => fileRef.current?.click()}>
              {value ? "Ganti" : "Unggah"}
            </LoadingButton>
          )}
          {camera ? (
            <button type="button" className="btn btn-outline px-3 py-1.5 text-sm" disabled={uploading} onClick={() => setCameraOpen(true)}>
              📸 Kamera
            </button>
          ) : null}
          {value && !uploading ? (
            <button type="button" className="px-2 text-sm font-semibold text-accent-600 hover:underline" onClick={() => onChange("")}>
              Hapus
            </button>
          ) : null}
        </div>
        {error ? (
          <p className="text-xs font-medium text-accent-600" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted">{draw ? "Gambar dengan jari atau mouse." : "JPG, PNG, atau WebP. Maks. 8 MB."}</p>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size > 25 * 1024 * 1024) return setError("File terlalu besar.");
          setFile(f);
        }}
      />
      {cameraOpen ? (
        <CameraCapture
          onClose={() => setCameraOpen(false)}
          onUnavailable={cameraUnavailable}
          onCapture={(f) => {
            setCameraOpen(false);
            setFile(f);
          }}
        />
      ) : null}
      {file ? <ImageCropper file={file} aspect={aspect} onCancel={() => setFile(null)} onDone={upload} /> : null}
      {drawOpen ? (
        <DrawDialog
          label={label}
          aspect={aspect}
          onCancel={() => setDrawOpen(false)}
          onDone={(blob) => {
            setDrawOpen(false);
            void upload(blob);
          }}
        />
      ) : null}
    </div>
  );
}

/** Dialog menggambar (mis. tanda tangan) untuk field gambar `draw`. Hasil PNG transparan. */
function DrawDialog({ label, aspect, onCancel, onDone }: { label: string; aspect: number; onCancel: () => void; onDone: (blob: Blob) => void }) {
  const padRef = useRef<SignaturePadHandle>(null);
  const [hasInk, setHasInk] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label={label}>
      <div className="card grid w-full max-w-lg gap-3 p-4">
        <p className="font-heading text-lg font-extrabold">{label}</p>
        <div className="overflow-hidden rounded-xl border-2 border-dashed border-lavender bg-white" style={{ aspectRatio: String(aspect) }}>
          <SignaturePad ref={padRef} onInkChange={setHasInk} label={label} />
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" className="btn btn-outline px-3 py-1.5 text-sm" onClick={() => padRef.current?.clear()} disabled={!hasInk}>
            Hapus coretan
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline px-3 py-1.5 text-sm" onClick={onCancel}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-primary px-3 py-1.5 text-sm"
              disabled={!hasInk || busy}
              onClick={async () => {
                setBusy(true);
                const blob = await padRef.current?.toBlob();
                setBusy(false);
                if (blob) onDone(blob);
              }}
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ListInput({
  field,
  value,
  onChange,
  idPrefix,
  pathPrefix,
  errors,
  uploadUrl,
}: {
  field: ListField;
  value: Record<string, string>[];
  onChange: (value: Record<string, string>[]) => void;
  idPrefix: string;
  pathPrefix: string;
  errors: ErrorMap;
  uploadUrl: string;
}) {
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item!);
    onChange(next);
  };
  const listError = errors[pathPrefix];

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 text-sm font-bold text-ink">
        {field.label} <span className="font-normal text-muted">({value.length}/{field.max})</span>
      </legend>
      {value.map((item, i) => (
        <div key={i} className="grid gap-3 rounded-2xl border-2 border-lavender bg-white/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-primary">
              {field.itemLabel} {i + 1}
            </p>
            <div className="flex gap-1">
              <IconButton label={`Naikkan ${field.itemLabel} ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </IconButton>
              <IconButton label={`Turunkan ${field.itemLabel} ${i + 1}`} disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                ↓
              </IconButton>
              <IconButton label={`Hapus ${field.itemLabel} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                ✕
              </IconButton>
            </div>
          </div>
          {field.item.map((f) => (
            <ScalarInput
              key={f.key}
              field={f}
              id={`${idPrefix}-${i}-${f.key}`}
              value={item[f.key] ?? ""}
              error={errors[`${pathPrefix}.${i}.${f.key}`]}
              uploadUrl={uploadUrl}
              onChange={(v) => onChange(value.map((it, j) => (j === i ? { ...it, [f.key]: v } : it)))}
            />
          ))}
        </div>
      ))}
      {value.length < field.max ? (
        <button type="button" className="btn btn-outline justify-self-start px-4 py-2 text-sm" onClick={() => onChange([...value, emptyItem(field)])}>
          + Tambah {field.itemLabel.toLowerCase()}
        </button>
      ) : null}
      {listError ? (
        <p className="text-sm font-medium text-accent-600" role="alert">
          {listError}
        </p>
      ) : null}
    </fieldset>
  );
}

function IconButton({ label, children, disabled, onClick }: { label: string; children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-ink hover:bg-lavender disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export function FieldInput({
  field,
  value,
  onChange,
  idPrefix,
  path,
  errors,
  uploadUrl,
}: {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  idPrefix: string;
  path: string;
  errors: ErrorMap;
  uploadUrl: string;
}) {
  if (field.type === "list") {
    return (
      <ListInput
        field={field}
        value={(value as Record<string, string>[]) ?? []}
        onChange={onChange}
        idPrefix={`${idPrefix}-${field.key}`}
        pathPrefix={path}
        errors={errors}
        uploadUrl={uploadUrl}
      />
    );
  }
  return (
    <ScalarInput field={field} id={`${idPrefix}-${field.key}`} value={(value as string) ?? ""} onChange={onChange} error={errors[path]} uploadUrl={uploadUrl} />
  );
}
