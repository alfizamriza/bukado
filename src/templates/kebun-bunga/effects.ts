import * as THREE from "three";
import type { Quality } from "./quality";
import { bakeFragment, GRADE, quadVertex } from "./shaders";

/*
 * Lintasan di luar adegan: pemanggang peta PBR, bloom, berkas cahaya
 * matahari, dan color grading. Sengaja tidak memakai EffectComposer supaya
 * jumlah lintasan dan ukuran unduhan tetap kecil.
 */

const brightFragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uStep;
  varying vec2 vUv;
  // Hanya cahaya di atas 1 (HDR). Foto, teks, dan kelopak putih dibatasi 1 di shadernya.
  vec3 over(vec2 p) { return min(max(texture2D(uTex, p).rgb - 1.0, 0.0), 4.0); }
  void main() {
    gl_FragColor = vec4((over(vUv + uStep) + over(vUv - uStep) + over(vUv + uStep * vec2(1, -1)) + over(vUv + uStep * vec2(-1, 1))) * 0.25, 1.0);
  }
`;

const downFragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uStep;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uTex, vUv) * 4.0;
    c += texture2D(uTex, vUv + uStep) + texture2D(uTex, vUv - uStep) + texture2D(uTex, vUv + uStep * vec2(1, -1)) + texture2D(uTex, vUv + uStep * vec2(-1, 1));
    gl_FragColor = vec4(c.rgb / 8.0, 1.0);
  }
`;

/** Langit yang terlihat (alpha 0) di sekitar matahari = sumber berkas. */
const maskFragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uSunAt;
  uniform float uAspect;
  varying vec2 vUv;
  void main() {
    vec4 t = texture2D(uTex, vUv);
    float d = length((vUv - uSunAt) * vec2(uAspect, 1.0));
    gl_FragColor = vec4(vec3((1.0 - clamp(t.a, 0.0, 1.0)) * (0.25 + 0.75 * smoothstep(0.9, 0.0, d))), 1.0);
  }
`;

/** Kabur radial ke arah matahari. Dua lintasan 12 contoh setara 144 contoh. */
const radialFragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uSunAt;
  uniform float uReach;
  varying vec2 vUv;
  void main() {
    vec2 to = (uSunAt - vUv) * uReach / 12.0;
    float sum = 0.0, w = 0.0, k = 1.0;
    vec2 p = vUv;
    for (int i = 0; i < 12; i++) {
      sum += texture2D(uTex, p).r * k;
      w += k;
      k *= 0.95;
      p += to;
    }
    gl_FragColor = vec4(vec3(sum / w), 1.0);
  }
`;

const finalFragment = /* glsl */ `
  uniform sampler2D uTex, uBloom, uRays;
  uniform vec2 uSunAt;
  uniform vec3 uRayColor;
  uniform float uBloomOn, uRayOn, uAspect, uTime;
  varying vec2 vUv;
  ${GRADE}
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float band(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  void main() {
    vec4 scene = texture2D(uTex, vUv);
    vec3 c = scene.rgb;
    c += texture2D(uBloom, vUv).rgb * uBloomOn;
    if (uRayOn > 0.001) {
      vec2 d = (vUv - uSunAt) * vec2(uAspect, 1.0);
      float a = atan(d.x, -d.y);
      // Celah awan: lebar berkas berbeda-beda dan bergeser pelan.
      float beam = band(a * 7.0 + uTime * 0.05) * 0.6 + band(a * 17.0 - uTime * 0.08) * 0.4;
      float shaft = texture2D(uRays, vUv).r * smoothstep(0.38, 0.8, beam) * smoothstep(0.04, 0.3, length(d)) * smoothstep(1.5, 0.35, length(d));
      c += uRayColor * shaft * uRayOn * (1.0 - 0.85 * clamp(scene.a - 1.0, 0.0, 1.0)) * (1.0 - 0.55 * min(c, 1.0));
    }
    c = grade(c);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) - 0.5) / 255.0; // cegah garis pada gradasi
  }
`;

type Uniforms = Record<string, THREE.IUniform>;
export type GradeUniforms = { uShade: THREE.IUniform; uGlow: THREE.IUniform; uLook: THREE.IUniform };
export type Relief = { rough: number; depth: number; core: number; gloss: number };

const scratch = new THREE.Vector2();

export class Effects {
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(new THREE.PlaneGeometry(1, 1));
  private stage = new THREE.Scene();
  private target: THREE.WebGLRenderTarget | null = null;
  private chain: THREE.WebGLRenderTarget[] = [];
  private shafts: THREE.WebGLRenderTarget[] = [];
  private bright = this.pass(brightFragment, { uStep: { value: new THREE.Vector2() } });
  private down = this.pass(downFragment, { uStep: { value: new THREE.Vector2() } });
  private up = this.pass(downFragment, { uStep: { value: new THREE.Vector2() } }, true);
  private sun = { value: new THREE.Vector2() };
  private aspect = { value: 1 };
  private mask = this.pass(maskFragment, { uSunAt: this.sun, uAspect: this.aspect });
  private radial = this.pass(radialFragment, { uSunAt: this.sun, uReach: { value: 1 } });
  private final: THREE.ShaderMaterial;
  private bake = this.pass(bakeFragment, { uMap: { value: null }, uKind: { value: new THREE.Vector4() } });
  /** Warna & kekuatan berkas, diatur adegan. */
  readonly rayColor = { value: new THREE.Color() };

  constructor(
    private renderer: THREE.WebGLRenderer,
    grade: GradeUniforms,
    time: THREE.IUniform,
  ) {
    this.final = this.pass(finalFragment, {
      ...grade,
      uTime: time,
      uBloom: { value: null },
      uRays: { value: null },
      uSunAt: this.sun,
      uAspect: this.aspect,
      uRayColor: this.rayColor,
      uBloomOn: { value: 0 },
      uRayOn: { value: 0 },
    });
    this.quad.frustumCulled = false;
    this.stage.add(this.quad);
  }

  private pass(fragmentShader: string, uniforms: Uniforms, add = false): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader,
      uniforms: { uTex: { value: null }, ...uniforms },
      depthTest: false,
      depthWrite: false,
      transparent: add,
      blending: add ? THREE.AdditiveBlending : THREE.NoBlending,
    });
  }

  private run(material: THREE.ShaderMaterial, source: THREE.Texture | null, out: THREE.WebGLRenderTarget | null) {
    material.uniforms.uTex!.value = source;
    this.quad.material = material;
    this.renderer.setRenderTarget(out);
    this.renderer.render(this.stage, this.camera);
  }

  /** Peta normal + kekasaran + inti menyala dari sebuah gambar. */
  relief(map: THREE.Texture, r: Relief, size: number, repeat = false): THREE.WebGLRenderTarget {
    const out = new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      wrapS: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
      wrapT: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
    });
    this.bake.uniforms.uMap!.value = map;
    (this.bake.uniforms.uKind!.value as THREE.Vector4).set(r.rough, r.depth, r.core, r.gloss);
    this.run(this.bake, null, out);
    this.renderer.setRenderTarget(null);
    return out;
  }

  /** Sasaran gambar adegan; null = langsung ke layar (tingkat rendah). */
  get sceneTarget() {
    return this.target;
  }

  resize(q: Quality) {
    this.free();
    if (!q.post) return;
    const { x: w, y: h } = this.renderer.getDrawingBufferSize(scratch);
    const make = (k: number, extra: THREE.RenderTargetOptions = {}) =>
      new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
    this.target = make(1, { depthBuffer: true, samples: 4, resolveDepthBuffer: false });
    for (let i = 1; i <= q.bloomLevels; i++) this.chain.push(make(1 / 2 ** (i + 1)));
    if (q.rays) this.shafts = [make(q.rays), make(q.rays)];
    this.aspect.value = w / h;
  }

  /**
   * `sunAt` dalam 0..1 layar. Bloom dan berkas dilewati bila kekuatannya nol,
   * misalnya saat kebun dilihat dari atas atau foto penutup sudah terbentuk.
   */
  finish(sunAt: THREE.Vector2, bloom: number, rays: number) {
    const scene = this.target;
    if (!scene) return;
    const auto = this.renderer.autoClear;
    this.renderer.autoClear = false;
    this.sun.value.copy(sunAt);
    const u = this.final.uniforms;
    if (bloom > 0.001) {
      this.chain.forEach((t, i) => {
        const from = i ? this.chain[i - 1]! : scene;
        const m = i ? this.down : this.bright;
        (m.uniforms.uStep!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
        this.run(m, from.texture, t);
      });
      for (let i = this.chain.length - 1; i > 0; i--) {
        const from = this.chain[i]!;
        (this.up.uniforms.uStep!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
        this.run(this.up, from.texture, this.chain[i - 1]!);
      }
    }
    if (rays > 0.001 && this.shafts.length) {
      const [a, b] = this.shafts as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
      this.run(this.mask, scene.texture, a);
      this.radial.uniforms.uReach!.value = 0.85;
      this.run(this.radial, a.texture, b);
      this.radial.uniforms.uReach!.value = 0.85 / 12;
      this.run(this.radial, b.texture, a);
      u.uRays!.value = a.texture;
    }
    u.uBloom!.value = this.chain[0]?.texture ?? null;
    u.uBloomOn!.value = bloom;
    u.uRayOn!.value = this.shafts.length ? rays : 0;
    this.run(this.final, scene.texture, null);
    this.renderer.autoClear = auto;
  }

  private free() {
    this.target?.dispose();
    [...this.chain, ...this.shafts].forEach((t) => t.dispose());
    this.target = null;
    this.chain = [];
    this.shafts = [];
  }

  dispose() {
    this.free();
    this.quad.geometry.dispose();
    [this.bright, this.down, this.up, this.mask, this.radial, this.final, this.bake].forEach((m) => m.dispose());
  }
}
