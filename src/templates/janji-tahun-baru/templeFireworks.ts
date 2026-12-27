import * as THREE from "three149";
import type { TempleNightHooks } from "./threeui/temple-night/TempleNightScene";

/*
 * Kembang api di langit BELAKANG aula kuil Temple Night (three r149, sama dengan dunia kuil).
 * Partikel additive yang ikut uji kedalaman (atap & pepohonan menutupinya) tetapi tidak
 * menulis kedalaman, tanpa kabut, dan dengan warna HDR (>1) supaya ikut berpendar di rantai
 * bloom asli. Dunia, kamera, dan shader kuil tidak diubah — objek ini ditambahkan lewat hook.
 */

const POOL = 2400;
const GRAVITY = -2.4;
const PALETTE = [0x7cf0c2, 0xf2c46d, 0xff7aa8, 0x9fd0ff, 0xffb36b];

/**
 * Pusat ledakan dipilih di ruang layar (NDC) lalu diproyeksikan ke langit di belakang aula
 * (z −48…−62; aula sekitar z −20…−30). Kamera kuil berganti komposisi antara desktop dan HP
 * portrait, jadi posisi tetap di ruang dunia bisa jatuh di luar layar; NDC selalu kelihatan.
 * Bagian yang tertutup atap disembunyikan oleh uji kedalaman.
 */
const SKY_NDC = { x: [-0.85, 0.85] as const, y: [0.35, 0.88] as const };
/** Layar landscape: atap memenuhi tengah atas, langit terbuka di kiri & kanan aula. */
const SKY_NDC_WIDE = { x: [0.42, 0.94] as const, y: [0.12, 0.85] as const };
const SKY_Z = [-62, -48] as const;
/** Jarak pandang yang dipakai saat kamera belum tersedia. */
const FALLBACK = { x: [-12, 12] as const, y: [21, 33] as const };

function spriteTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.75)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function createTempleFireworks(options: { reducedMotion?: boolean } = {}): TempleNightHooks {
  const pos = new Float32Array(POOL * 3);
  const col = new Float32Array(POOL * 3);
  const vel = new Float32Array(POOL * 3);
  const base = new Float32Array(POOL * 3);
  const life = new Float32Array(POOL);
  const max = new Float32Array(POOL);
  let cursor = 0;
  let timer = 0.4;
  const every = options.reducedMotion ? 3.2 : 1.1;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("color", new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const map = spriteTexture();
  const material = new THREE.PointsMaterial({
    size: 0.9,
    map,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -1;

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  let camera: THREE.PerspectiveCamera | null = null;
  const ray = new THREE.Vector3();
  const burst = () => {
    const cz = rand(...SKY_Z);
    let cx = rand(...FALLBACK.x);
    let cy = rand(...FALLBACK.y);
    if (camera) {
      // Sinar dari kamera melewati titik layar acak, dipotong di bidang z = cz.
      let nx: number, ny: number;
      if (camera.aspect > 1) {
        nx = rand(...SKY_NDC_WIDE.x) * (Math.random() < 0.5 ? -1 : 1);
        ny = rand(...SKY_NDC_WIDE.y);
      } else {
        nx = rand(...SKY_NDC.x);
        ny = rand(...SKY_NDC.y);
      }
      ray.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
      if (ray.z < -1e-3) {
        const t = (cz - camera.position.z) / ray.z;
        cx = camera.position.x + ray.x * t;
        cy = camera.position.y + ray.y * t;
      }
    }
    const color = new THREE.Color(PALETTE[Math.floor(Math.random() * PALETTE.length)]!);
    const n = options.reducedMotion ? 120 : 220;
    const speed = rand(4.5, 7);
    for (let i = 0; i < n; i++) {
      const k = cursor;
      cursor = (cursor + 1) % POOL;
      // Arah acak merata di bola.
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const s = speed * rand(0.75, 1);
      vel[k * 3] = r * Math.cos(t) * s;
      vel[k * 3 + 1] = u * s;
      vel[k * 3 + 2] = r * Math.sin(t) * s * 0.6;
      pos[k * 3] = cx;
      pos[k * 3 + 1] = cy;
      pos[k * 3 + 2] = cz;
      // HDR: >1 agar rantai bloom asli menangkapnya.
      base[k * 3] = color.r * 1.7;
      base[k * 3 + 1] = color.g * 1.7;
      base[k * 3 + 2] = color.b * 1.7;
      life[k] = 0;
      max[k] = rand(1.4, 2.3);
    }
  };

  return {
    onSceneReady({ scene, camera: cam }) {
      camera = cam as THREE.PerspectiveCamera;
      (scene as THREE.Scene).add(points);
    },
    onFrame(dt) {
      timer -= dt;
      if (timer <= 0) {
        burst();
        timer = every * rand(0.6, 1.3);
      }
      for (let k = 0; k < POOL; k++) {
        if (max[k] === 0) continue;
        life[k] += dt;
        const f = 1 - life[k] / max[k];
        if (f <= 0) {
          max[k] = 0;
          col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 0;
          continue;
        }
        const drag = Math.exp(-1.6 * dt);
        vel[k * 3] *= drag;
        vel[k * 3 + 1] = vel[k * 3 + 1] * drag + GRAVITY * dt;
        vel[k * 3 + 2] *= drag;
        pos[k * 3] += vel[k * 3] * dt;
        pos[k * 3 + 1] += vel[k * 3 + 1] * dt;
        pos[k * 3 + 2] += vel[k * 3 + 2] * dt;
        // Additive: meredupkan warna = memudarkan percikan.
        const a = f * f;
        col[k * 3] = base[k * 3] * a;
        col[k * 3 + 1] = base[k * 3 + 1] * a;
        col[k * 3 + 2] = base[k * 3 + 2] * a;
      }
      geometry.attributes.position!.needsUpdate = true;
      geometry.attributes.color!.needsUpdate = true;
    },
    onDispose() {
      points.removeFromParent();
      camera = null;
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
