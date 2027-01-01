/*
 * WAV PCM 16-bit mono untuk rekaman suara. Semua rekaman disimpan dalam satu
 * bentuk ini karena bisa diputar di semua browser (rekaman asli Chrome dan
 * Safari memakai format yang berbeda) dan isinya mudah diperiksa di server.
 */

export const VOICE_RATE = 16_000;
/** Durasi maksimal. 120 detik = 3,84 MB, di bawah batas unggah Vercel (4,5 MB). */
export const VOICE_MAX_SECONDS = 120;
export const VOICE_MAX_BYTES = 44 + VOICE_RATE * 2 * VOICE_MAX_SECONDS;

const text = (view: DataView, at: number) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));

/** Bungkus sampel PCM 16-bit dengan kepala WAV yang baru. */
export function wrapPcm(pcm: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + pcm.byteLength);
  const v = new DataView(out.buffer);
  const put = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  put(0, "RIFF");
  v.setUint32(4, 36 + pcm.byteLength, true);
  put(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, VOICE_RATE, true);
  v.setUint32(28, VOICE_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  put(36, "data");
  v.setUint32(40, pcm.byteLength, true);
  out.set(pcm, 44);
  return out;
}

/** Sampel -1..1 menjadi WAV. Suara pelan dinaikkan (maks. 6x) agar terdengar di HP. */
export function encodeVoice(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const n = Math.min(samples.length, VOICE_RATE * VOICE_MAX_SECONDS);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]!));
  const gain = peak > 0.001 ? Math.min(6, 0.92 / peak) : 1;
  const pcm = new Uint8Array(n * 2);
  const v = new DataView(pcm.buffer);
  for (let i = 0; i < n; i++) v.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, samples[i]! * gain)) * 32767), true);
  return wrapPcm(pcm);
}

/** Ambil sampel PCM dari WAV berformat rekaman suara. null bila bukan format itu. */
export function readVoice(bytes: Uint8Array): { pcm: Uint8Array; seconds: number } | null {
  if (bytes.byteLength < 46) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (text(v, 0) !== "RIFF" || text(v, 8) !== "WAVE") return null;
  let at = 12;
  let ok = false;
  while (at + 8 <= bytes.byteLength) {
    const id = text(v, at);
    const size = v.getUint32(at + 4, true);
    const body = at + 8;
    if (id === "fmt ") {
      if (size < 16 || body + 16 > bytes.byteLength) return null;
      ok = v.getUint16(body, true) === 1 && v.getUint16(body + 2, true) === 1 && v.getUint32(body + 4, true) === VOICE_RATE && v.getUint16(body + 14, true) === 16;
      if (!ok) return null;
    } else if (id === "data") {
      if (!ok) return null;
      const end = Math.min(body + size, bytes.byteLength);
      const length = (end - body) & ~1;
      if (length <= 0) return null;
      return { pcm: bytes.subarray(body, body + length), seconds: length / 2 / VOICE_RATE };
    }
    at = body + size + (size & 1);
  }
  return null;
}

/** Tinggi gelombang 0..1 untuk `bars` batang. */
export function voicePeaks(pcm: Uint8Array, bars: number): number[] {
  const v = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const n = pcm.byteLength >> 1;
  const raw = Array.from({ length: bars }, (_, b) => {
    const from = Math.floor((b / bars) * n);
    const to = Math.max(from + 1, Math.floor(((b + 1) / bars) * n));
    const step = Math.max(1, Math.floor((to - from) / 400));
    let sum = 0;
    let count = 0;
    for (let i = from; i < to && i < n; i += step) {
      sum += (v.getInt16(i * 2, true) / 32768) ** 2;
      count++;
    }
    return Math.sqrt(sum / Math.max(1, count));
  });
  const top = Math.max(...raw, 0.0001);
  return raw.map((r) => r / top);
}
