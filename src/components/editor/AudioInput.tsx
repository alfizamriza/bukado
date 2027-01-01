"use client";

import { useEffect, useRef, useState } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { encodeVoice, VOICE_MAX_SECONDS, VOICE_RATE } from "@/lib/audio/wav";

const MAX_SOURCE_BYTES = 30 * 1024 * 1024;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Rekaman/berkas apa pun yang bisa dibaca browser → WAV mono 16 kHz. */
async function toVoice(source: Blob): Promise<{ blob: Blob; trimmed: boolean }> {
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await source.arrayBuffer());
    const seconds = Math.min(decoded.duration, VOICE_MAX_SECONDS);
    if (seconds < 0.4) throw new Error("Rekaman terlalu pendek.");
    // OfflineAudioContext 1 kanal mencampur stereo ke mono sekaligus mengubah laju sampel.
    const offline = new OfflineAudioContext(1, Math.floor(seconds * VOICE_RATE), VOICE_RATE);
    const node = offline.createBufferSource();
    node.buffer = decoded;
    node.connect(offline.destination);
    node.start();
    const out = await offline.startRendering();
    return { blob: new Blob([encodeVoice(out.getChannelData(0))], { type: "audio/wav" }), trimmed: decoded.duration > VOICE_MAX_SECONDS + 0.5 };
  } finally {
    void ctx.close();
  }
}

/** Rekam suara langsung di editor, atau unggah file suara. */
export function AudioInput({ id, value, onChange, uploadUrl, label }: { id: string; value: string; onChange: (v: string) => void; uploadUrl: string; label: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [state, setState] = useState<"idle" | "asking" | "recording" | "uploading">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const release = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      release();
    };
  }, []);

  useEffect(() => {
    if (state !== "recording") return;
    const started = Date.now();
    const t = setInterval(() => {
      const s = (Date.now() - started) / 1000;
      setSeconds(s);
      if (s >= VOICE_MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 200);
    return () => clearInterval(t);
  }, [state]);

  const upload = async (source: Blob) => {
    setState("uploading");
    setError(null);
    setNote(null);
    try {
      const { blob, trimmed } = await toVoice(source).catch((err: unknown) => {
        throw err instanceof Error && err.message.startsWith("Rekaman") ? err : new Error("File suara tidak bisa dibaca. Coba MP3, M4A, atau WAV.");
      });
      const form = new FormData();
      form.append("file", blob, "suara.wav");
      const res = await fetch(uploadUrl, { method: "POST", body: form });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error ?? "Gagal mengunggah rekaman.");
      if (!alive.current) return;
      onChange(body.url);
      if (trimmed) setNote(`Hanya ${VOICE_MAX_SECONDS / 60} menit pertama yang dipakai.`);
    } catch (err) {
      if (alive.current) setError(err instanceof Error ? err.message : "Gagal mengunggah rekaman.");
    } finally {
      if (alive.current) setState("idle");
    }
  };

  const start = async () => {
    setError(null);
    setNote(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Browser ini tidak bisa merekam. Unggah file suara saja.");
      return;
    }
    setState("asking");
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (!alive.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const rec = new MediaRecorder(media);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      rec.onstop = () => {
        release();
        if (alive.current) void upload(new Blob(parts, { type: rec.mimeType }));
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setState("recording");
    } catch {
      release();
      if (!alive.current) return;
      setState("idle");
      setError("Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di browser, atau unggah file suara.");
    }
  };

  const busy = state === "uploading" || state === "asking";
  return (
    <div className="grid gap-2">
      {value && state === "idle" ? <audio controls preload="metadata" src={value} className="w-full" aria-label={label} /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {state === "recording" ? (
          <>
            <button id={id} type="button" className="btn btn-primary px-3 py-1.5 text-sm" onClick={() => recorder.current?.stop()}>
              ■ Selesai merekam
            </button>
            <span className="text-sm font-semibold tabular-nums text-accent-600" role="timer">
              ● {clock(seconds)} / {clock(VOICE_MAX_SECONDS)}
            </span>
          </>
        ) : (
          <>
            <LoadingButton id={id} className="btn btn-outline px-3 py-1.5 text-sm" pending={busy} pendingText={state === "asking" ? "Membuka mikrofon…" : "Menyimpan…"} onClick={start}>
              🎙️ {value ? "Rekam ulang" : "Rekam suara"}
            </LoadingButton>
            <button type="button" className="btn btn-outline px-3 py-1.5 text-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              Unggah file
            </button>
            {value && !busy ? (
              <button type="button" className="px-2 text-sm font-semibold text-accent-600 hover:underline" onClick={() => onChange("")}>
                Hapus
              </button>
            ) : null}
          </>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium text-accent-600" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted">{note ?? `Maksimal ${VOICE_MAX_SECONDS / 60} menit. Bisa juga unggah MP3, M4A, atau WAV.`}</p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size > MAX_SOURCE_BYTES) return setError("File terlalu besar (maks. 30 MB).");
          void upload(f);
        }}
      />
    </div>
  );
}
