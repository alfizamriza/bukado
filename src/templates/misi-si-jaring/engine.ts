import * as THREE from "three";
import { Governor, pickTier, QUALITY, type Tier } from "../kebun-bunga/quality";
import { SHARDS, type Step } from "./content";
import { Effects } from "./effects";
import * as glsl from "./shaders";
import { BOX, cake, candle, fireEscape, reliefTexture, toolbox, TOOLS, waterTower } from "./tools";
import { planTunnel, shardZ, type TunnelPlan } from "./tunnel";

/*
 * Satu mesin, dua adegan: kota (peta, gang, atap) dan lorong waktu. React memberi
 * tahu langkah yang aktif lewat go(); mesin mengurus kamera, benda, dan efek, lalu
 * melaporkan letak benda di layar supaya tombol HTML bisa menempel di atasnya.
 */

export type Look = { low: string; high: string; dusk: string; duskHigh: string; ink: string };
export const LOOKS: Record<string, Look> = {
  merah: { low: "#f2dcb0", high: "#d9bd8c", dusk: "#c2182b", duskHigh: "#4a0911", ink: "#c2182b" },
  jingga: { low: "#f6d5a0", high: "#dfa96a", dusk: "#cc4a14", duskHigh: "#4c1606", ink: "#c6420f" },
  marun: { low: "#dfcdc4", high: "#a9939a", dusk: "#84163a", duskHigh: "#250613", ink: "#9a1c46" },
};

export type Spot = { x: number; y: number; w: number; h: number; on: number };
export type Frame = { u: number; /** terang lorong, 0 gelap sampai 1 krem */ light: number; pins: Spot[]; cake: Spot; photos: Spot[]; shards: Spot[] };
export type WorldOptions = {
  look: Look;
  photos: string[];
  target: string;
  candles: number;
  pins: number;
  onFrame: (f: Frame) => void;
  onFail: () => void;
  onWrong: () => void;
  onFound: () => void;
  /** Tidak ada lagi perkakas yang menutupi benda. */
  onClear: () => void;
};

type Pose = { at: [number, number, number]; to: [number, number, number]; /** lebar yang harus terlihat di titik `to` */ fit: number };
type Tool = { mesh: THREE.InstancedMesh; index: number; at: THREE.Vector3; to: THREE.Vector3; spin: number; tilt: number; out: boolean; bump: number };

const ROOF = new THREE.Vector3(9.5, 30, -19);
const CAKE = ROOF.clone().add(new THREE.Vector3(0, 1.0, -1.2));
const DIVE: Pose[] = [
  { at: [0, 185, 30], to: [0, 0, -6], fit: 90 },
  { at: [0, 88, 46], to: [0, 6, -20], fit: 40 },
  { at: [0, 13, 24], to: [0, 15, -30], fit: 5 },
  { at: [0, 5.2, 4.1], to: [0, 0.45, 0], fit: 5.0 },
];
const ROOF_POSE: Pose = { at: [ROOF.x, ROOF.y + 3.1, ROOF.z + 5.4], to: [CAKE.x, CAKE.y + 0.9, CAKE.z], fit: 4.6 };
const PINS: [number, number, number][] = [
  [-22, 30, -14],
  [15, 30, -34],
  [-20, 30, -54],
  [13, 30, -76],
];
const FOV = 46;
const CARD = new THREE.Vector3(0.15, 0.24, 0.05);
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;

/** Acak yang selalu sama, supaya kota tidak berubah tiap dibuka. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export class World {
  private renderer: THREE.WebGLRenderer;
  private city = new THREE.Scene();
  private tunnel = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600);
  private mirrorCamera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600);
  private mirror: THREE.WebGLRenderTarget | null = null;
  private effects: Effects;
  private tier: Tier;
  private dpr: number;
  private governor: Governor;
  private small: boolean;
  private raf = 0;
  private last = 0;
  private time = 0;
  private dead = false;
  private step: Step = "buka";
  private stepAt = 0;
  private u = 0;
  private from: { at: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private roll = 0;
  private aim = new THREE.Vector3();
  private materials: THREE.ShaderMaterial[] = [];
  private textures: THREE.Texture[] = [];
  private roofFloor: THREE.Object3D | null = null;
  private tools: Tool[] = [];
  private toolRoot = new THREE.Group();
  private card: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;
  private foundAt = -1;
  private cleared = false;
  private held: { tool: Tool | null; id: number; x: number; y: number; moved: boolean; grab: THREE.Vector3 } | null = null;
  private ray = new THREE.Raycaster();
  private flames: THREE.InstancedBufferAttribute | null = null;
  private lit: number;
  private plan: TunnelPlan;
  private walls: THREE.Mesh[] = [];
  private photos: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  private shards: { mesh: THREE.Mesh; takenAt: number }[] = [];
  private doneAt = -1;
  private half = new THREE.Vector2(3.4, 2.7);
  private shared = {
    uTime: { value: 0 },
    uHdr: { value: 0 },
    uPaper: { value: new THREE.Color("#f4e3c0") },
    uKeep: { value: 0 },
  };
  private ink = {
    uRelief: { value: null as THREE.Texture | null },
    uMirror: { value: null as THREE.Texture | null },
    uMirrorView: { value: new THREE.Matrix4() },
    uMirrorOn: { value: 0 },
    uClip: { value: -1e6 },
    uGlowUp: { value: 1 },
    uPbr: { value: 1 },
    uEye: { value: new THREE.Vector3() },
    uKey: { value: new THREE.Vector3(0.42, 0.75, 0.5).normalize() },
    uKeyColor: { value: new THREE.Color() },
    uSkyLight: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() },
    uCandle: { value: CAKE.clone().add(new THREE.Vector3(0, 1.7, 0.3)) },
    uCandleOn: { value: 0 },
    uLamps: { value: [new THREE.Vector3(-2.2, 6.3, -2.4), new THREE.Vector3(2.3, 7.4, -19)] },
  };
  private sky = { uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uMoon: { value: new THREE.Color(1.15, 1.0, 0.74) }, uMoonDir: { value: new THREE.Vector3(0.24, 0.3, -1).normalize() } };
  private look!: { low: THREE.Color; high: THREE.Color; dusk: THREE.Color; duskHigh: THREE.Color };
  private photoInk = { value: new THREE.Color() };
  private burst = { value: 0 };
  private burstAt = -1;
  private hall = { uHalf: { value: this.half }, uLight: { value: 0 }, uPulse: { value: 0 }, uBend: { value: new THREE.Vector2() } };
  private v = new THREE.Vector3();
  private sunAt = new THREE.Vector2();

  constructor(
    private canvas: HTMLCanvasElement,
    private options: WorldOptions,
  ) {
    this.lit = options.candles;
    this.plan = planTunnel(options.photos.length, SHARDS);
    this.small = Math.min(window.innerWidth, window.innerHeight) < 700 || window.matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.dpr = Math.min(window.devicePixelRatio || 1, this.small ? 1.75 : 2);
    const gl = this.renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    this.tier = pickTier({
      small: this.small,
      memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
      cores: navigator.hardwareConcurrency,
      renderer: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
      floatTargets: this.renderer.extensions.has("EXT_color_buffer_float") || this.renderer.extensions.has("EXT_color_buffer_half_float"),
    });
    this.governor = new Governor({ tier: this.tier, dpr: this.dpr });
    this.effects = new Effects(this.renderer, { uPaper: this.shared.uPaper, uKeep: this.shared.uKeep }, this.shared.uTime);
    this.camera.rotation.order = this.mirrorCamera.rotation.order = "YXZ";
    this.setLook(options.look);
    canvas.addEventListener("webglcontextlost", this.lost);
    canvas.addEventListener("pointerdown", this.down);
    window.addEventListener("pointermove", this.move);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
    document.addEventListener("visibilitychange", this.visibility);
    window.addEventListener("resize", this.resize);
  }

  async build(): Promise<void> {
    const relief = reliefTexture();
    relief.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures.push(relief);
    this.ink.uRelief.value = relief;
    this.buildCity();
    this.buildBox();
    this.buildRoof();
    this.buildTunnel();
    this.applyTier();
    this.renderer.setRenderTarget(this.effects.sceneTarget);
    const ready = Promise.all([this.renderer.compileAsync(this.city, this.camera), this.renderer.compileAsync(this.tunnel, this.camera)]).catch(() => undefined);
    this.renderer.setRenderTarget(null);
    await ready;
    if (!this.dead) this.visibility();
  }

  setLook(l: Look) {
    this.look = { low: new THREE.Color(l.low), high: new THREE.Color(l.high), dusk: new THREE.Color(l.dusk), duskHigh: new THREE.Color(l.duskHigh) };
    this.photoInk.value.set(l.ink);
  }

  /** Pindah langkah. `jump` tanpa gerakan kamera (pratinjau editor). */
  go(step: Step, jump = false) {
    if (step === this.step && !jump) return;
    this.from = jump || this.inTunnel(step) !== this.inTunnel(this.step) ? null : { at: this.camera.position.clone(), to: this.aim.clone() };
    this.step = step;
    this.stepAt = this.time;
    this.u = 0;
    if (step === "kotak") this.resetBox();
    if (step === "kuis" || step === "buka") this.relight();
    if (step === "lorong") {
      this.doneAt = -1;
      this.shards.forEach((s) => (s.takenAt = -1));
    }
    else if (this.inTunnel(step) && this.doneAt < 0) this.doneAt = this.time - 9; // tanpa misi lorong: langsung terang
  }

  /* ---------- Misi 1 ---------- */

  /** Singkirkan satu perkakas teratas (tombol bantuan & papan ketik). */
  assist() {
    const next = this.tools.filter((t) => !t.out).sort((a, b) => b.at.y - a.at.y)[0];
    if (next) this.toss(next);
  }

  /** Ambil benda lewat tombol. */
  take() {
    if (this.foundAt >= 0 || this.step !== "kotak") return;
    this.foundAt = this.time;
    this.options.onFound();
  }

  /* ---------- Misi 2 ---------- */

  blow() {
    if (this.lit > 0) this.lit--;
    if (this.lit === 0 && this.burstAt < 0) this.burstAt = this.time;
  }
  private relight() {
    this.lit = this.options.candles;
    this.burstAt = -1;
  }

  /* ---------- Misi 3 ---------- */

  collect(i: number) {
    const s = this.shards[i];
    if (s && s.takenAt < 0) s.takenAt = this.time;
  }
  /** Semua pecahan terkumpul: jam menyatu, lorong berubah terang. */
  unite() {
    this.doneAt = this.time;
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.canvas.removeEventListener("pointerdown", this.down);
    window.removeEventListener("pointermove", this.move);
    window.removeEventListener("pointerup", this.up);
    window.removeEventListener("pointercancel", this.up);
    document.removeEventListener("visibilitychange", this.visibility);
    window.removeEventListener("resize", this.resize);
    for (const s of [this.city, this.tunnel])
      s.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        (o.geometry as THREE.BufferGeometry).dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.mirror?.dispose();
    this.effects.dispose();
    this.renderer.dispose();
  }

  /* ---------- Penyusun adegan ---------- */

  private material(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: THREE.ShaderMaterialParameters = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.shared, ...uniforms }, ...extra });
    this.materials.push(m);
    return m;
  }

  private inked(kind: number, vertexColors = false) {
    return this.material(glsl.inkVertex, glsl.inkFragment, { ...this.ink, uKind: { value: kind } }, { vertexColors });
  }

  private many(geometry: THREE.BufferGeometry, material: THREE.Material, items: { at: [number, number, number]; size?: [number, number, number]; turn?: number; color?: THREE.ColorRepresentation }[], parent: THREE.Object3D = this.city) {
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...it.at), q.setFromAxisAngle(up, it.turn ?? 0), new THREE.Vector3(...(it.size ?? [1, 1, 1]))));
      mesh.setColorAt(i, c.set(it.color ?? "#ffffff"));
    });
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  }

  private buildCity() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.material(glsl.skyVertex, glsl.skyFragment, this.sky, { side: THREE.BackSide, depthWrite: false }));
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.city.add(sky);

    const r = dice(20270102);
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const blocks: Parameters<World["many"]>[2] = [];
    const caps: typeof blocks = [];
    const towers: typeof blocks = [];
    const vents: typeof blocks = [];
    const tones = ["#5d5552", "#4a4546", "#6b625c", "#3d393b", "#544e50"];
    for (let i = -7; i < 7; i++)
      for (let j = -9; j < 7; j++) {
        const x = (i + 0.5) * 19;
        const z = j * 19;
        const isRoof = i === 0 && j === -1;
        const near = Math.abs(i + 0.5) < 1;
        let h = isRoof ? ROOF.y : 15 + r() * 21 + (Math.hypot(i, j) > 5 ? r() * 16 : 0);
        if (i >= 0 && j >= 0 && i < 2) h = Math.min(h, 21); // jangan menutupi kamera di atap
        if (i >= -1 && i <= 1 && j < -1) h = Math.min(h, 30.5);
        const w = near ? 13 : 12 + r() * 2.5;
        const d = 14 + r() * 2;
        const color = tones[Math.floor(r() * tones.length)]!;
        blocks.push({ at: [x, h / 2, z], size: [w, h, d], color });
        if (isRoof) continue;
        caps.push({ at: [x, h - 0.5, z], size: [w + 0.9, 0.9, d + 0.9], color: "#2c292b" });
        if (r() > 0.45) towers.push({ at: [x + (r() - 0.5) * 6, h, z + (r() - 0.5) * 6], turn: r() * 3, size: [1, 1, 1] });
        for (let k = 0; k < 3; k++) vents.push({ at: [x + (r() - 0.5) * 9, h + 0.5, z + (r() - 0.5) * 10], size: [1 + r() * 1.6, 1, 1 + r() * 1.6], color: "#6a6462" });
      }
    const facade = this.inked(1);
    this.many(cube, facade, blocks);
    const plain = this.inked(0);
    this.many(cube.clone(), plain, [...caps, ...vents]);
    const painted = this.inked(0, true);
    this.many(waterTower(), painted, towers);

    const stairs: typeof blocks = [];
    for (const [side, z] of [[-1, -8], [1, -14], [-1, -27], [1, 5], [-1, 10], [1, -33]] as const)
      for (let f = 1; f < 6; f++) stairs.push({ at: [side * 3, f * 3.1, z], turn: side < 0 ? 0 : Math.PI });
    this.many(fireEscape(), painted, stairs);

    // Kabel antar gedung
    const wires = Array.from({ length: 9 }, (_, i) => ({ at: [0, 9 + ((i * 7) % 11), -6 - i * 5.5] as [number, number, number], size: [6.4, 0.04, 0.04] as [number, number, number], turn: ((i % 3) - 1) * 0.32, color: "#050505" }));
    this.many(cube.clone(), plain, wires);
    this.many(cube.clone(), this.inked(3), [{ at: [0, -0.5, -20], size: [420, 1, 420], color: "#4c484a" }]);

    // Lampu gang + kerucut cahayanya
    const lamps = this.ink.uLamps.value;
    const beam = this.material(glsl.beamVertex, glsl.beamFragment, { uGlowUp: this.ink.uGlowUp }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    lamps.forEach((l) => {
      const s = Math.sign(l.x);
      this.many(cube.clone(), plain, [
        { at: [l.x + s * 0.4, l.y + 0.25, l.z], size: [0.9, 0.08, 0.08], color: "#111" },
        { at: [l.x, l.y + 0.14, l.z], size: [0.5, 0.2, 0.5], color: "#111" },
      ]);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, l.y, 28, 1, true), beam);
      cone.position.set(l.x, l.y / 2, l.z);
      this.city.add(cone);
    });
  }

  private loadPhoto(url: string, mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>, aspect: number) {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(url, (t) => {
      if (this.dead) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.textures.push(t);
      const img = t.image as HTMLImageElement;
      const k = img.width / img.height / aspect;
      const u = mesh.material.uniforms;
      u.uMap!.value = t;
      (u.uCrop!.value as THREE.Vector2).set(Math.min(1, 1 / k), Math.min(1, k));
      u.uReady!.value = 1;
    });
  }

  private photoMaterial(near: number) {
    return this.material(
      glsl.tunnelVertex,
      glsl.photoFragment,
      { uBend: this.hall.uBend, uLight: this.hall.uLight, uMap: { value: null }, uCrop: { value: new THREE.Vector2(1, 1) }, uNear: { value: near }, uReady: { value: 0 }, uInk: this.photoInk },
      { side: THREE.DoubleSide },
    );
  }

  private buildBox() {
    const painted = this.inked(4, true);
    this.many(toolbox(), painted, [{ at: [0, 0, 0] }], this.toolRoot);
    const r = dice(77);
    const COPIES = 3;
    TOOLS.forEach((make, k) => {
      const items = Array.from({ length: k < 2 ? COPIES : 2 }, () => ({ at: [0, 0, 0] as [number, number, number] }));
      const mesh = this.many(make(), painted, items, this.toolRoot);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      items.forEach((_, index) => this.tools.push({ mesh, index, at: new THREE.Vector3(), to: new THREE.Vector3(), spin: r() * 6.28, tilt: 0, out: false, bump: -1 }));
    });
    const cardMaterial = this.photoMaterial(1);
    cardMaterial.uniforms.uBend = { value: new THREE.Vector2() };
    cardMaterial.uniforms.uLight = { value: 1 };
    this.card = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), cardMaterial);
    this.toolRoot.add(this.card);
    this.loadPhoto(this.options.target, this.card, 1);
    this.city.add(this.toolRoot);
    this.resetBox();
  }

  private resetBox() {
    this.foundAt = -1;
    this.cleared = false;
    this.held = null;
    // Lapis bawah menutupi benda, lapis atas mengisi kotak.
    const over: [number, number][] = [[0, -0.35], [0.1, 0.05], [0.25, 0.42], [-0.3, 0.1], [0.55, 0], [0.05, 0.25]];
    const r = dice(4242);
    const order = this.tools.map((_, i) => (i * 5) % this.tools.length);
    order.forEach((k, n) => {
      const t = this.tools[k]!;
      const spot = over[n];
      const x = spot ? CARD.x + spot[0] : (r() - 0.5) * 2.1;
      const z = spot ? CARD.z + spot[1] : (r() - 0.5) * 1.3;
      t.at.set(x, 0.42 + n * 0.055, z);
      t.to.copy(t.at);
      t.spin = spot ? (n % 2 ? 0.35 : -0.3) + n * 0.7 : r() * 6.28;
      t.tilt = (r() - 0.5) * 0.16;
      t.out = false;
      t.bump = -1;
    });
    this.card?.position.copy(CARD);
    this.card?.rotation.set(-Math.PI / 2, 0, 0.16);
    this.card?.scale.setScalar(1);
    if (this.card) this.card.visible = true;
  }

  private toss(t: Tool) {
    t.out = true;
    const side = t.at.x >= CARD.x ? 1 : -1;
    t.to.set(side * (BOX.x + 1.05 + ((t.index * 0.3) % 0.5)), 0.12, clamp(t.at.z * 1.4, -1.2, 1.4));
    this.checkClear();
  }

  private checkClear() {
    if (this.cleared) return;
    if (this.tools.some((t) => !t.out && Math.hypot(t.to.x - CARD.x, t.to.z - CARD.z) < 0.95)) return;
    this.cleared = true;
    this.options.onClear();
  }

  private buildRoof() {
    const plain = this.inked(0);
    const painted = this.inked(0, true);
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const { x, y, z } = ROOF;
    this.roofFloor = this.many(cube, this.inked(2), [{ at: [x, y + 0.02, z], size: [12.9, 0.06, 15.9], color: "#3e3a3c" }]);
    this.many(cube.clone(), plain, [
      { at: [x, y + 0.45, z - 7.8], size: [13.4, 0.9, 0.5], color: "#5d5552" },
      { at: [x - 6.5, y + 0.45, z], size: [0.5, 0.9, 16], color: "#5d5552" },
      { at: [x + 6.5, y + 0.45, z], size: [0.5, 0.9, 16], color: "#5d5552" },
      // Meja kue
      { at: [CAKE.x, CAKE.y - 0.1, CAKE.z], size: [3, 0.12, 2.5], color: "#2a2729" },
      ...[-1.3, 1.3].flatMap((a) => [-1.05, 1.05].map((b) => ({ at: [CAKE.x + a, y + 0.46, CAKE.z + b] as [number, number, number], size: [0.12, 0.9, 0.12] as [number, number, number], color: "#1c1a1c" }))),
      { at: [x - 4.4, y + 1.1, z - 5.4], size: [2.2, 2.2, 1.8], color: "#6a6462" },
    ]);
    this.many(waterTower(), painted, [{ at: [x + 4.4, y, z - 5.2] }]);
    this.many(cake(), painted, [{ at: [CAKE.x, CAKE.y, CAKE.z] }]);

    const n = this.options.candles;
    const spots = Array.from({ length: n }, (_, i): [number, number, number] => {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2;
      const d = n === 1 ? 0 : 0.42;
      return [CAKE.x + Math.cos(a) * d, CAKE.y + 1.22, CAKE.z + Math.sin(a) * d];
    });
    this.many(candle(), painted, spots.map((at) => ({ at })));
    const flame = new THREE.PlaneGeometry(1, 1);
    this.flames = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1).setUsage(THREE.DynamicDrawUsage);
    flame.setAttribute("aOn", this.flames);
    flame.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i * 0.37) % 1), 1));
    this.many(flame, this.material(glsl.flameVertex, glsl.flameFragment, {}), spots.map(([a, b, c]) => ({ at: [a, b + 0.24, c] })));

    const COUNT = 320;
    const r = dice(9);
    const bits = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    bits.index = plane.index;
    bits.setAttribute("position", plane.getAttribute("position"));
    bits.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4).map(() => r()), 4));
    bits.instanceCount = COUNT;
    const confetti = new THREE.Mesh(bits, this.material(glsl.confettiVertex, glsl.confettiFragment, { uBurst: this.burst, uFrom: { value: CAKE.clone().add(new THREE.Vector3(0, 0.6, 0)) } }, { side: THREE.DoubleSide }));
    confetti.frustumCulled = false;
    this.city.add(confetti);
  }

  private backdrop = new THREE.Color(0);
  private buildTunnel() {
    this.tunnel.background = this.backdrop;
    const wall = this.material(glsl.tunnelVertex, glsl.tunnelFragment, this.hall, { side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 64), wall);
      m.frustumCulled = false;
      this.walls.push(m);
      this.tunnel.add(m);
    }
    this.options.photos.forEach((url) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1, 10, 10), this.photoMaterial(0));
      m.frustumCulled = false;
      this.photos.push(m);
      this.tunnel.add(m);
      this.loadPhoto(url, m, 0.8);
    });
    const shard = this.material(glsl.shardVertex, glsl.shardFragment, { uBend: this.hall.uBend });
    for (let i = 0; i < SHARDS; i++) {
      // Juring jam: kelimanya membentuk satu lingkaran saat menyatu.
      const a = (i / SHARDS) * Math.PI * 2;
      const s = new THREE.Shape();
      const w = (Math.PI * 2) / SHARDS - 0.07;
      s.moveTo(Math.cos(a) * 0.14, Math.sin(a) * 0.14);
      s.absarc(0, 0, 0.62, a, a + w, false);
      s.absarc(0, 0, 0.14, a + w, a, true);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 8 });
      const mesh = new THREE.Mesh(g, shard);
      mesh.frustumCulled = false;
      this.shards.push({ mesh, takenAt: -1 });
      this.tunnel.add(mesh);
    }
    this.layTunnel();
  }

  private layTunnel() {
    const { x, y } = this.half;
    const L = 130;
    // Dinding: lebar bidang ke atas, panjangnya menyusuri z.
    const upright = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    const lying = new THREE.Euler(-Math.PI / 2, 0, 0);
    const set = (m: THREE.Mesh, w: number, e: THREE.Euler, px: number, py: number) => {
      m.scale.set(w, L, 1);
      m.rotation.copy(e);
      m.position.set(px, py, 0);
    };
    if (this.walls.length) {
      set(this.walls[0]!, x * 2, lying, 0, -y);
      set(this.walls[1]!, x * 2, lying, 0, y);
      set(this.walls[2]!, y * 2, upright, -x, 0);
      set(this.walls[3]!, y * 2, upright, x, 0);
    }
    this.photos.forEach((m, i) => {
      const p = this.plan.photos[i]!;
      const side = p.wall === "kanan" || p.wall === "kiri";
      const size = side ? y * 1.55 : Math.min(x * 1.5, 3.6);
      m.scale.set(size * 1.1, size * 1.1, 1);
      const gap = 0.06;
      if (p.wall === "kanan") m.rotation.set(0, -Math.PI / 2, 0);
      else if (p.wall === "kiri") m.rotation.set(0, Math.PI / 2, 0);
      else if (p.wall === "lantai") m.rotation.set(-Math.PI / 2, 0, 0);
      else m.rotation.set(Math.PI / 2, 0, 0);
      m.position.set(p.wall === "kanan" ? x - gap : p.wall === "kiri" ? gap - x : 0, p.wall === "lantai" ? gap - y : p.wall === "langit" ? y - gap : 0, p.z);
    });
  }

  /* ---------- Kualitas ---------- */

  private applyTier() {
    const q = QUALITY[this.tier];
    this.renderer.setPixelRatio(this.dpr);
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.mirrorCamera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.mirrorCamera.updateProjectionMatrix();
    this.half.set(clamp((w / h) * 2.3, 1.75, 3.6), clamp(2.7 / Math.max(0.8, w / h / 1.6), 2.5, 3.1));
    this.layTunnel();
    this.effects.resize(q);
    this.shared.uHdr.value = q.post ? 1 : 0;
    this.ink.uPbr.value = q.pbr ? 1 : 0;
    this.mirror?.dispose();
    this.mirror = q.mirror ? new THREE.WebGLRenderTarget(Math.round(w * this.dpr * q.mirror), Math.round(h * this.dpr * q.mirror), { type: THREE.HalfFloatType }) : null;
    this.ink.uMirror.value = this.mirror?.texture ?? null;
  }

  private resize = () => this.applyTier();
  private lost = (e: Event) => {
    e.preventDefault();
    this.options.onFail();
  };
  private visibility = () => {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.dead || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  };

  /* ---------- Sentuhan di kotak perkakas ---------- */

  private cast(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
  }
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  private down = (e: PointerEvent) => {
    if (this.step !== "kotak" || this.foundAt >= 0 || this.held || !this.card) return;
    this.cast(e);
    const hit = this.ray.intersectObjects([this.card, ...new Set(this.tools.map((t) => t.mesh))], false)[0];
    if (!hit) return;
    if (hit.object === this.card) return this.take();
    const tool = this.tools.find((t) => t.mesh === hit.object && t.index === hit.instanceId);
    if (!tool) return;
    this.plane.constant = -hit.point.y;
    this.held = { tool, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, grab: hit.point.clone().sub(tool.at) };
  };
  private move = (e: PointerEvent) => {
    const h = this.held;
    if (!h?.tool || h.id !== e.pointerId) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 7) return;
    h.moved = true;
    this.cast(e);
    if (!this.ray.ray.intersectPlane(this.plane, this.v)) return;
    this.v.sub(h.grab);
    h.tool.to.set(clamp(this.v.x, -3.1, 3.1), 1.35, clamp(this.v.z, -2, 2.3));
  };
  private up = (e: PointerEvent) => {
    const h = this.held;
    if (!h?.tool || h.id !== e.pointerId) return;
    this.held = null;
    const t = h.tool;
    if (!h.moved) {
      t.bump = this.time;
      this.options.onWrong();
      return;
    }
    const inside = Math.abs(t.to.x) < BOX.x + 0.1 && Math.abs(t.to.z) < BOX.z + 0.1;
    t.out = !inside;
    t.to.y = inside ? 0.95 : 0.12;
    if (!inside && Math.abs(t.to.x) < BOX.x + 0.5 && Math.abs(t.to.z) < BOX.z + 0.3) t.to.x = Math.sign(t.to.x || 1) * (BOX.x + 1);
    this.checkClear();
  };

  /* ---------- Tiap frame ---------- */

  private inTunnel = (s: Step) => s === "lorong" || s === "ucapan" || s === "undangan" || s === "akhir";

  private pose(p: Pose, at: THREE.Vector3, to: THREE.Vector3) {
    at.set(...p.at);
    to.set(...p.to);
    const d = at.distanceTo(to);
    const need = p.fit / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * Math.min(this.camera.aspect, 1.6));
    if (need > d) at.sub(to).multiplyScalar(need / d).add(to);
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const ms = now - this.last;
    this.last = now;
    const dt = Math.min(ms, 250) / 1000; // tetap mengikuti waktu nyata di perangkat lambat
    this.time += dt;
    this.shared.uTime.value = this.time;
    const level = this.governor.sample(ms);
    if (level) {
      this.tier = level.tier;
      this.dpr = level.dpr;
      this.applyTier();
    }
    const reach = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const goal = this.step === "buka" || this.step === "lorong" ? clamp(window.scrollY / reach, 0, 1) : 0;
    this.u += (goal - this.u) * (1 - Math.exp(-dt * 6));
    const age = this.time - this.stepAt;
    if (this.inTunnel(this.step)) this.runTunnel(dt);
    else this.runCity(dt, age);
  };

  private lower = 0;
  private camAt = new THREE.Vector3();
  private camTo = new THREE.Vector3();
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();

  private runCity(dt: number, age: number) {
    const { camAt, camTo } = this;
    const roof = this.step === "kuis" || this.step === "lilin";
    if (this.step === "buka") {
      const k = this.u * (DIVE.length - 1);
      const i = Math.min(DIVE.length - 2, Math.floor(k));
      this.pose(DIVE[i]!, camAt, camTo);
      this.pose(DIVE[i + 1]!, this.tmpA, this.tmpB);
      const t = ease(k - i);
      camAt.lerp(this.tmpA, t);
      camTo.lerp(this.tmpB, t);
      if (i === 0) camAt.x += Math.sin(this.time * 0.25) * 4 * (1 - t);
    } else this.pose(roof ? ROOF_POSE : DIVE[3]!, camAt, camTo);
    // Panel kuis menutupi bagian bawah: arahkan kamera lebih rendah supaya kuenya naik.
    this.lower += ((this.step === "kuis" ? (this.camera.aspect < 1 ? 1.9 : 0.6) : 0) - this.lower) * (1 - Math.exp(-dt * 3));
    if (roof) camTo.y -= this.lower;

    // Berayun ke langkah berikutnya: lengkung ke atas dengan badan kamera ikut miring.
    this.roll = 0;
    const SWING = roof ? 3 : 1.4;
    if (this.from && age < SWING) {
      const t = ease(age / SWING);
      const lift = roof && this.step === "kuis" ? Math.sin(t * Math.PI) * 9 : 0;
      this.tmpA.copy(camAt);
      camAt.lerpVectors(this.from.at, this.tmpA, t);
      if (lift) {
        // Naik lurus di gang dulu, baru menyeberang ke atap, supaya tidak menembus gedung.
        camAt.y = mix(this.from.at.y, this.tmpA.y, ease(clamp(t * 1.7, 0, 1)));
        const across = ease(clamp((t - 0.4) / 0.6, 0, 1));
        camAt.x = mix(this.from.at.x, this.tmpA.x, across);
        camAt.z = mix(this.from.at.z, this.tmpA.z, across);
      }
      camTo.lerpVectors(this.from.to, this.tmpB.copy(camTo), ease(clamp(t * 1.15, 0, 1)));
      camAt.y += lift;
      if (lift) this.roll = Math.sin(t * Math.PI * 2) * 0.22;
    }
    camAt.x += Math.sin(this.time * 0.6) * 0.05;
    camAt.y += Math.sin(this.time * 0.8) * 0.035;
    this.aim.copy(camTo);
    this.camera.position.copy(camAt);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(camTo);
    this.camera.rotation.z += this.roll;
    this.camera.updateMatrixWorld();

    // Langit dan cahaya: krem di gang, merah senja di atap.
    const night = roof ? (this.from && this.step === "kuis" ? ease(clamp(age / 2.6, 0, 1)) : 1) : 0;
    this.sky.uLow.value.lerpColors(this.look.low, this.look.dusk, night);
    this.sky.uHigh.value.lerpColors(this.look.high, this.look.duskHigh, night);
    this.ink.uFog.value.copy(this.sky.uLow.value).multiplyScalar(mix(0.8, 0.55, night));
    const top = this.step === "buka" ? clamp(1 - this.u * 2.2, 0, 1) : 0;
    this.ink.uKeyColor.value.setRGB(0.95, 0.84, 0.64).multiplyScalar(mix(1.15, 0.85, night) + top * 1.3);
    this.ink.uSkyLight.value.setRGB(0.66, 0.59, 0.5).multiplyScalar(mix(1, 0.72, night) + top * 0.2);
    this.ink.uGlowUp.value = mix(1, 1.5, night);
    this.ink.uEye.value.copy(camAt);

    // Lilin
    const flames = this.flames;
    if (flames) {
      let sum = 0;
      for (let i = 0; i < flames.count; i++) {
        const v = flames.getX(i) + ((i < this.lit ? 1 : 0) - flames.getX(i)) * (1 - Math.exp(-dt * 9));
        flames.setX(i, v);
        sum += v;
      }
      flames.needsUpdate = true;
      this.ink.uCandleOn.value = (sum / flames.count) * (0.92 + Math.sin(this.time * 11) * 0.08);
    }
    this.burst.value = this.burstAt < 0 ? 0 : this.time - this.burstAt;

    this.toolRoot.visible = !roof || age < 1.2;
    if (this.toolRoot.visible) this.runBox(dt);

    const q = QUALITY[this.tier];
    if (this.mirror && roof && this.roofFloor) {
      const m = this.mirrorCamera;
      m.position.set(camAt.x, 2 * (ROOF.y + 0.05) - camAt.y, camAt.z);
      m.rotation.set(-this.camera.rotation.x, this.camera.rotation.y, 0);
      m.updateMatrixWorld();
      this.ink.uMirrorView.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
      this.ink.uMirrorOn.value = 0;
      this.ink.uClip.value = ROOF.y + 0.06;
      this.roofFloor.visible = false;
      this.ink.uMirror.value = null; // tidak boleh dibaca selagi ditulis
      this.renderer.setRenderTarget(this.mirror);
      this.renderer.render(this.city, m);
      this.roofFloor.visible = true;
      this.ink.uMirror.value = this.mirror.texture;
      this.ink.uClip.value = -1e6;
      this.ink.uMirrorOn.value = 1;
    } else this.ink.uMirrorOn.value = 0;

    this.renderer.setRenderTarget(this.effects.sceneTarget);
    this.renderer.render(this.city, this.camera);
    if (q.post) {
      this.v.copy(this.sky.uMoonDir.value).multiplyScalar(400).add(camAt).project(this.camera);
      this.sunAt.set(clamp(this.v.x * 0.5 + 0.5, -0.3, 1.3), clamp(this.v.y * 0.5 + 0.5, -0.3, 1.5));
      this.effects.rayColor.value.copy(this.sky.uLow.value);
      this.effects.finish({ sunAt: this.sunAt, bloom: 0.55, rays: top > 0 ? 0 : mix(0.2, 0.34, night), pixel: top > 0 ? 1 + top * 5 * this.dpr : 1, ink: true });
    }
    const none: Spot[] = [];
    this.options.onFrame({
      u: this.u,
      light: 0,
      pins: this.step === "buka" ? PINS.slice(0, this.options.pins).map(([x, y, z]) => this.spot(this.v.set(x, y, z), 0, 0, clamp(1 - this.u * 5, 0, 1))) : none,
      cake: this.spot(this.v.copy(CAKE).add(this.tmpA.set(0, 0.9, 0)), 2.1, 2.4, this.step === "lilin" ? 1 : 0),
      photos: none,
      shards: none,
    });
  }

  private runBox(dt: number) {
    const k = 1 - Math.exp(-dt * 13);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const one = new THREE.Vector3(1, 1, 1);
    const touched = new Set<THREE.InstancedMesh>();
    for (const t of this.tools) {
      const wasAt = this.tmpA.copy(t.at);
      // Di luar kotak: melompati bibir kotak dulu, baru turun.
      const over = t.out && !this.held && Math.abs(t.at.x) < BOX.x + 0.3 && Math.abs(t.at.z) < BOX.z + 0.3;
      t.at.x += (t.to.x - t.at.x) * k;
      t.at.z += (t.to.z - t.at.z) * k;
      t.at.y += ((over ? 1.5 : t.to.y) - t.at.y) * k;
      const b = t.bump < 0 ? 9 : this.time - t.bump;
      const hop = b < 0.45 ? Math.sin((b / 0.45) * Math.PI) : 0;
      e.set(t.tilt + (t.at.z - wasAt.z) * 1.4, t.spin + Math.sin(b * 40) * hop * 0.14, -(t.at.x - wasAt.x) * 1.4);
      t.mesh.setMatrixAt(t.index, m.compose(this.tmpB.copy(t.at).setY(t.at.y + hop * 0.22), q.setFromEuler(e), one));
      touched.add(t.mesh);
    }
    touched.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null; // dihitung ulang saat disentuh berikutnya
    });
    const c = this.card;
    if (!c) return;
    if (this.foundAt >= 0) {
      const t = ease(clamp((this.time - this.foundAt) / 0.9, 0, 1));
      const front = this.camera.getWorldDirection(this.tmpB).multiplyScalar(this.camera.aspect < 1 ? 3.7 : 3.1).add(this.camera.position);
      front.y += this.camera.aspect < 1 ? 0.62 : 0.3; // di atas panel
      c.position.lerpVectors(CARD, front, t);
      c.position.y += Math.sin(t * Math.PI) * 0.6;
      this.tmpQ.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.16)).slerp(this.camera.quaternion, t);
      c.quaternion.copy(this.tmpQ);
      c.visible = this.step === "kotak";
    } else if (this.cleared) c.scale.setScalar(1 + Math.sin(this.time * 5) * 0.04);
  }
  private tmpQ = new THREE.Quaternion();

  private runTunnel(dt: number) {
    const done = this.doneAt < 0 ? 0 : clamp((this.time - this.doneAt - 1.1) / 1.6, 0, 1);
    const travel = this.step === "lorong" ? this.u : 1;
    const z = travel * this.plan.end + 1.5;
    const sway = Math.sin(travel * Math.PI * 2.4 + 0.7);
    this.hall.uBend.value.set(sway * 0.0016, Math.cos(travel * Math.PI * 1.7) * 0.0009).multiplyScalar(1 - done * 0.6);
    this.hall.uLight.value = ease(done);
    this.backdrop.copy(this.shared.uPaper.value).multiplyScalar(1.3 * ease(done)); // ujung lorong
    this.hall.uPulse.value = this.doneAt < 0 ? 0 : clamp((this.time - this.doneAt - 0.7) / 1.4, 0, 1);
    this.camera.position.set(Math.sin(this.time * 0.5) * 0.06, Math.sin(this.time * 0.7) * 0.05, z);
    this.camera.rotation.set(0, -sway * 0.04, sway * 0.03);
    this.camera.updateMatrixWorld();
    this.walls.forEach((w) => (w.position.z = z - 62));

    const photos = this.photos.map((m, i) => {
      const d = z - this.plan.photos[i]!.z;
      const near = this.step === "lorong" ? clamp(1 - (d - 7.5) / 4, 0, 1) * clamp((d - 1.6) / 1.2, 0, 1) : 0;
      const u = m.material.uniforms.uNear!;
      u.value += ((d < 12 ? 1 : 0) - u.value) * (1 - Math.exp(-dt * 4));
      m.visible = d > -4 && d < 70 && this.step === "lorong" && done < 1;
      return near > 0.01 ? this.boxOf(m, near) : { x: 0, y: 0, w: 0, h: 0, on: 0 };
    });

    const shards = this.shards.map((s, i) => {
      const p = this.plan.shards[i]!;
      const home = this.tmpA.set(p.x * this.half.x * 1.1, p.y * this.half.y * 1.2, shardZ(p.z, z));
      const g = s.mesh;
      const taken = s.takenAt >= 0 || this.step !== "lorong";
      const joined = this.doneAt >= 0;
      if (joined) {
        // Juring berkumpul menjadi jam di tengah lorong, lalu lenyap dalam cahaya.
        const t = ease(clamp((this.time - this.doneAt) / 0.9, 0, 1));
        g.visible = this.step === "lorong" && done < 0.9;
        g.position.set(mix(Math.sin(i * 1.26) * 1.5, 0, t), mix(Math.cos(i * 1.26) * 1.5, 0, t), z - 4.5);
        g.rotation.set(0, 0, (1 - t) * 3 + done * 2);
        g.scale.setScalar(1 + done * 1.4);
      } else if (taken) {
        const t = clamp((this.time - s.takenAt) / 0.5, 0, 1);
        g.visible = t < 1;
        g.scale.setScalar(0.85 * (1 - t) * (1 + t * 2));
        g.rotation.y += dt * 14;
      } else {
        g.visible = true;
        g.scale.setScalar(0.85);
        // Juring tidak berpusat di titik nol; geser supaya tombolnya pas.
        const a = ((i + 0.45) / SHARDS) * Math.PI * 2;
        g.rotation.set(0, Math.sin(this.time * 1.3 + i) * 0.7, Math.sin(this.time * 0.8 + i * 2) * 0.25);
        g.position.copy(home).add(this.tmpB.set(-Math.cos(a) * 0.32, -Math.sin(a) * 0.32 + Math.sin(this.time * 1.6 + i) * 0.08, 0));
      }
      const d = z - home.z;
      return !taken && !joined ? this.spot(this.v.copy(home), 1, 1, d < 15 ? 1 : 0, true) : { x: 0, y: 0, w: 0, h: 0, on: 0 };
    });

    this.renderer.setRenderTarget(this.effects.sceneTarget);
    this.renderer.render(this.tunnel, this.camera);
    if (QUALITY[this.tier].post) this.effects.finish({ sunAt: this.sunAt.set(0.5, 0.5), bloom: mix(0.8, 0.25, done), rays: 0, pixel: 1, ink: false });
    this.options.onFrame({ u: this.u, light: done, pins: [], cake: { x: 0, y: 0, w: 0, h: 0, on: 0 }, photos, shards });
  }

  /* ---------- Letak di layar ---------- */

  /** Sama dengan bend() di shader lorong. */
  private project(p: THREE.Vector3, bent: boolean) {
    p.applyMatrix4(this.camera.matrixWorldInverse);
    const depth = -p.z;
    if (bent) {
      p.x += this.hall.uBend.value.x * depth * depth;
      p.y += this.hall.uBend.value.y * depth * depth;
    }
    p.applyMatrix4(this.camera.projectionMatrix);
    p.set((p.x * 0.5 + 0.5) * this.canvas.clientWidth, (0.5 - p.y * 0.5) * this.canvas.clientHeight, depth);
    return p;
  }
  private spot(p: THREE.Vector3, w: number, h: number, on: number, bent = false): Spot {
    const s = this.project(p, bent);
    const k = this.canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * Math.max(s.z, 0.1));
    return { x: s.x, y: s.y, w: w * k, h: h * k, on: s.z > 0.2 ? on : 0 };
  }
  private boxOf(m: THREE.Mesh, on: number): Spot {
    m.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [a, b] of [[-0.4, -0.5], [0.4, -0.5], [0.4, 0.5], [-0.4, 0.5]] as const) {
      const s = this.project(this.v.set(a, b, 0).applyMatrix4(m.matrixWorld), true);
      if (s.z < 0.3) continue;
      x0 = Math.min(x0, s.x);
      x1 = Math.max(x1, s.x);
      y0 = Math.min(y0, s.y);
      y1 = Math.max(y1, s.y);
    }
    const W = this.canvas.clientWidth;
    const H = this.canvas.clientHeight;
    x0 = clamp(x0, 8, W - 8);
    x1 = clamp(x1, 8, W - 8);
    y0 = clamp(y0, 8, H - 8);
    y1 = clamp(y1, 8, H - 8);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, on: x1 - x0 > 30 && y1 - y0 > 30 ? on : 0 };
  }
}
