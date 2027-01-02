import * as THREE from "three";
import type { Quality } from "../kebun-bunga/quality";
import { GRADE, quadVertex } from "./shaders";

/*
 * Lintasan akhir: bloom, berkas cahaya dari celah langit, garis tinta dari
 * kedalaman, butiran peta kota, dan color grading.
 */

const brightFragment = /* glsl */ `
  uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vUv;
  vec3 over(vec2 p) { return min(max(texture2D(uTex, p).rgb - 1.0, 0.0), 3.0); }
  void main() { gl_FragColor = vec4((over(vUv + uStep) + over(vUv - uStep) + over(vUv + uStep * vec2(1, -1)) + over(vUv + uStep * vec2(-1, 1))) * 0.25, 1.0); }
`;
const blurFragment = /* glsl */ `
  uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uTex, vUv) * 4.0;
    c += texture2D(uTex, vUv + uStep) + texture2D(uTex, vUv - uStep) + texture2D(uTex, vUv + uStep * vec2(1, -1)) + texture2D(uTex, vUv + uStep * vec2(-1, 1));
    gl_FragColor = vec4(c.rgb / 8.0, 1.0);
  }
`;
const maskFragment = /* glsl */ `
  uniform sampler2D uTex; varying vec2 vUv;
  void main() { gl_FragColor = vec4(vec3(1.0 - clamp(texture2D(uTex, vUv).a, 0.0, 1.0)), 1.0); }
`;
const radialFragment = /* glsl */ `
  uniform sampler2D uTex; uniform vec2 uSunAt; uniform float uReach; varying vec2 vUv;
  void main() {
    vec2 to = (uSunAt - vUv) * uReach / 12.0, p = vUv;
    float sum = 0.0, w = 0.0, k = 1.0;
    for (int i = 0; i < 12; i++) { sum += texture2D(uTex, p).r * k; w += k; k *= 0.94; p += to; }
    gl_FragColor = vec4(vec3(sum / w), 1.0);
  }
`;
const finalFragment = /* glsl */ `
  uniform sampler2D uTex, uDepth, uBloom, uRays;
  uniform vec2 uSize;
  uniform vec3 uRayColor;
  uniform float uBloomOn, uRayOn, uPixel, uWeight, uTime, uInkOn;
  varying vec2 vUv;
  ${GRADE}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // 1/z linear di layar, jadi bidang datar tidak menghasilkan garis.
  float inv(vec2 p) { return 1.0 - texture2D(uDepth, p).r; }
  void main() {
    vec2 uv = vUv;
    if (uPixel > 1.0) { vec2 g = uSize / uPixel; uv = (floor(vUv * g) + 0.5) / g; }
    vec4 scene = texture2D(uTex, uv);
    vec3 c = scene.rgb;
    if (uInkOn > 0.5) {
      vec2 s = uWeight / uSize;
      float m = inv(uv), l = inv(uv - vec2(s.x, 0)), r = inv(uv + vec2(s.x, 0)), d = inv(uv - vec2(0, s.y)), u = inv(uv + vec2(0, s.y));
      float top = max(max(max(l, r), max(d, u)), max(m, 1e-5));
      float e = abs(l + r + d + u - 4.0 * m) / top;
      c *= 1.0 - smoothstep(0.035, 0.11, e) * 0.94;
    }
    c += texture2D(uBloom, uv).rgb * uBloomOn;
    c += uRayColor * texture2D(uRays, uv).r * uRayOn * (1.0 - 0.6 * min(c, 1.0));
    c = mix(grade(c), min(c, 1.0), clamp(scene.a - 1.0, 0.0, 1.0)); // foto memakai warna asli
    float vig = smoothstep(1.25, 0.45, length((vUv - 0.5) * vec2(1.0, 1.15)) * 1.5);
    c *= mix(0.78, 1.0, vig);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.022; // butiran kertas
  }
`;

type Uniforms = Record<string, THREE.IUniform>;
const scratch = new THREE.Vector2();

export class Effects {
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(new THREE.PlaneGeometry(1, 1));
  private stage = new THREE.Scene();
  private target: THREE.WebGLRenderTarget | null = null;
  private chain: THREE.WebGLRenderTarget[] = [];
  private shafts: THREE.WebGLRenderTarget[] = [];
  private bright = this.pass(brightFragment, { uStep: { value: new THREE.Vector2() } });
  private down = this.pass(blurFragment, { uStep: { value: new THREE.Vector2() } });
  private up = this.pass(blurFragment, { uStep: { value: new THREE.Vector2() } }, true);
  private mask = this.pass(maskFragment, {});
  private radial = this.pass(radialFragment, { uSunAt: { value: new THREE.Vector2(0.5, 0.9) }, uReach: { value: 1 } });
  private final: THREE.ShaderMaterial;
  readonly rayColor = { value: new THREE.Color(0.5, 0.42, 0.28) };

  constructor(
    private renderer: THREE.WebGLRenderer,
    grade: Uniforms,
    time: THREE.IUniform,
  ) {
    this.final = this.pass(finalFragment, {
      ...grade,
      uTime: time,
      uDepth: { value: null },
      uBloom: { value: null },
      uRays: { value: null },
      uSize: { value: new THREE.Vector2(1, 1) },
      uRayColor: this.rayColor,
      uBloomOn: { value: 0 },
      uRayOn: { value: 0 },
      uPixel: { value: 1 },
      uWeight: { value: 1 },
      uInkOn: { value: 1 },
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

  /** Sasaran gambar adegan; null = langsung ke layar (tingkat rendah). */
  get sceneTarget() {
    return this.target;
  }

  resize(q: Quality) {
    this.free();
    if (!q.post) return;
    const { x: w, y: h } = this.renderer.getDrawingBufferSize(scratch);
    const make = (k: number) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), { type: THREE.HalfFloatType, depthBuffer: false });
    this.target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    for (let i = 1; i <= q.bloomLevels; i++) this.chain.push(make(1 / 2 ** (i + 1)));
    if (q.rays) this.shafts = [make(q.rays), make(q.rays)];
    (this.final.uniforms.uSize!.value as THREE.Vector2).set(w, h);
    this.final.uniforms.uWeight!.value = Math.max(1, this.renderer.getPixelRatio() * 0.9);
  }

  finish(o: { sunAt: THREE.Vector2; bloom: number; rays: number; pixel: number; ink: boolean }) {
    const scene = this.target;
    if (!scene) return;
    const auto = this.renderer.autoClear;
    this.renderer.autoClear = false;
    const u = this.final.uniforms;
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
    const rays = this.shafts.length ? o.rays : 0;
    if (rays > 0.001) {
      const [a, b] = this.shafts as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
      (this.radial.uniforms.uSunAt!.value as THREE.Vector2).copy(o.sunAt);
      this.run(this.mask, scene.texture, a);
      this.radial.uniforms.uReach!.value = 0.8;
      this.run(this.radial, a.texture, b);
      this.radial.uniforms.uReach!.value = 0.8 / 12;
      this.run(this.radial, b.texture, a);
      u.uRays!.value = a.texture;
    }
    u.uDepth!.value = scene.depthTexture;
    u.uBloom!.value = this.chain[0]?.texture ?? null;
    u.uBloomOn!.value = this.chain.length ? o.bloom : 0;
    u.uRayOn!.value = rays;
    u.uPixel!.value = o.pixel;
    u.uInkOn!.value = o.ink ? 1 : 0;
    this.run(this.final, scene.texture, null);
    this.renderer.autoClear = auto;
  }

  private free() {
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
    [...this.chain, ...this.shafts].forEach((t) => t.dispose());
    this.target = null;
    this.chain = [];
    this.shafts = [];
  }

  dispose() {
    this.free();
    this.quad.geometry.dispose();
    [this.bright, this.down, this.up, this.mask, this.radial, this.final].forEach((m) => m.dispose());
  }
}
