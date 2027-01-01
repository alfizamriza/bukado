import * as THREE from "three";
import { asset, loadImage, PLANT_ART } from "./assets";
import { Effects, type Relief } from "./effects";
import { buildPonds, buildTimeline, cameraPose, clamp01, MAX_PONDS, mulberry32, pathX, plantGarden, PLANTS, type Plant, type Pond, type Pose, type StopKind, type Timeline } from "./layout";
import { Governor, pickTier, QUALITY, type Tier } from "./quality";
import * as glsl from "./shaders";

/*
 * Adegan Three.js Kebun Bunga. React hanya mengirim isi (foto, buket, palet);
 * engine membaca posisi gulir sendiri dan melapor tiap frame lewat `onFrame`.
 */

type Rgb = [number, number, number];

/** Warna langit, warna cahaya, dan color grading tiap palet. */
export type Sky = {
  low: string;
  mid: string;
  high: string;
  sun: string;
  wash: string;
  key: Rgb;
  dome: Rgb;
  bounce: Rgb;
  /** Cahaya matahari yang menembus kelopak dan warna berkasnya. */
  beam: Rgb;
  /** Grading: warna bayangan, warna bagian terang, [kontras, saturasi]. */
  shade: Rgb;
  glow: Rgb;
  look: [number, number];
  /** Kekuatan berkas cahaya. */
  rays: number;
};

export const SKIES: Record<string, Sky> = {
  senja: {
    low: "#fff1e6", mid: "#f6bccb", high: "#cdb4ea", sun: "#ee6f57", wash: "#fdf6f3",
    key: [1.04, 0.97, 0.9], dome: [1.0, 0.94, 1.03], bounce: [0.84, 0.86, 0.76], beam: [1.0, 0.62, 0.36],
    shade: [0.04, -0.012, 0.045], glow: [0.022, 0.004, -0.022], look: [1.05, 1.04], rays: 1,
  },
  pagi: {
    low: "#fffbe9", mid: "#c9e4f8", high: "#93bdf0", sun: "#ffc24d", wash: "#f9fbff",
    key: [1.05, 1.0, 0.9], dome: [0.94, 1.0, 1.05], bounce: [0.82, 0.9, 0.78], beam: [1.0, 0.86, 0.5],
    shade: [-0.02, 0.012, 0.05], glow: [0.018, 0.014, -0.014], look: [1.05, 1.05], rays: 0.6,
  },
  lembayung: {
    low: "#ffe9e4", mid: "#dcb4e4", high: "#8f86d8", sun: "#ff8f8a", wash: "#f8f2fd",
    key: [1.0, 0.93, 1.0], dome: [0.95, 0.91, 1.07], bounce: [0.8, 0.8, 0.84], beam: [1.0, 0.58, 0.62],
    shade: [0.025, -0.02, 0.075], glow: [0.016, -0.008, 0.012], look: [1.07, 1.04], rays: 1,
  },
};

export type Spot = { kind: StopKind; x: number; y: number; w: number; h: number; near: number };
export type Frame = { u: number; spots: Spot[]; fly: number; form: number };

export type GardenOptions = {
  stops: StopKind[];
  sky: Sky;
  onFrame: (f: Frame) => void;
  /** GPU menolak / konteks hilang: tampilkan versi tanpa 3D. */
  onFail: () => void;
};

const THING_SIZE: Record<StopKind, [number, number]> = { surat: [1.75, 1.25], buket: [2.2, 2.2], foto: [1.4, 1.68], suara: [1.2, 1.69], playlist: [1.75, 1.36] };
/** Kekasaran, kedalaman relief, jari-jari inti menyala, dan bagian mengilap tiap gambar. */
const FLOWER: Relief = { rough: 0.62, depth: 1, core: 0, gloss: 0 };
const PLANT_RELIEF: Record<Plant, Relief & { thin: number }> = {
  daisy: { ...FLOWER, core: 0.19, thin: 1 },
  poppy: { ...FLOWER, rough: 0.5, thin: 1 },
  peony: { ...FLOWER, rough: 0.7, thin: 0.8 },
  kosmos: { ...FLOWER, core: 0.16, thin: 1 },
  kuning: { ...FLOWER, rough: 0.42, core: 0.13, thin: 1 },
  biru: { ...FLOWER, core: 0.12, thin: 1 },
  putih: { ...FLOWER, core: 0.5, thin: 0.9 },
  lavender: { ...FLOWER, rough: 0.8, depth: 0.7, thin: 0.5 },
  rumput: { ...FLOWER, rough: 0.55, depth: 0.5, thin: 0.9 },
};
const THING_RELIEF: Record<StopKind, Relief> = {
  surat: { rough: 0.85, depth: 0.7, core: 0, gloss: 1 }, // kertas kasar, segel lilin mengilap
  buket: { rough: 0.6, depth: 0.9, core: 0, gloss: 0 },
  foto: { rough: 0.45, depth: 0.12, core: 0, gloss: 0 }, // hampir rata supaya foto tetap jelas
  suara: { rough: 0.3, depth: 0.9, core: 0, gloss: 0.5 },
  playlist: { rough: 0.5, depth: 0.6, core: 0, gloss: 0.9 },
};
const SUN = new THREE.Vector3(0.095, 0.36, -0.93).normalize();
const PETAL_COLORS = ["#f2899f", "#e2545f", "#f7b3c0", "#c9a2ea", "#f8d765", "#8fb9f3", "#fbe3e6", "#ef7486"];
const HEART_COLORS = ["#e2545f", "#f2899f", "#d93a55", "#f7a3b5", "#c93a66"];

export class Garden {
  timeline: Timeline;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  private small: boolean;
  private raf = 0;
  private last = 0;
  private time = 0;
  private u = 0;
  private dpr: number;
  private tier: Tier;
  private governor: Governor;
  private effects: Effects;
  private ponds: Pond[] = [];
  private reliefs = new Map<string, THREE.WebGLRenderTarget>();
  private mirror: THREE.WebGLRenderTarget | null = null;
  private mirrorCamera = new THREE.PerspectiveCamera();
  private ground: THREE.Mesh | null = null;
  private water: THREE.Mesh | null = null;
  private blades: THREE.Mesh<THREE.InstancedBufferGeometry> | null = null;
  private motes: THREE.Mesh<THREE.InstancedBufferGeometry> | null = null;
  private fallen: THREE.Mesh<THREE.InstancedBufferGeometry> | null = null;
  private dead = false;
  private paused = false;
  private textures = new Map<string, THREE.Texture>();
  private shared = {
    uTime: { value: 0 },
    uGround: { value: 0 },
    uFog: { value: new THREE.Color() },
    uEye: { value: new THREE.Vector3() },
    uSunDir: { value: SUN },
    uKey: { value: new THREE.Vector3(0.35, 0.72, 0.6).normalize() },
    uKeyColor: { value: new THREE.Color() },
    uSkyLight: { value: new THREE.Color() },
    uBounce: { value: new THREE.Color() },
    uSunLight: { value: new THREE.Color() },
    uPbr: { value: 0 },
    uHdr: { value: 0 },
    uMirrored: { value: 0 },
    uPonds: { value: Array.from({ length: MAX_PONDS }, () => new THREE.Vector4()) },
    uShade: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uLook: { value: new THREE.Vector3(1, 1, 1) },
  };
  private reflection = { uMirror: { value: null as THREE.Texture | null }, uMirrorView: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } };
  private invite = { value: 0 };
  private sky = { uLow: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uSun: { value: new THREE.Color() } };
  private end = {
    uTime: this.shared.uTime,
    uFly: { value: 0 },
    uForm: { value: 0 },
    uSuck: { value: 0 },
    uSuckAt: { value: new THREE.Vector2() },
    uPointerOn: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uHalf: { value: new THREE.Vector2(1, 1) },
    uWash: { value: new THREE.Color() },
    uOpacity: { value: 0 },
  };
  private photo = { uMap: { value: null as THREE.Texture | null }, uCrop: { value: new THREE.Vector2(1, 1) }, uCenter: { value: new THREE.Vector2(0, 0.2) }, uScale: { value: new THREE.Vector2(0.5, 0.5) }, uOpacity: { value: 0 } };
  private things = new Map<StopKind, THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>();
  private beds = new THREE.Group();
  private finale = new THREE.Group();
  private petals: THREE.InstancedBufferGeometry | null = null;
  private portrait: HTMLImageElement | null = null;
  private pointerWanted = 0;
  private suckAt = -1;

  constructor(
    private canvas: HTMLCanvasElement,
    private options: GardenOptions,
  ) {
    this.timeline = buildTimeline(options.stops);
    this.small = Math.min(window.innerWidth, window.innerHeight) < 700 || window.matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.dpr = Math.min(window.devicePixelRatio || 1, this.small ? 1.75 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.camera.rotation.order = this.mirrorCamera.rotation.order = "YXZ";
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
    this.effects = new Effects(this.renderer, this.shared, this.shared.uTime);
    this.scene.add(this.camera, this.beds, this.finale);
    this.setSky(options.sky);
    canvas.addEventListener("webglcontextlost", this.lost);
    document.addEventListener("visibilitychange", this.visibility);
    window.addEventListener("resize", this.resize);
    this.applyTier();
  }

  /** Muat gambar dan bangun kebun. */
  async build(): Promise<void> {
    const names = [...new Set([...Object.values(PLANT_ART), "rumput", "awan", "kelopak", "kupu-merah-muda", "kupu-ungu", "kupu-kuning", "surat", "mikrofon", "piringan"])];
    await Promise.all(
      names.map(async (name) => {
        const img = await loadImage(asset(name));
        if (!this.dead) this.textures.set(name, this.texture(img, name === "rumput" || name === "awan", name !== "awan"));
      }),
    );
    if (this.dead) return;
    this.setPonds();
    this.buildSky();
    this.buildGround();
    this.buildBlades();
    this.replant();
    this.buildFinale();
    this.setThing("surat", this.textures.get("surat")!);
    this.setThing("suara", this.textures.get("mikrofon")!);
    this.setThing("playlist", this.textures.get("piringan")!);
    this.u = this.scrollU();
    // Siapkan shader sebelum tampil supaya gulir pertama tidak tersendat.
    this.renderer.setRenderTarget(this.effects.sceneTarget);
    const ready = this.renderer.compileAsync(this.scene, this.camera).catch(() => undefined);
    this.renderer.setRenderTarget(null);
    await ready;
    if (!this.dead) this.start();
  }

  setStops(stops: StopKind[]) {
    if (stops.join() === this.timeline.stops.map((s) => s.kind).join()) return;
    this.timeline = buildTimeline(stops);
    this.setPonds();
    if (this.beds.children.length) this.replant();
    this.placeThings();
  }

  setSky(s: Sky) {
    this.sky.uLow.value.set(s.low);
    this.sky.uMid.value.set(s.mid);
    this.sky.uHigh.value.set(s.high);
    this.sky.uSun.value.set(s.sun);
    this.shared.uFog.value.set(s.low);
    this.end.uWash.value.set(s.wash);
    this.shared.uKeyColor.value.setRGB(...s.key);
    this.shared.uSkyLight.value.setRGB(...s.dome);
    this.shared.uBounce.value.setRGB(...s.bounce);
    this.shared.uSunLight.value.setRGB(...s.beam);
    this.shared.uShade.value.setRGB(...s.shade);
    this.shared.uGlow.value.setRGB(...s.glow);
    this.shared.uLook.value.set(s.look[0], s.look[1], 1);
    this.effects.rayColor.value.setRGB(...s.beam).multiplyScalar(s.rays);
  }

  setBouquet(canvas: HTMLCanvasElement) {
    this.setThing("buket", this.texture(canvas), true);
  }

  setPolaroid(canvas: HTMLCanvasElement) {
    this.setThing("foto", this.texture(canvas), true);
  }

  /** Foto penutup. null = kelopak membentuk hati. */
  setPortrait(img: HTMLImageElement | null) {
    this.portrait = img;
    this.photo.uMap.value?.dispose();
    this.photo.uMap.value = img ? this.texture(img) : null;
    this.aimPetals();
  }

  /** Jeda total (mis. saat tertutup penuh). */
  setPaused(p: boolean) {
    this.paused = p;
    this.visibility();
  }

  pointer(x: number, y: number, on: boolean) {
    this.pointerWanted = on ? 1 : 0;
    if (on) this.end.uPointer.value.set(x, y);
  }

  /** Ketukan pada foto penutup: kelopak tersedot lalu menyusun diri lagi. */
  suck(x: number, y: number) {
    if (this.end.uForm.value < 0.85 || this.suckAt >= 0) return;
    this.end.uSuckAt.value.set(x, y);
    this.suckAt = this.time;
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    document.removeEventListener("visibilitychange", this.visibility);
    window.removeEventListener("resize", this.resize);
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      (o.geometry as THREE.BufferGeometry).dispose();
      (o.material as THREE.Material).dispose();
    });
    this.textures.forEach((t) => t.dispose());
    this.photo.uMap.value?.dispose();
    this.reliefs.forEach((t) => t.dispose());
    this.mirror?.dispose();
    this.effects.dispose();
    this.renderer.dispose();
  }

  /* ---------- Penyusun adegan ---------- */

  private texture(source: HTMLImageElement | HTMLCanvasElement, repeat = false, color = true): THREE.Texture {
    const t = new THREE.Texture(source);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    // Peta awan & foto utuh tidak punya bagian tembus pandang.
    t.premultiplyAlpha = color && !repeat;
    t.anisotropy = Math.min(repeat ? 8 : 4, this.renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  }

  private buildSky() {
    const mat = new THREE.ShaderMaterial({
      vertexShader: glsl.skyVertex,
      fragmentShader: glsl.skyFragment,
      uniforms: { ...this.shared, ...this.sky, uCloud: { value: this.textures.get("awan")! } },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -2;
    this.scene.add(mesh);
  }

  private buildGround() {
    const mat = new THREE.ShaderMaterial({
      vertexShader: glsl.groundVertex,
      fragmentShader: glsl.groundFragment,
      uniforms: { ...this.shared, uMap: { value: this.textures.get("rumput")! }, uRelief: { value: this.relief("tanah", this.textures.get("rumput")!, { rough: 0.9, depth: 1.6, core: 0, gloss: 0 }, true) } },
      // Tanah tidak memotong bagian bawah bunga yang selalu menghadap kamera.
      depthWrite: false,
      depthTest: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mat);
    mesh.renderOrder = -1;
    this.ground = mesh;

    // Semua genangan sebidang: satu bidang air, bentuknya ditentukan shader.
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        vertexShader: glsl.waterVertex,
        fragmentShader: glsl.waterFragment,
        uniforms: { ...this.shared, ...this.sky, ...this.reflection },
        transparent: true,
        depthWrite: false, // digambar setelah bunga; bunga di depannya tetap menutupi
      }),
    );
    water.frustumCulled = false;
    water.renderOrder = -0.5;
    this.water = water;
    this.fitWater();
    this.scene.add(mesh, water);
  }

  /** Rumput, kunang-kunang: tanpa data per instans, dihitung di shader vertex. */
  private buildBlades() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    this.blades = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({ vertexShader: glsl.bladeVertex, fragmentShader: glsl.bladeFragment, uniforms: this.shared, side: THREE.DoubleSide }),
    );
    this.blades.renderOrder = 1;
    this.motes = new THREE.Mesh(
      this.quads(1),
      new THREE.ShaderMaterial({ vertexShader: glsl.moteVertex, fragmentShader: glsl.moteFragment, uniforms: this.shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.motes.renderOrder = 4;
    for (const m of [this.blades, this.motes]) {
      m.frustumCulled = false;
      this.scene.add(m);
    }
    this.countBlades();
  }

  private countBlades() {
    const q = QUALITY[this.tier];
    if (this.blades) this.blades.geometry.instanceCount = q.blades;
    if (this.motes) this.motes.geometry.instanceCount = q.motes;
  }

  private setPonds() {
    this.ponds = buildPonds(this.timeline);
    this.shared.uPonds.value.forEach((v, i) => {
      const p = this.ponds[i];
      if (p) v.set(p.x, p.z, p.rx, p.rz);
      else v.set(0, 0, 0, 0);
    });
    this.fitWater();
  }

  private fitWater() {
    if (!this.water) return;
    const z = this.ponds.map((p) => p.z);
    const near = Math.max(...z) + 4;
    const far = Math.min(...z) - 4;
    this.water.scale.set(16, 1, near - far);
    this.water.position.set(0, 0, (near + far) / 2);
  }

  private relief(key: string, map: THREE.Texture, r: Relief, repeat = false): THREE.Texture {
    this.reliefs.get(key)?.dispose();
    const t = this.effects.relief(map, r, this.small ? 256 : 512, repeat);
    this.reliefs.set(key, t);
    return t.texture;
  }

  private replant() {
    for (const o of [...this.beds.children]) {
      this.beds.remove(o);
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    }
    const garden = plantGarden(this.timeline, this.small ? 0.85 : 1);
    for (const kind of PLANTS) {
      const seeds = garden[kind];
      const g = this.quads(seeds.length);
      const pos = new Float32Array(seeds.length * 3);
      const a = new Float32Array(seeds.length * 4);
      const b = new Float32Array(seeds.length * 2);
      seeds.forEach((s, i) => {
        pos.set([s.x, s.y, s.z], i * 3);
        a.set([s.scale, s.rot, s.phase, s.shade], i * 4);
        b.set([s.low, s.grow], i * 2);
      });
      g.setAttribute("iPos", new THREE.InstancedBufferAttribute(pos, 3));
      g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4));
      g.setAttribute("iB", new THREE.InstancedBufferAttribute(b, 2));
      const map = this.textures.get(PLANT_ART[kind])!;
      const { thin, ...relief } = PLANT_RELIEF[kind];
      this.addBed(g, glsl.plantVertex, map, { uRelief: { value: this.reliefs.get(kind)?.texture ?? this.relief(kind, map, relief) }, uThin: { value: thin } });
    }
    this.scatterPetals();
    // Kupu-kupu: bergerombol di dekat tiap benda, beberapa di sepanjang jalan.
    const rnd = mulberry32(77);
    const homes = [
      ...this.timeline.stops.flatMap((s) => Array.from({ length: 5 }, () => [s.pos.x + (rnd() - 0.5) * 2.6, 1.75 + rnd() * 0.75, s.pos.z + (rnd() - 0.6) * 1.6])),
      ...Array.from({ length: 16 }, () => [(rnd() - 0.5) * 9, 1.4 + rnd() * 1.5, 16 - rnd() * 44]),
    ];
    ["kupu-merah-muda", "kupu-ungu", "kupu-kuning"].forEach((name, k) => {
      const mine = homes.filter((_, i) => i % 3 === k);
      const g = this.quads(mine.length);
      g.setAttribute("iHome", new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap((h) => [...h, rnd()])), 4));
      g.setAttribute("iSize", new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap(() => [0.22 + rnd() * 0.2, 0.25 + rnd() * 0.5])), 2));
      this.addBed(g, glsl.flyVertex, this.textures.get(name)!);
    });
  }

  /** Kelopak gugur di sepanjang jalan, sebagian mengapung di air. */
  private scatterPetals() {
    const rnd = mulberry32(311);
    const home: number[] = [];
    const tint: number[] = [];
    const c = new THREE.Color();
    const drop = (x: number, z: number) => {
      home.push(x, z, rnd() * 6.28, 0.07 + rnd() * 0.09);
      c.set(PETAL_COLORS[Math.floor(rnd() * PETAL_COLORS.length)]!);
      tint.push(c.r, c.g, c.b);
    };
    const end = Math.min(...this.ponds.map((p) => p.z)) - 3;
    for (let i = 0; i < 420; i++) {
      const z = 18 - rnd() * (18 - end);
      drop(pathX(z) + (rnd() - 0.5) * 4.4, z);
    }
    for (const p of this.ponds) {
      for (let i = 0; i < 7 * p.rx; i++) {
        const a = rnd() * 6.28;
        const d = 0.35 + 0.55 * Math.sqrt(rnd());
        drop(p.x + Math.cos(a) * p.rx * d, p.z + Math.sin(a) * p.rz * d);
      }
    }
    const g = this.quads(home.length / 4);
    g.setAttribute("iHome", new THREE.InstancedBufferAttribute(new Float32Array(home), 4));
    g.setAttribute("iTint", new THREE.InstancedBufferAttribute(new Float32Array(tint), 3));
    const mat = new THREE.ShaderMaterial({
      vertexShader: glsl.fallenVertex,
      fragmentShader: glsl.fallenFragment,
      uniforms: { ...this.shared, uMap: { value: this.textures.get("kelopak")! } },
      transparent: true,
      premultipliedAlpha: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.fallen = new THREE.Mesh(g, mat);
    this.fallen.frustumCulled = false;
    this.fallen.renderOrder = 0;
    this.beds.add(this.fallen);
  }

  private addBed(g: THREE.InstancedBufferGeometry, vertexShader: string, map: THREE.Texture, extra: Record<string, THREE.IUniform> = { uRelief: { value: null }, uHasRelief: { value: 0 }, uInvite: { value: 0 } }) {
    // Kupu-kupu tidak diberi bayangan & kabut, jadi memakai fragmen benda biasa.
    const plant = vertexShader === glsl.plantVertex;
    const mat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader: plant ? glsl.plantFragment : glsl.thingFragment,
      uniforms: { ...this.shared, uMap: { value: map }, ...extra },
      alphaToCoverage: true,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    this.beds.add(mesh);
  }

  private quads(count: number): THREE.InstancedBufferGeometry {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("uv", base.getAttribute("uv"));
    g.instanceCount = count;
    return g;
  }

  private setThing(kind: StopKind, map: THREE.Texture, own = false) {
    const old = this.things.get(kind);
    if (old) {
      if (own) (old.material.uniforms.uMap!.value as THREE.Texture).dispose();
      old.material.uniforms.uMap!.value = map;
      old.material.uniforms.uRelief!.value = this.relief(kind, map, THING_RELIEF[kind]);
      return;
    }
    const mat = new THREE.ShaderMaterial({ vertexShader: glsl.thingVertex, fragmentShader: glsl.thingFragment, uniforms: { ...this.shared, uMap: { value: map }, uRelief: { value: this.relief(kind, map, THING_RELIEF[kind]) }, uHasRelief: { value: kind === "buket" ? 0.25 : 1 }, uInvite: this.invite }, alphaToCoverage: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...THING_SIZE[kind]), mat);
    mesh.renderOrder = 1;
    this.things.set(kind, mesh);
    this.scene.add(mesh);
    this.placeThings();
  }

  private placeThings() {
    for (const [kind, mesh] of this.things) {
      const stop = this.timeline.stops.find((s) => s.kind === kind);
      mesh.visible = !!stop;
      if (stop) mesh.position.set(stop.pos.x, stop.pos.y, stop.pos.z);
    }
  }

  private buildFinale() {
    const quad = () => new THREE.PlaneGeometry(1, 1);
    const flat = { depthTest: false, depthWrite: false, transparent: true } as const;
    const wash = new THREE.Mesh(
      quad(),
      new THREE.ShaderMaterial({
        ...flat,
        vertexShader: glsl.screenVertex,
        fragmentShader: glsl.washFragment,
        uniforms: { uHalf: this.end.uHalf, uCenter: { value: new THREE.Vector2() }, uScale: { value: new THREE.Vector2(1.1, 1.1) }, uColor: this.end.uWash, uOpacity: this.end.uOpacity },
      }),
    );
    const photo = new THREE.Mesh(
      quad(),
      new THREE.ShaderMaterial({
        ...flat,
        vertexShader: glsl.screenVertex,
        fragmentShader: glsl.photoFragment,
        uniforms: { ...this.photo, uHalf: this.end.uHalf, uPointer: this.end.uPointer, uPointerOn: this.end.uPointerOn },
      }),
    );
    photo.name = "foto";

    const count = this.small ? 7000 : 13000;
    const rnd = mulberry32(5);
    const g = this.quads(count);
    const start = new Float32Array(count * 3);
    const sky = new Float32Array(count * 2);
    const random = new Float32Array(count * 4);
    const color = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      start.set([(rnd() * 2 - 1) * 0.9, rnd(), rnd()], i * 3);
      sky.set([(rnd() * 2 - 1) * 1.15, (rnd() * 2 - 1) * 1.25], i * 2);
      random.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      c.set(PETAL_COLORS[Math.floor(rnd() * PETAL_COLORS.length)]!);
      color.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("iStart", new THREE.InstancedBufferAttribute(start, 3));
    g.setAttribute("iSky", new THREE.InstancedBufferAttribute(sky, 2));
    g.setAttribute("iRnd", new THREE.InstancedBufferAttribute(random, 4));
    g.setAttribute("iPetal", new THREE.InstancedBufferAttribute(color, 3));
    g.setAttribute("iTarget", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("iPhoto", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    this.petals = g;
    const petals = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({ ...flat, vertexShader: glsl.petalVertex, fragmentShader: glsl.petalFragment, uniforms: { ...this.end, uMap: { value: this.textures.get("kelopak")! } } }),
    );
    [wash, photo, petals].forEach((m, i) => {
      m.frustumCulled = false;
      m.renderOrder = 10 + i;
      this.finale.add(m);
    });
    this.finale.visible = false;
    this.aimPetals();
  }

  /** Hitung tujuan & warna tiap kelopak dari foto (atau bentuk hati). */
  private aimPetals() {
    const g = this.petals;
    if (!g) return;
    const half = this.end.uHalf.value;
    const aspect = half.x / half.y;
    // Lonjong foto: pas di lebar HP, tidak menutupi kalimat penutup di bawah.
    const h = Math.min(0.64, (0.9 * aspect) / 0.82);
    const w = (h * 0.82) / aspect;
    const center = this.photo.uCenter.value;
    this.photo.uScale.value.set(w, h);

    const target = g.getAttribute("iTarget") as THREE.InstancedBufferAttribute;
    const color = g.getAttribute("iPhoto") as THREE.InstancedBufferAttribute;
    const count = target.count;
    const rnd = mulberry32(9);
    const unit = Math.min(half.x, half.y) / half.y;
    const img = this.portrait;
    let pixels: Uint8ClampedArray | null = null;
    const PW = 164;
    const PH = 200;
    if (img) {
      const cv = document.createElement("canvas");
      cv.width = PW;
      cv.height = PH;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      const box = PW / PH;
      const ia = img.naturalWidth / img.naturalHeight;
      const cw = ia > box ? box / ia : 1;
      const ch = ia > box ? 1 : ia / box;
      this.photo.uCrop.value.set(cw, ch);
      try {
        ctx!.drawImage(img, ((1 - cw) / 2) * img.naturalWidth, ((1 - ch) / 2) * img.naturalHeight, cw * img.naturalWidth, ch * img.naturalHeight, 0, 0, PW, PH);
        pixels = ctx!.getImageData(0, 0, PW, PH).data;
      } catch {
        pixels = null;
      }
    }
    const forming = Math.floor(count * 0.9);
    const size = (Math.sqrt((Math.PI * w * aspect * h) / forming) * 2.15) / unit;
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      if (i >= forming) {
        target.setXYZ(i, 0, 0, 0);
        continue;
      }
      // Sebaran bunga matahari: rata, tanpa pola kotak.
      const k = Math.sqrt((i + 0.5) / forming);
      const a = i * 2.399963;
      const fringe = k > 0.9 ? 1 + (rnd() - 0.25) * 0.22 : 1;
      let x = Math.cos(a) * k * fringe;
      let y = Math.sin(a) * k * fringe;
      if (pixels) {
        const px = Math.min(PW - 1, Math.max(0, Math.round((x * 0.5 + 0.5) * PW)));
        const py = Math.min(PH - 1, Math.max(0, Math.round((0.5 - y * 0.5) * PH)));
        const o = (py * PW + px) * 4;
        c.setRGB(pixels[o]! / 255, pixels[o + 1]! / 255, pixels[o + 2]! / 255, THREE.SRGBColorSpace);
      } else {
        // Lingkaran → hati.
        const t = Math.atan2(x, y);
        const r = Math.hypot(x, y);
        const s = Math.sin(t);
        x = s * s * s * r * 1.15;
        y = ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * r * 0.95;
        c.set(HEART_COLORS[Math.floor(rnd() * HEART_COLORS.length)]!);
      }
      color.setXYZ(i, c.r, c.g, c.b);
      target.setXYZ(i, center.x + x * w, center.y + y * h, size * (0.8 + rnd() * 0.5) * (k > 0.9 ? 0.85 : 1));
    }
    target.needsUpdate = true;
    color.needsUpdate = true;
  }

  /* ---------- Putaran gambar ---------- */

  private lost = (e: Event) => {
    e.preventDefault();
    if (!this.dead) this.options.onFail();
  };

  private visibility = () => {
    if (document.hidden || this.paused) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else if (this.textures.size) this.start();
  };

  private start() {
    if (this.raf || this.dead || document.hidden || this.paused) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 50;
    this.camera.updateProjectionMatrix();
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * 8;
    this.end.uHalf.value.set(half * this.camera.aspect, half);
    const q = QUALITY[this.tier];
    this.effects.resize(q);
    this.mirror?.dispose();
    this.mirror = null;
    if (q.mirror) {
      const size = this.renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(q.mirror).round();
      this.mirror = new THREE.WebGLRenderTarget(Math.max(2, size.x), Math.max(2, size.y), { type: THREE.HalfFloatType });
    }
    this.reflection.uMirror.value = this.mirror?.texture ?? null;
    this.aimPetals();
  };

  private scrollU() {
    return Math.min(this.timeline.endAt, Math.max(0, window.scrollY / Math.max(1, this.canvas.clientHeight)));
  }

  private tick = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.tick);
    const raw = now - this.last;
    this.last = now;
    const dt = Math.min(0.05, raw / 1000);
    this.time += dt;
    const level = this.governor.sample(raw);
    if (level) {
      this.tier = level.tier;
      this.dpr = level.dpr;
      this.applyTier();
    }

    const goal = this.scrollU();
    this.u += (goal - this.u) * (1 - Math.exp(-dt * 7));
    if (Math.abs(goal - this.u) < 0.0004) this.u = goal;

    const th = Math.tan((this.camera.fov * Math.PI) / 360);
    const pose = cameraPose(this.timeline, this.u, th * this.camera.aspect, th);
    const breathe = Math.sin(this.time * 0.6) * 0.02 * pose.ground;
    this.camera.position.set(pose.pos.x, pose.pos.y + breathe, pose.pos.z);
    this.camera.rotation.set(pose.pitch, pose.yaw, 0);
    this.camera.updateMatrixWorld();
    this.shared.uTime.value = this.time;
    this.shared.uGround.value = pose.ground;
    this.shared.uEye.value.copy(this.camera.position);
    this.shared.uLook.value.z = 1 - pose.form; // foto penutup tampil dengan warna aslinya
    this.invite.value = pose.ground * (1 - pose.fly);

    for (const [kind, mesh] of this.things) {
      if (!mesh.visible) continue;
      const s = this.timeline.stops.find((x) => x.kind === kind)!;
      mesh.scale.setScalar(Math.max(0.001, pose.ground * this.fit()));
      mesh.position.y = s.pos.y + Math.sin(this.time * 1.1 + s.u) * 0.03;
      mesh.rotation.y = Math.atan2(pose.pos.x - s.pos.x, pose.pos.z - s.pos.z) * 0.85;
      mesh.rotation.z = Math.sin(this.time * 0.8 + s.u * 2) * 0.02 + (kind === "surat" ? 0.05 : kind === "foto" ? -0.05 : 0);
    }

    const e = this.end;
    e.uFly.value = pose.fly;
    e.uForm.value = pose.form;
    e.uOpacity.value = clamp01(pose.form * 1.8);
    e.uPointerOn.value += ((pose.form > 0.9 ? this.pointerWanted : 0) - e.uPointerOn.value) * (1 - Math.exp(-dt * 6));
    if (this.suckAt >= 0) {
      const k = (this.time - this.suckAt) / 2.4;
      e.uSuck.value = k >= 1 ? 0 : k < 0.38 ? Math.pow(k / 0.38, 2) : Math.pow(1 - (k - 0.38) / 0.62, 2);
      if (k >= 1) this.suckAt = -1;
    }
    this.photo.uOpacity.value = this.photo.uMap.value ? clamp01((pose.form - 0.72) / 0.28) * 0.9 * (1 - clamp01(e.uSuck.value * 6)) : 0;
    this.finale.visible = pose.fly > 0;
    const photo = this.finale.getObjectByName("foto");
    if (photo) photo.visible = this.photo.uOpacity.value > 0;
    // Layar sudah tertutup penuh: bunga di belakang tidak perlu digambar.
    const covered = e.uOpacity.value >= 1;
    this.beds.visible = !covered;
    if (this.blades) this.blades.visible = !covered && pose.ground > 0;
    if (this.motes) this.motes.visible = !covered && pose.ground > 0;
    if (this.water) this.water.visible = !covered && pose.ground > 0.5;
    this.draw(pose, covered);
    this.options.onFrame({ u: this.u, spots: this.spots(), fly: pose.fly, form: pose.form });
  };

  /** Di layar tegak benda dikecilkan supaya bunga di sekitarnya tetap terlihat. */
  private fit() {
    return Math.min(1, Math.max(0.68, this.camera.aspect / 0.72));
  }

  private v = new THREE.Vector3();

  /** Letak benda di layar (px) untuk tombol HTML di atasnya. */
  private spots(): Spot[] {
    const W = this.canvas.clientWidth;
    const H = this.canvas.clientHeight;
    const th = Math.tan((this.camera.fov * Math.PI) / 360);
    const fit = this.fit();
    return this.timeline.stops.map((s) => {
      this.v.set(s.pos.x, s.pos.y, s.pos.z).applyMatrix4(this.camera.matrixWorldInverse);
      const depth = -this.v.z;
      const near = depth < 0.8 ? 0 : clamp01((0.62 - Math.abs(this.u - s.u)) / 0.25);
      if (near <= 0) return { kind: s.kind, x: 0, y: 0, w: 0, h: 0, near: 0 };
      const px = H / (2 * th * depth);
      const [w, h] = THING_SIZE[s.kind];
      return { kind: s.kind, x: W / 2 + this.v.x * px, y: H / 2 - this.v.y * px, w: w * px * fit, h: h * px * fit, near };
    });
  }

  private draw(pose: Pose, covered: boolean) {
    this.reflect(pose, covered);
    this.renderer.setRenderTarget(this.effects.sceneTarget);
    this.renderer.render(this.scene, this.camera);
    if (!this.effects.sceneTarget) return;
    const sun = this.v.copy(SUN).multiplyScalar(100).add(this.camera.position).project(this.camera);
    this.sunAt.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5);
    this.effects.finish(this.sunAt, covered ? 0 : 0.3, covered ? 0 : pose.ground * (1 - pose.fly * 0.5) * 0.62);
  }

  private sunAt = new THREE.Vector2();

  /** Pantulan bidang: adegan digambar sekali lagi dari bawah permukaan air, hanya bila airnya terlihat. */
  private reflect(pose: Pose, covered: boolean) {
    const at = pose.pos.z;
    const seen = !!this.mirror && !covered && pose.ground > 0.5 && this.ponds.some((p) => p.z - p.rz < at - 0.8 && p.z + p.rz > at - 13);
    this.reflection.uMirrorOn.value = seen ? 1 : 0;
    if (!seen || !this.mirror) return;
    const m = this.mirrorCamera;
    m.projectionMatrix.copy(this.camera.projectionMatrix);
    m.projectionMatrixInverse.copy(this.camera.projectionMatrixInverse);
    m.position.copy(this.camera.position).setY(-this.camera.position.y);
    m.rotation.set(-this.camera.rotation.x, this.camera.rotation.y, 0);
    m.updateMatrixWorld();
    this.reflection.uMirrorView.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
    const hidden = [this.ground, this.water, this.blades, this.fallen, this.finale].filter((o) => !!o).map((o) => [o, o.visible] as const);
    hidden.forEach(([o]) => (o.visible = false));
    const pbr = this.shared.uPbr.value;
    this.shared.uPbr.value = 0;
    this.shared.uMirrored.value = 1;
    this.renderer.setRenderTarget(this.mirror);
    this.renderer.render(this.scene, m);
    this.shared.uMirrored.value = 0;
    this.shared.uPbr.value = pbr;
    hidden.forEach(([o, v]) => (o.visible = v));
  }

  /** Terapkan tingkat kualitas & resolusi yang sedang berlaku. */
  private applyTier() {
    const q = QUALITY[this.tier];
    this.canvas.dataset.kualitas = q.name;
    this.shared.uPbr.value = q.pbr ? 1 : 0;
    this.shared.uHdr.value = q.post ? 1 : 0;
    this.countBlades();
    this.renderer.setPixelRatio(this.dpr);
    this.resize();
  }
}
