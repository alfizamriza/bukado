/*
 * Bagian imperatif Kolam Tenang: stiker pembuka, hati melayang, transisi bunga,
 * kolam (kaustik + koi + teratai), buket SVG, dan kotak musik Web Audio.
 * Semua markup SVG di sini berasal dari konstanta (tanpa input user), jadi aman
 * dipasang lewat innerHTML. Setiap mount mengembalikan fungsi pembersih.
 */

const R = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- SVG kecil ---------- */
export const fl = (x: number, y: number, r: number, c: string, cc = "#f4c542", n = 5) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    s += `<circle cx="${(x + Math.cos(a) * r * 0.62).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.62).toFixed(1)}" r="${(r * 0.5).toFixed(1)}" fill="${c}"/>`;
  }
  return s + `<circle cx="${x}" cy="${y}" r="${(r * 0.36).toFixed(1)}" fill="${cc}"/>`;
};
const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150"><g opacity=".5">${fl(22, 26, 7, "#e9a9ad")}${fl(98, 60, 5, "#f0c4c0")}${fl(52, 118, 6, "#e9a9ad")}${fl(132, 128, 4, "#f3d3cf")}<path d="M70 18q9 9 0 20q-9-11 0-20z" fill="#a9bf9a"/><path d="M116 96q12 2 12 14q-14 0-12-14z" fill="#a9bf9a"/><path d="M12 80q10-4 16 6q-11 5-16-6z" fill="#b8c9a5"/><circle cx="84" cy="100" r="2" fill="#e2b0a8"/><circle cx="40" cy="70" r="1.6" fill="#c9b48e"/><circle cx="140" cy="20" r="1.6" fill="#c9b48e"/></g></svg>`;
export const PATTERN = `url("data:image/svg+xml,${encodeURIComponent(tile)}")`;

const cat = (f: string, p: string | 0, col: string, eye = "#2b1d1f", p2?: string) => {
  const lt = eye !== "#2b1d1f";
  return `<svg viewBox="0 0 100 112"><path class="tail" d="M74 96q26-4 18-34" stroke="${p2 || f}" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="84" rx="30" ry="26" fill="${f}"/>${p2 ? `<ellipse cx="64" cy="86" rx="14" ry="13" fill="${p2}"/>` : ""}<path d="M21 34 25 6 44 22z" fill="${p || f}"/><path d="M79 34 75 6 56 22z" fill="${f}"/><path d="M26 26 27 13 36 21zM74 26 73 13 64 21z" fill="#f2b6bd"/><ellipse cx="50" cy="40" rx="31" ry="26" fill="${f}"/>${p ? `<path d="M20 40q0-22 27-24q-6 17-27 24z" fill="${p}"/>` : ""}<g class="eyes"><ellipse cx="38" cy="42" rx="3.4" ry="4" fill="${eye}"/><ellipse cx="62" cy="42" rx="3.4" ry="4" fill="${eye}"/></g><circle cx="30" cy="50" r="4" fill="#f4a3ae" opacity=".55"/><circle cx="70" cy="50" r="4" fill="#f4a3ae" opacity=".55"/><path d="M47 48h6l-3 3z" fill="#e2808f"/><path d="M50 51q-2 4-5 2M50 51q2 4 5 2" stroke="${lt ? "#e8d9cc" : "#2b1d1f"}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M24 48H12M24 52l-11 3M76 48h12M76 52l11 3" stroke="${lt ? "#ccc" : "#6b5555"}" stroke-width=".9" opacity=".6"/><path d="M30 62q20 10 40 0" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="50" cy="68" r="3.6" fill="#f2c04a"/><ellipse cx="38" cy="106" rx="8" ry="5" fill="${f}"/><ellipse cx="62" cy="106" rx="8" ry="5" fill="${f}"/>${fl(50, 92, 7, "#c8243c", "#f6d36b")}</svg>`;
};
const CATS = [
  cat("#fbf3e6", "#e59a4b", "#e2667a", "#2b1d1f", "#3a302e"),
  cat("#aaa4a1", "#8a817d", "#9c7bd1"),
  cat("#2a2526", 0, "#5fb7a0", "#f2cf5b"),
  cat("#fffaf4", 0, "#e5728a"),
  cat("#ee9a52", "#d77a35", "#8d7bd8"),
  cat("#6b4a3a", "#57392b", "#e9b949", "#1a0f0c"),
  cat("#f3e3cc", "#7a5a48", "#e5728a"),
];
export const heartSvg = (c: string) => `<svg viewBox="0 0 24 22"><path d="M12 21C-5 10 2-3 12 5c10-8 17 5 0 16z" fill="${c}"/></svg>`;
const SMALL: (() => string)[] = [
  () =>
    `<svg viewBox="0 0 60 70"><path d="M30 40V18" stroke="#5d8a52" stroke-width="3"/><path d="M30 34q-14-2-14-14q12 2 14 14zM30 30q12-4 16-14q-14 0-16 14z" fill="#79a866"/><path d="M22 8q8-10 16 0q2 12-8 14q-10-2-8-14z" fill="${pick(["#e0566e", "#c4203a", "#f28aa0"])}"/><path d="M14 40h32l-4 26H18z" fill="#c96f4a"/><rect x="12" y="38" width="36" height="7" rx="2" fill="#b85f3e"/></svg>`,
  () => heartSvg(pick(["#c4203a", "#d9364f"])),
  () => {
    const c = pick(["#a9c8f0", "#c9b3ee", "#f7d27a", "#f3b2c8"]);
    return `<svg viewBox="0 0 40 30" class="bfly"><path class="wl" d="M20 15C10 0 0 4 4 13c-4 8 8 12 16 2z" fill="${c}"/><path class="wr" d="M20 15C30 0 40 4 36 13c4 8-8 12-16 2z" fill="${c}"/><rect x="19" y="8" width="2" height="15" rx="1" fill="#4a3a3a"/></svg>`;
  },
  () =>
    `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#f2a1b4"/><path d="M8 12q12 6 24 0M6 20q14 8 28 0M8 28q12 6 24 0M14 6q-4 14 6 30" stroke="#e07d96" stroke-width="1.6" fill="none"/><path d="M34 26q8 4 4 10" stroke="#e07d96" stroke-width="1.6" fill="none"/></svg>`,
  () => `<svg viewBox="0 0 50 54"><path d="M25 26 18 50M25 26l7 24M25 26v24" stroke="#5d8a52" stroke-width="2"/>${fl(25, 18, 9, "#c8243c")}${fl(12, 26, 7, "#fbf6ee")}${fl(38, 26, 7, "#fbf6ee")}${fl(25, 32, 6, "#e0566e")}</svg>`,
  () =>
    `<svg viewBox="0 0 40 40"><rect x="15" y="20" width="10" height="16" rx="4" fill="#f6ead8"/><path d="M4 22q16-28 32 0z" fill="#d23a3a"/><circle cx="14" cy="14" r="2.5" fill="#fff"/><circle cx="24" cy="10" r="2" fill="#fff"/><circle cx="28" cy="18" r="2.2" fill="#fff"/></svg>`,
  () =>
    `<svg viewBox="0 0 48 40"><path d="M6 14h30v12a15 12 0 0 1-30 0z" fill="#fffaf2" stroke="#e7c9a8" stroke-width="2"/><path d="M36 17q9 0 7 7t-8 2" stroke="#e7c9a8" stroke-width="2.5" fill="none"/><ellipse cx="21" cy="15" rx="13" ry="3" fill="#d7a15d"/>${fl(21, 28, 4, "#c8243c")}</svg>`,
];

/* ---------- Hati melayang ---------- */
export function hearts(host: HTMLElement, x: number, y: number, n = 9) {
  if (prefersReduced()) return;
  for (let i = 0; i < n; i++) {
    const h = document.createElement("div");
    h.className = "kt-fh";
    h.innerHTML = heartSvg(pick(["#c4203a", "#e0566e", "#f28aa0", "#ff9db0"]));
    h.style.cssText = `left:${x - 13 + R(-10, 10)}px;top:${y - 12}px;--dx:${R(-70, 70)}px;--rr:${R(-40, 40)}deg;--du:${R(1.4, 2.4)}s;animation-delay:${i * 0.05}s`;
    host.appendChild(h);
    setTimeout(() => h.remove(), 3000);
  }
}

/* ---------- Pembuka: stiker ---------- */
const MEONG = ["meong~", "halo!", "purr…", "semangat!", "buka dong!", "mrrp?"];
export function mountStickers(intro: HTMLElement, holder: HTMLElement, heartHost: HTMLElement) {
  const layout = () => {
    const w = intro.clientWidth || innerWidth;
    const h = intro.clientHeight || innerHeight;
    const mob = w < 640;
    const cell = mob ? 104 : 140;
    const zx = mob ? [0.06, 0.94] : [0.3, 0.7];
    const zy = [0.3, 0.7];
    let html = "";
    let i = 0;
    for (let y = -cell * 0.3; y < h; y += cell * 0.86)
      for (let x = -cell * 0.3; x < w; x += cell * 0.92) {
        const cx = x + R(0, cell * 0.5);
        const cy = y + R(0, cell * 0.5);
        if (cx / w > zx[0]! && cx / w < zx[1]! && cy / h > zy[0]! && cy / h < zy[1]!) continue;
        const isCat = Math.random() < 0.34;
        const size = isCat ? R(mob ? 70 : 90, mob ? 96 : 128) : R(mob ? 30 : 36, mob ? 48 : 62);
        const svg = isCat ? pick(CATS) : pick(SMALL)();
        html += `<div class="st in${isCat ? " cat" : ""}" style="left:${(cx - size / 2) | 0}px;top:${(cy - size / 2) | 0}px;width:${size | 0}px;--r:${R(-14, 14).toFixed(1)}deg;--d:${R(0.3, 1.2).toFixed(2)};--t:${R(2.2, 4).toFixed(1)}s;--dl:-${R(0, 4).toFixed(1)}s;--ai:${(i++ * 0.025).toFixed(2)}s">${svg}</div>`;
      }
    holder.innerHTML = html;
  };
  layout();
  let rt: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(layout, 250);
  };
  const onMove = (e: PointerEvent) => {
    intro.style.setProperty("--mx", ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
    intro.style.setProperty("--my", ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
  };
  const onClick = (e: MouseEvent) => {
    const c = (e.target as Element).closest(".cat");
    if (!c) return;
    const b = document.createElement("span");
    b.className = "kt-bubble";
    b.textContent = pick(MEONG);
    c.appendChild(b);
    setTimeout(() => b.remove(), 1400);
    hearts(heartHost, e.clientX, e.clientY, 4);
  };
  addEventListener("resize", onResize);
  intro.addEventListener("pointermove", onMove);
  holder.addEventListener("click", onClick);
  return () => {
    clearTimeout(rt);
    removeEventListener("resize", onResize);
    intro.removeEventListener("pointermove", onMove);
    holder.removeEventListener("click", onClick);
  };
}

/* ---------- Transisi bunga ---------- */
type BloomFlower = { x: number; y: number; r: number; c: string; n: number; rot: number; leaf: boolean; del: number };
const PAL = ["#c8102e", "#d8263f", "#e23b4e", "#f39bb0", "#f7c6d0", "#fff5ee", "#ec6f86"];
function drawFl(x: CanvasRenderingContext2D, f: BloomFlower, s: number) {
  const r = f.r * s;
  x.save();
  x.translate(f.x, f.y);
  x.rotate(f.rot + s * 0.6);
  if (f.leaf) {
    x.fillStyle = "#6f9a5c";
    for (const a of [0.7, 2.6]) {
      x.save();
      x.rotate(a);
      x.beginPath();
      x.ellipse(r * 0.95, 0, r * 0.55, r * 0.2, 0, 0, 7);
      x.fill();
      x.restore();
    }
  }
  x.fillStyle = f.c;
  for (let i = 0; i < f.n; i++) {
    x.save();
    x.rotate((i / f.n) * Math.PI * 2);
    x.beginPath();
    x.ellipse(r * 0.48, 0, r * 0.46, r * (f.n > 6 ? 0.2 : 0.3), 0, 0, 7);
    x.fill();
    x.restore();
  }
  x.fillStyle = "rgba(0,0,0,.06)";
  x.beginPath();
  x.arc(0, 0, r * 0.34, 0, 7);
  x.fill();
  x.fillStyle = "#f4c542";
  x.beginPath();
  x.arc(0, 0, r * 0.24, 0, 7);
  x.fill();
  x.fillStyle = "#d99a2b";
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    x.beginPath();
    x.arc(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, r * 0.03 + 0.5, 0, 7);
    x.fill();
  }
  x.restore();
}
const backOut = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;

/** Ledakan bunga dari (cx, cy); `mid` dipanggil saat layar tertutup bunga. */
export function bloom(c: HTMLCanvasElement, cx: number, cy: number, mid: () => void) {
  const x = c.getContext("2d");
  if (!x) return mid();
  const w = innerWidth;
  const h = innerHeight;
  const d = Math.min(2, devicePixelRatio || 1);
  c.width = w * d;
  c.height = h * d;
  x.setTransform(d, 0, 0, d, 0, 0);
  c.hidden = false;
  c.style.cssText = "opacity:1";
  const F: BloomFlower[] = [];
  const S = Math.max(56, Math.min(w, h) / 8);
  const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
  for (let y = -S / 2; y < h + S; y += S * 0.72)
    for (let x0 = -S / 2; x0 < w + S; x0 += S * 0.72) {
      const X = x0 + R(-S * 0.3, S * 0.3);
      const Y = y + R(-S * 0.3, S * 0.3);
      F.push({ x: X, y: Y, r: R(S * 0.6, S * 1.05), c: pick(PAL), n: pick([5, 5, 6, 8]), rot: R(0, 6.3), leaf: Math.random() < 0.3, del: (Math.hypot(X - cx, Y - cy) / far) * 850 + R(0, 160) });
    }
  F.sort((a, b) => a.del - b.del);
  const t0 = performance.now();
  let swapped = false;
  const fr = (now: number) => {
    const e = now - t0;
    x.clearRect(0, 0, w, h);
    for (const f of F) {
      const p = Math.min(1, (e - f.del) / 560);
      if (p > 0) drawFl(x, f, backOut(p));
    }
    if (e < 1450) requestAnimationFrame(fr);
    else if (!swapped) {
      swapped = true;
      mid();
      requestAnimationFrame(() => {
        c.style.cssText = "opacity:0;transform:scale(1.25);transition:opacity 1s ease,transform 1.1s ease";
      });
      setTimeout(() => {
        c.hidden = true;
      }, 1150);
    }
  };
  requestAnimationFrame(fr);
}

/* ---------- Kolam ---------- */
type Food = { x: number; y: number; l: number };
type Fish = { x: number; y: number; a: number; bs: number; sp: number; len: number; b: string; s: string; ph: number; tgt: Food | null; mask: boolean[]; tr: [number, number][] };
type Pad = { x: number; y: number; r: number; rot: number; vr: number; vx: number; vy: number; lotus: boolean };
type Petal = { x: number; y: number; r: number; rot: number; vr: number; vx: number; vy: number; c: string };
type Ripple = { x: number; y: number; r: number; l: number; s: number };
const KOI: [string, string][] = [
  ["#f07a2a", "#fff6ec"],
  ["#fff6ec", "#d8322c"],
  ["#f2b632", "#fff3d6"],
  ["#2b2626", "#f07a2a"],
  ["#fff6ec", "#f07a2a"],
  ["#e8452f", "#2b2626"],
  ["#f6efe6", "#3a3333"],
];
const PR = [0.82, 1, 0.98, 0.9, 0.78, 0.62, 0.46, 0.32, 0.22];
const ang = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

/** Kolam layar penuh: air kaustik di `wc`, ikan/teratai/riak di `fc`. */
export function mountPond(wc: HTMLCanvasElement, fc: HTMLCanvasElement, isDark: () => boolean) {
  const wx = wc.getContext("2d");
  const fx = fc.getContext("2d");
  if (!wx || !fx) return { redraw: () => undefined, stop: () => undefined };
  const reduce = prefersReduced();
  let WW = 0;
  let WH = 0;
  let img: ImageData | null = null;
  let FW = 0;
  let FH = 0;
  let fish: Fish[] = [];
  let pads: Pad[] = [];
  let petals: Petal[] = [];
  let ripples: Ripple[] = [];
  let food: Food[] = [];
  let T = 0;
  let PX = -999;
  let PY = -999;
  let frame = 0;
  let raf = 0;
  let alive = true;

  const sizeAll = () => {
    WW = 120;
    WH = Math.max(60, Math.round((120 * innerHeight) / innerWidth));
    wc.width = WW;
    wc.height = WH;
    img = wx.createImageData(WW, WH);
    const d = Math.min(2, devicePixelRatio || 1);
    FW = innerWidth;
    FH = innerHeight;
    fc.width = FW * d;
    fc.height = FH * d;
    fx.setTransform(d, 0, 0, d, 0, 0);
  };

  const water = (t: number) => {
    if (!img) return;
    const d = img.data;
    const dk = isDark();
    const b = dk ? [16, 56, 66] : [84, 168, 170];
    const hi = dk ? [96, 170, 176] : [230, 250, 242];
    for (let j = 0; j < WH; j++) {
      const sh = 1 - (j / WH) * 0.22;
      for (let i = 0; i < WW; i++) {
        const px = (i / WW) * 8.8 - 250;
        const py = (j / WW) * 8.8 - 250;
        let ix = px;
        let iy = py;
        let c = 1;
        for (let n = 0; n < 4; n++) {
          const tt = t * (1 - 3.5 / (n + 1));
          const nx = px + Math.cos(tt - ix) + Math.sin(tt + iy);
          const ny = py + Math.sin(tt - iy) + Math.cos(tt + ix);
          ix = nx;
          iy = ny;
          c += 1 / Math.hypot((px * 0.005) / Math.sin(ix + tt), (py * 0.005) / Math.cos(iy + tt));
        }
        c /= 4;
        c = 1.17 - Math.pow(c, 1.4);
        const v = Math.min(1, Math.pow(Math.abs(c), 8)) * 0.85;
        const k = (j * WW + i) * 4;
        d[k] = (b[0]! + (hi[0]! - b[0]!) * v) * sh;
        d[k + 1] = (b[1]! + (hi[1]! - b[1]!) * v) * sh;
        d[k + 2] = (b[2]! + (hi[2]! - b[2]!) * v) * sh;
        d[k + 3] = 255;
      }
    }
    wx.putImageData(img, 0, 0);
  };

  const init = () => {
    const n = FW < 640 ? 6 : 9;
    fish = Array.from({ length: n }, (_, i) => {
      const [b, s] = KOI[i % KOI.length]!;
      const a = R(0, 6.28);
      const x = R(80, FW - 80);
      const y = R(80, FH - 80);
      const bs = R(0.55, 0.95);
      return {
        x,
        y,
        a,
        bs,
        sp: bs,
        len: R(36, 58),
        b,
        s,
        ph: R(0, 6),
        tgt: null,
        mask: PR.map(() => Math.random() < 0.45),
        tr: Array.from({ length: 120 }, (_, k) => [x - Math.cos(a) * k * 0.7, y - Math.sin(a) * k * 0.7] as [number, number]),
      };
    });
    pads = Array.from({ length: FW < 640 ? 4 : 7 }, () => ({ x: R(0, FW), y: R(0, FH), r: R(24, 46), rot: R(0, 6.3), vr: R(-0.002, 0.002), vx: R(-0.06, 0.06), vy: R(0.02, 0.08), lotus: Math.random() < 0.4 }));
    petals = Array.from({ length: 16 }, () => ({ x: R(0, FW), y: R(0, FH), r: R(3, 6), rot: R(0, 6.3), vr: R(-0.01, 0.01), vx: R(-0.15, 0.15), vy: R(0.05, 0.2), c: pick(["#f6b3c3", "#f28aa0", "#c4203a", "#fff1f3"]) }));
  };

  const upFish = (f: Fish) => {
    let desired: number | null = null;
    let turn = 0.04;
    const m = 70;
    if (f.x < m || f.x > FW - m || f.y < m || f.y > FH - m) {
      desired = Math.atan2(FH / 2 - f.y, FW / 2 - f.x);
      turn = 0.05;
    }
    if (f.tgt) {
      if (!food.includes(f.tgt)) f.tgt = null;
      else {
        desired = Math.atan2(f.tgt.y - f.y, f.tgt.x - f.x);
        turn = 0.1;
        f.sp += (2.2 - f.sp) * 0.05;
        if (Math.hypot(f.tgt.x - f.x, f.tgt.y - f.y) < 10) {
          ripples.push({ x: f.tgt.x, y: f.tgt.y, r: 2, l: 1, s: 0.6 });
          food.splice(food.indexOf(f.tgt), 1);
          f.tgt = null;
        }
      }
    }
    const dx = f.x - PX;
    const dy = f.y - PY;
    if (dx * dx + dy * dy < 100 * 100) {
      desired = Math.atan2(dy, dx);
      turn = 0.12;
      f.sp += (3 - f.sp) * 0.1;
    }
    if (desired !== null) f.a += ang(desired - f.a) * turn;
    else f.a += (Math.random() - 0.5) * 0.06 + Math.sin(T * 0.01 + f.ph) * 0.008;
    f.sp += (f.bs - f.sp) * 0.02;
    f.x += Math.cos(f.a) * f.sp;
    f.y += Math.sin(f.a) * f.sp;
    f.tr.unshift([f.x, f.y]);
    f.tr.length = 120;
  };

  const bodyPts = (f: Fish): [number, number][] => {
    const seg = f.len / 8;
    const pts: [number, number][] = [f.tr[0]!];
    let acc = 0;
    let need = seg;
    for (let i = 1; i < f.tr.length && pts.length < 9; i++) {
      const [x0, y0] = f.tr[i - 1]!;
      const [x1, y1] = f.tr[i]!;
      acc += Math.hypot(x1 - x0, y1 - y0);
      while (acc >= need && pts.length < 9) {
        pts.push([x1, y1]);
        need += seg;
      }
    }
    while (pts.length < 9) pts.push(pts[pts.length - 1]!);
    return pts.map(([x, y], k) => {
      if (!k) return [x, y];
      const [ax, ay] = pts[k - 1]!;
      const a = Math.atan2(y - ay, x - ax);
      const o = Math.sin(T * 0.12 * (f.sp + 0.6) - k * 0.8 + f.ph) * k * 0.35;
      return [x - Math.sin(a) * o, y + Math.cos(a) * o];
    });
  };

  const circ = (x: number, y: number, r: number) => {
    fx.beginPath();
    fx.arc(x, y, Math.max(0.5, r), 0, 6.3);
    fx.fill();
  };

  const drawFish = (f: Fish) => {
    const P = bodyPts(f);
    const W = f.len * 0.17;
    fx.fillStyle = "rgba(8,40,46,.17)";
    for (let k = 0; k < 9; k++) circ(P[k]![0] + 8, P[k]![1] + 12, W * PR[k]!);
    const [tx, ty] = P[8]!;
    const [ux, uy] = P[7]!;
    fx.save();
    fx.translate(tx, ty);
    fx.rotate(Math.atan2(ty - uy, tx - ux) + Math.sin(T * 0.2 + f.ph) * 0.35);
    fx.globalAlpha = 0.7;
    fx.fillStyle = f.b;
    fx.beginPath();
    fx.moveTo(0, 0);
    fx.quadraticCurveTo(W * 1.6, -W * 1.5, W * 2.3, -W * 1.1);
    fx.quadraticCurveTo(W * 1.3, 0, W * 2.3, W * 1.1);
    fx.quadraticCurveTo(W * 1.6, W * 1.5, 0, 0);
    fx.fill();
    fx.restore();
    const fa = Math.atan2(P[1]![1] - P[3]![1], P[1]![0] - P[3]![0]);
    for (const s of [-1, 1]) {
      fx.save();
      fx.translate(P[2]![0], P[2]![1]);
      fx.rotate(fa + s * (2.3 + Math.sin(T * 0.15 + f.ph) * 0.3));
      fx.globalAlpha = 0.65;
      fx.fillStyle = f.b;
      fx.beginPath();
      fx.ellipse(W * 0.9, 0, W * 1.05, W * 0.4, 0, 0, 6.3);
      fx.fill();
      fx.restore();
    }
    for (let k = 8; k >= 0; k--) {
      const [x, y] = P[k]!;
      const r = W * PR[k]!;
      fx.fillStyle = f.b;
      circ(x, y, r);
      if (f.mask[k]) {
        const [ax, ay] = P[Math.max(0, k - 1)]!;
        const a = Math.atan2(y - ay, x - ax) || 0;
        const o = (k % 2 ? 1 : -1) * r * 0.25;
        fx.fillStyle = f.s;
        circ(x - Math.sin(a) * o, y + Math.cos(a) * o, r * 0.6);
      }
    }
    const [hx, hy] = P[0]!;
    fx.fillStyle = "rgba(255,255,255,.35)";
    circ(hx + Math.cos(f.a) * W * 0.2, hy + Math.sin(f.a) * W * 0.2, W * 0.35);
    fx.fillStyle = "#1b1414";
    for (const s of [-1, 1]) circ(hx + Math.cos(f.a) * W * 0.4 + Math.cos(f.a + s * 1.57) * W * 0.55, hy + Math.sin(f.a) * W * 0.4 + Math.sin(f.a + s * 1.57) * W * 0.55, 1.4);
  };

  const drawPad = (p: Pad) => {
    fx.save();
    fx.translate(p.x, p.y);
    fx.fillStyle = "rgba(8,40,46,.2)";
    fx.beginPath();
    fx.arc(6, 9, p.r, 0, 6.3);
    fx.fill();
    fx.rotate(p.rot);
    const dk = isDark();
    fx.fillStyle = dk ? "#3f6e46" : "#66a55c";
    fx.beginPath();
    fx.moveTo(0, 0);
    fx.arc(0, 0, p.r, 0.28, 6.0);
    fx.closePath();
    fx.fill();
    fx.strokeStyle = dk ? "#5c8d5e" : "#8cc27e";
    fx.lineWidth = 1.2;
    for (let i = 1; i < 9; i++) {
      const a = 0.28 + i * 0.64;
      fx.beginPath();
      fx.moveTo(0, 0);
      fx.lineTo(Math.cos(a) * p.r * 0.85, Math.sin(a) * p.r * 0.85);
      fx.stroke();
    }
    if (p.lotus) {
      const lr = p.r * 0.55;
      for (let layer = 0; layer < 2; layer++) {
        fx.fillStyle = layer ? "#fbd3de" : "#f39bb5";
        for (let i = 0; i < 8; i++) {
          fx.save();
          fx.rotate(i * 0.785 + layer * 0.39 + T * 0.001);
          fx.beginPath();
          fx.ellipse(lr * (layer ? 0.35 : 0.55), 0, lr * (layer ? 0.38 : 0.5), lr * 0.22, 0, 0, 6.3);
          fx.fill();
          fx.restore();
        }
      }
      fx.fillStyle = "#f4c542";
      circ(0, 0, lr * 0.2);
    }
    fx.restore();
  };

  const frameFish = () => {
    fx.clearRect(0, 0, FW, FH);
    for (const p of petals) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y > FH + 10) {
        p.y = -10;
        p.x = R(0, FW);
      }
      if (p.x < -10) p.x = FW + 10;
      if (p.x > FW + 10) p.x = -10;
      fx.save();
      fx.translate(p.x, p.y);
      fx.rotate(p.rot);
      fx.fillStyle = p.c;
      fx.globalAlpha = 0.85;
      fx.beginPath();
      fx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.3);
      fx.fill();
      fx.restore();
    }
    for (const f of food) {
      f.l -= 0.002;
      fx.fillStyle = "#8a5a2b";
      circ(f.x, f.y, 2.6);
    }
    food = food.filter((f) => f.l > 0);
    for (const f of fish) {
      if (!reduce) upFish(f);
      drawFish(f);
    }
    for (const p of pads) {
      if (!reduce) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
      }
      if (p.y - p.r > FH) {
        p.y = -p.r;
        p.x = R(0, FW);
      }
      if (p.x < -p.r) p.x = FW + p.r;
      if (p.x > FW + p.r) p.x = -p.r;
      drawPad(p);
    }
    for (const r of ripples) {
      r.r += 1.4 * r.s + 0.6;
      r.l -= 0.014;
      fx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.l) * 0.7})`;
      fx.lineWidth = 2;
      fx.beginPath();
      fx.arc(r.x, r.y, r.r, 0, 6.3);
      fx.stroke();
    }
    ripples = ripples.filter((r) => r.l > 0);
  };

  const loop = () => {
    if (!alive) return;
    T++;
    frame++;
    if (frame % 2 === 1 || reduce) water((T / 60) * 0.5 + 23);
    frameFish();
    if (!reduce) raf = requestAnimationFrame(loop);
  };

  const onDown = (e: PointerEvent) => {
    const r = fc.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    ripples.push({ x, y, r: 4, l: 1, s: 1 }, { x, y, r: 0, l: 0.8, s: 0.6 });
    const bits = Array.from({ length: 4 }, () => ({ x: x + R(-18, 18), y: y + R(-18, 18), l: 1 }));
    food.push(...bits);
    fish
      .map((f) => [f, Math.hypot(f.x - x, f.y - y)] as const)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4)
      .forEach(([f], i) => {
        f.tgt = bits[i]!;
      });
    if (reduce) frameFish();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "touch") {
      PX = e.clientX;
      PY = e.clientY;
    }
  };
  const onLeave = () => {
    PX = PY = -999;
  };

  sizeAll();
  init();
  loop();
  fc.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove);
  document.addEventListener("pointerleave", onLeave);
  addEventListener("resize", sizeAll);
  return {
    /** Gambar ulang satu frame (dipakai saat mode gerak dikurangi & tema berubah). */
    redraw: () => {
      if (reduce) loop();
    },
    stop: () => {
      alive = false;
      cancelAnimationFrame(raf);
      fc.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      removeEventListener("resize", sizeAll);
    },
  };
}

/* ---------- Buket ---------- */
export const KIND: Record<string, (c: string) => string> = {
  Mawar: (c) =>
    `<circle r="15" fill="${c}"/><path d="M-9-2q9-13 18 0q-2 11-9 11q-9-2-9-11z" fill="#000" opacity=".16"/><path d="M-4 0q4-7 8 0q-2 5-4 5q-4-1-4-5z" fill="#000" opacity=".22"/><path d="M-12 5q12 13 24 0" stroke="#000" stroke-opacity=".15" stroke-width="1.5" fill="none"/>`,
  Tulip: (c) => `<path d="M-11-6q0 20 11 20t11-20l-5 7-6-11-6 11z" fill="${c}"/><path d="M0-10l-3 10h6z" fill="#000" opacity=".1"/>`,
  Aster: (c) => Array.from({ length: 12 }, (_, i) => `<ellipse cx="8" rx="8" ry="2.6" fill="${c}" transform="rotate(${i * 30})"/>`).join("") + `<circle r="4.5" fill="#f4c542"/>`,
  Lavender: (c) => Array.from({ length: 7 }, (_, i) => `<ellipse cx="${i % 2 ? 2.5 : -2.5}" cy="${-i * 5 + 12}" rx="3.4" ry="4.4" fill="${c}"/>`).join(""),
  Baby: () =>
    Array.from({ length: 8 }, (_, i) => {
      const a = i * 0.8;
      const r = 4 + (i % 3) * 3;
      return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="2.6" fill="#fffaf2" stroke="#e7dccd" stroke-width=".6"/>`;
    }).join(""),
};
export const KCOL: Record<string, string[]> = { Mawar: ["#c4203a", "#e0566e", "#f28aa0"], Tulip: ["#f06a7e", "#f7b733", "#e8453c"], Aster: ["#f5f1ff", "#c9b3ee", "#f7c6d0"], Lavender: ["#9a7fd1", "#b49be0"], Baby: ["#fff"] };
export const KNAME: Record<string, string> = { Mawar: "Mawar", Tulip: "Tulip", Aster: "Aster", Lavender: "Lavender", Baby: "Baby's breath" };
const BOUQUET_BASE = `<path d="M28 104Q120 62 212 104L120 286Z" fill="#d6b588"/><g data-stems></g><g data-flw></g><path d="M44 150L120 290L196 150Q162 178 120 170Q78 178 44 150Z" fill="#ead3a9"/><path d="M120 170L120 290M80 168l40 122M160 168l-40 122" stroke="#d9bd8f" stroke-width="1.5" fill="none"/><path d="M120 232q-30-20-26 2q4 12 26-2q30-20 26 2q-4 12-26-2z" fill="#c4203a"/><path d="M120 232l-12 30M120 232l12 30" stroke="#c4203a" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="232" r="5" fill="#a51a30"/>`;
export const chipSvg = (k: string) => `<svg viewBox="-20 -24 40 44" aria-hidden="true">${KIND[k]!(KCOL[k]![0]!)}</svg>`;

/** Pasang buket di <svg>; kembalikan fungsi tambah bunga & rangkai ulang. */
export function mountBouquet(svg: SVGSVGElement) {
  svg.innerHTML = BOUQUET_BASE;
  const stems = svg.querySelector("[data-stems]")!;
  const flw = svg.querySelector("[data-flw]")!;
  const reduce = prefersReduced();
  const add = (kind: string, anim = true) => {
    const x = R(58, 182);
    const y = R(40, 140);
    const c = pick(KCOL[kind]!);
    const rot = R(-30, 30) | 0;
    const sx = 120 + R(-10, 10);
    const st = `<path d="M${x.toFixed(0)} ${y.toFixed(0)}Q${((x + sx) / 2 + R(-10, 10)).toFixed(0)} ${((y + 220) / 2).toFixed(0)} ${sx.toFixed(0)} 222" stroke="#5d8a52" stroke-width="2.4" fill="none"/>${Math.random() < 0.5 ? `<path d="M${((x + sx) / 2).toFixed(0)} ${((y + 200) / 2).toFixed(0)}q14-10 22-2q-12 10-22 2z" fill="#79a866"/>` : ""}`;
    stems.insertAdjacentHTML("beforeend", `<g>${st}</g>`);
    flw.insertAdjacentHTML("beforeend", `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot})"><g class="${anim && !reduce ? "fp" : ""}">${KIND[kind]!(c)}</g></g>`);
    if (flw.children.length > 30) {
      stems.firstElementChild?.remove();
      flw.firstElementChild?.remove();
    }
  };
  const seed = () => {
    stems.innerHTML = "";
    flw.innerHTML = "";
    ["Mawar", "Baby", "Mawar", "Tulip", "Lavender", "Aster", "Mawar"].forEach((k) => add(k, false));
  };
  seed();
  return { add, seed };
}

/* ---------- Kotak musik (Web Audio) ---------- */
const BEAT = 0.42;
const MEL = [76, 79, 84, 83, 0, 79, 81, 79, 76, 74, 0, 0, 76, 79, 84, 86, 0, 84, 83, 81, 83, 84, 0, 0, 81, 84, 81, 79, 0, 76, 77, 76, 74, 72, 0, 0];
const BASS = [48, 43, 45, 43, 48, 43, 43, 48, 41, 48, 43, 48];
const HAR = [
  [64, 67],
  [62, 67],
  [64, 69],
  [62, 67],
  [64, 67],
  [62, 65],
  [62, 67],
  [64, 67],
  [65, 69],
  [64, 67],
  [62, 65],
  [64, 67],
];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Melodi kotak musik bawaan. `onStep(fraksi, detik)` untuk progres; `levels()` untuk visualizer. */
export function createMusicBox(onStep: (fraction: number, seconds: number) => void) {
  let ac: AudioContext | null = null;
  let master: GainNode | null = null;
  let an: AnalyserNode | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let nextT = 0;
  let stepN = 0;
  const tone = (ctx: AudioContext, out: GainNode, m: number, t: number, vol: number, dur: number) => {
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    o.type = "sine";
    o2.type = "sine";
    o.frequency.value = hz(m);
    o2.frequency.value = hz(m) * 3.01;
    g2.gain.value = 0.12;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(out);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  };
  const sched = () => {
    if (!ac || !master) return;
    while (nextT < ac.currentTime + 0.25) {
      const i = stepN % MEL.length;
      const bar = (i / 3) | 0;
      if (MEL[i]) tone(ac, master, MEL[i]!, nextT, 0.2, 1.8);
      if (i % 3 === 0) tone(ac, master, BASS[bar]!, nextT, 0.15, 2.6);
      else HAR[bar]!.forEach((m) => tone(ac!, master!, m, nextT, 0.045, 0.9));
      nextT += BEAT;
      stepN++;
    }
    const i = stepN % MEL.length;
    onStep(i / MEL.length, i * BEAT);
  };
  return {
    async play() {
      if (!ac) {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ac = new Ctx();
        master = ac.createGain();
        master.gain.value = 0.8;
        an = ac.createAnalyser();
        an.fftSize = 64;
        const dl = ac.createDelay();
        const fb = ac.createGain();
        const wet = ac.createGain();
        dl.delayTime.value = BEAT * 0.75;
        fb.gain.value = 0.32;
        wet.gain.value = 0.35;
        master.connect(an);
        master.connect(dl);
        dl.connect(fb).connect(dl);
        dl.connect(wet).connect(an);
        an.connect(ac.destination);
      }
      await ac.resume();
      nextT = ac.currentTime + 0.06;
      clearInterval(timer);
      timer = setInterval(sched, 60);
      sched();
    },
    stop() {
      clearInterval(timer);
      ac?.suspend().catch(() => undefined);
    },
    levels(out: Uint8Array<ArrayBuffer>) {
      an?.getByteFrequencyData(out);
    },
    close() {
      clearInterval(timer);
      ac?.close().catch(() => undefined);
      ac = null;
    },
  };
}
