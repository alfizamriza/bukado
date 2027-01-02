"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Deteksi tiupan dari mikrofon. Suara hanya diukur kerasnya di perangkat ini:
 * tidak direkam dan tidak dikirim. Izin diminta hanya setelah tombol ditekan.
 */
export function useBlow(onBlow: () => void) {
  const [state, setState] = useState<"mati" | "minta" | "dengar" | "gagal">("mati");
  const stopRef = useRef<(() => void) | null>(null);
  const blowRef = useRef(onBlow);
  const gone = useRef(false);
  useEffect(() => {
    blowRef.current = onBlow;
  });

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setState((s) => (s === "dengar" ? "mati" : s));
  }, []);

  const start = useCallback(async () => {
    if (stopRef.current) return;
    setState("minta");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const end = () => stream.getTracks().forEach((t) => t.stop());
      if (gone.current) return end();
      const ctx = new AudioContext();
      void ctx.resume();
      const ear = ctx.createAnalyser();
      ear.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(ear);
      const wave = new Float32Array(ear.fftSize);
      let loud = 0;
      // 50 ms sekali; tiupan = keras terus-menerus, bukan ketukan sesaat.
      const timer = setInterval(() => {
        ear.getFloatTimeDomainData(wave);
        let sum = 0;
        for (const v of wave) sum += v * v;
        loud = Math.sqrt(sum / wave.length) > 0.09 ? loud + 1 : 0;
        if (loud >= 4) {
          loud = -3;
          blowRef.current();
        }
      }, 50);
      stopRef.current = () => {
        clearInterval(timer);
        end();
        void ctx.close();
      };
      setState("dengar");
    } catch {
      if (!gone.current) setState("gagal");
    }
  }, []);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stopRef.current?.();
      stopRef.current = null;
    };
  }, []);

  return { state, start, stop };
}
