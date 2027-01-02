/* Shader Kebun Bunga. Semua warna dihitung linear; konversi sRGB di akhir. */

const CUTOUT = /* glsl */ `
  // Tepi gambar dipertajam satu piksel, lalu dihaluskan oleh MSAA (alpha to coverage).
  float cutout(float a) { return clamp((a - 0.42) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); }
`;

/** Cahaya kebun: GGX untuk kilau, cahaya tembus untuk kelopak yang membelakangi matahari. */
const LIGHT = /* glsl */ `
  uniform vec3 uKey, uSunDir, uKeyColor, uSkyLight, uBounce, uSunLight;
  uniform float uPbr, uHdr;
  // n: normal ruang kamera. thin: 0 = padat, 1 = setipis kelopak.
  vec3 light(vec3 albedo, vec3 n, float rough, float thin) {
    vec3 L = normalize((viewMatrix * vec4(uKey, 0.0)).xyz);
    vec3 S = (viewMatrix * vec4(uSunDir, 0.0)).xyz;
    vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    float wrap = clamp((dot(n, L) + 0.5) / 1.5, 0.0, 1.0);
    vec3 amb = mix(uBounce, uSkyLight, dot(n, up) * 0.5 + 0.5);
    float through = max(0.0, -S.z) * thin * (0.45 + 0.55 * clamp(dot(n, up) + 0.3, 0.0, 1.0));
    vec3 col = albedo * (amb * 0.62 + uKeyColor * wrap * 0.5 + uSunLight * through * 0.13);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float a2 = pow(max(rough, 0.08), 4.0);
    float nh = max(dot(n, H), 0.0);
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float k = (rough + 1.0) * (rough + 1.0) * 0.125;
    float nl = max(dot(n, L), 0.0);
    float nv = max(n.z, 0.05);
    float fres = 0.04 + 0.96 * pow(1.0 - max(H.z, 0.0), 5.0);
    float spec = a2 / (3.1416 * d * d) * fres / (4.0 * mix(nl, 1.0, k) * mix(nv, 1.0, k)) * nl;
    // Dibatasi 1: hanya sumber cahaya yang boleh melewati ambang bloom.
    return min(col + uKeyColor * min(spec * 1.6, 0.55), vec3(1.0));
  }
`;

/** Color grading. Dipakai di lintasan akhir, atau langsung di material pada tingkat rendah. */
export const GRADE = /* glsl */ `
  uniform vec3 uShade, uGlow, uLook; // warna bayangan, warna terang, (kontras, saturasi, kekuatan)
  vec3 grade(vec3 c) {
    vec3 soft = mix(c, 0.8 + 0.2 * (1.0 - exp(-(max(c, 0.8) - 0.8) / 0.2)), step(0.8, c));
    vec3 g = pow(max(soft, 0.0), vec3(1.0 / 2.2));
    float l = dot(g, vec3(0.3, 0.59, 0.11));
    g = mix(vec3(l), g, uLook.y);
    g = (g - 0.55) * uLook.x + 0.55;
    g += uShade * (1.0 - l) * (1.0 - l) + uGlow * l * l;
    return mix(min(c, 1.0), pow(clamp(g, 0.0, 1.0), vec3(2.2)), uLook.z);
  }
`;

/** Material menulis HDR linear; pada tingkat rendah tidak ada lintasan akhir, jadi grading di sini. */
const FINISH = /* glsl */ `
  if (uHdr < 0.5) gl_FragColor.rgb = grade(gl_FragColor.rgb);
  #include <colorspace_fragment>
`;

/** Bentuk genangan: lonjong dengan tepi tak beraturan. <1 = air. */
const POND = /* glsl */ `
  uniform vec4 uPonds[4];
  float pond(vec2 p) {
    float f = 9.0;
    for (int i = 0; i < 4; i++) {
      vec4 o = uPonds[i];
      if (o.z <= 0.0) continue;
      vec2 d = (p - o.xy) / o.zw;
      float a = atan(d.y, d.x);
      f = min(f, length(d) * (1.0 + 0.07 * sin(a * 3.0 + o.y) + 0.045 * sin(a * 7.0 + o.x * 3.0)));
    }
    return f;
  }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
  }
`;

export const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

/**
 * Memanggang peta PBR dari gambar aslinya saat dimuat, jadi tidak ada unduhan
 * tambahan dan gambar pengganti otomatis ikut. RG = normal, B = kekasaran,
 * A = bagian yang memancar (inti bunga).
 */
export const bakeFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uKind; // kekasaran, relief, jari-jari inti, bagian mengilap
  varying vec2 vUv;
  vec4 art(vec2 p) { vec4 t = texture2D(uMap, p); return vec4(t.rgb / max(t.a, 0.05), t.a); }
  float height(vec2 p) {
    float dome = (textureLod(uMap, p, 5.0).a + textureLod(uMap, p, 4.0).a) * 0.5;
    float fold = dot(textureLod(uMap, p, 2.5).rgb, vec3(0.33));
    vec4 t = art(p);
    return dome * 0.9 + fold * 0.8 + dot(t.rgb, vec3(0.3, 0.59, 0.11)) * 0.22;
  }
  void main() {
    vec2 e = vec2(1.0 / 256.0, 0.0);
    vec2 slope = vec2(height(vUv + e.xy) - height(vUv - e.xy), height(vUv + e.yx) - height(vUv - e.yx));
    vec3 n = normalize(vec3(-slope * 3.2 * uKind.y, 1.0));
    vec3 c = art(vUv).rgb;
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    float gloss = smoothstep(0.18, 0.45, c.r - c.g) * uKind.w; // lilin segel & vinil
    float rough = clamp(mix(uKind.x + (0.5 - l) * 0.25, 0.2, gloss), 0.1, 1.0);
    float core = smoothstep(uKind.z, uKind.z * 0.55, length(vUv - 0.5)) * smoothstep(0.22, 0.5, c.r - c.b) * step(0.001, uKind.z);
    gl_FragColor = vec4(n.xy * 0.5 + 0.5, rough, core);
  }
`;

export const plantVertex = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iA; // skala, putaran, fase, terang
  attribute vec2 iB; // merunduk, tumbuh
  uniform float uTime, uGround;
  varying vec2 vUv, vTurn;
  varying float vShade, vDepth, vUp, vPulse;
  void main() {
    vUv = uv;
    float grow = iB.y <= 0.0 ? 1.0 : smoothstep(iB.y * 0.6, iB.y * 0.6 + 0.35, uGround);
    float bow = min(iB.x, 1.0) * uGround;
    float s = iA.x * grow * mix(1.0, iB.x > 1.5 ? 0.0 : 0.54, bow);
    vec3 p = iPos;
    p.y = mix(p.y, s * 0.3, bow);
    float wind = sin(uTime * 1.1 + iA.z + iPos.x * 0.35 + iPos.z * 0.22);
    p.x += wind * 0.035 * uGround;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float r = iA.y + wind * 0.045;
    vTurn = vec2(cos(r), sin(r));
    vec2 c = position.xy * s;
    c = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * c;
    mv.xy += c;
    vDepth = -mv.z;
    vUp = p.y + c.y;
    vPulse = 0.72 + 0.28 * sin(uTime * 0.9 + iA.z * 3.0);
    // Bagian bawah kuntum lebih teduh, seperti tertutup bunga lain.
    vShade = iA.w * mix(1.0, mix(0.8, 1.05, smoothstep(-0.5, 0.45, c.y / max(s, 0.001))), 0.35 + 0.65 * uGround);
    gl_Position = projectionMatrix * mv;
  }
`;

export const plantFragment = /* glsl */ `
  uniform sampler2D uMap, uRelief;
  uniform vec3 uFog;
  uniform float uGround, uMirrored, uThin;
  varying vec2 vUv, vTurn;
  varying float vShade, vDepth, vUp, vPulse;
  ${CUTOUT}
  ${LIGHT}
  ${GRADE}
  void main() {
    if (uMirrored > 0.5 && vUp < 0.0) discard;
    vec4 t = texture2D(uMap, vUv);
    t.rgb /= max(t.a, 0.05); // tekstur premultiplied: tepi bebas lingkar putih
    float a = cutout(t.a) * smoothstep(0.45, 1.25, vDepth);
    if (a < 0.02) discard;
    vec3 col = t.rgb * mix(vec3(0.86, 0.78, 0.92), vec3(1.0), clamp(vShade, 0.0, 1.0)) * mix(0.94, 1.0, vShade);
    float core = 0.0;
    if (uPbr > 0.5) {
      vec4 m = texture2D(uRelief, vUv);
      vec2 q = m.rg * 2.0 - 1.0;
      q = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q;
      col = light(col, vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))), m.b, uThin);
      core = m.a;
    }
    float fog = smoothstep(14.0, 78.0, vDepth) * 0.72 * uGround;
    col = mix(col, uFog, fog);
    // Inti bunga menyala lembut; hanya bagian ini yang melewati ambang bloom.
    col += t.rgb * vec3(1.15, 0.75, 0.3) * core * vPulse * mix(0.25, 1.0, uGround) * (1.0 - fog);
    gl_FragColor = vec4(col, a);
    ${FINISH}
  }
`;

export const groundVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vUv = w.xz;
    vec4 mv = viewMatrix * w;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const groundFragment = /* glsl */ `
  uniform sampler2D uMap, uRelief;
  uniform vec3 uFog;
  uniform float uGround;
  varying vec2 vUv;
  varying float vDepth;
  ${LIGHT}
  ${GRADE}
  ${POND}
  void main() {
    vec3 a = texture2D(uMap, vUv * 0.3).rgb;
    vec3 b = texture2D(uMap, vUv.yx * 0.071 + 0.3).rgb; // skala kedua menyamarkan pengulangan
    vec3 col = mix(a, b, 0.4) * 1.04;
    // Tanah basah di tepi air: lebih gelap dan lebih licin.
    float wet = smoothstep(1.35, 1.0, pond(vUv)) * uGround;
    col *= mix(vec3(1.0), vec3(0.62, 0.6, 0.5), wet);
    if (uPbr > 0.5) {
      vec4 m = texture2D(uRelief, vUv * 0.3);
      vec2 q = (m.rg * 2.0 - 1.0) * mix(0.9, 0.45, wet);
      vec3 n = normalize((viewMatrix * vec4(q.x, 1.0, -q.y, 0.0)).xyz);
      col = light(col, n, mix(m.b, 0.3, wet), 0.0);
    }
    float far = max(smoothstep(14.0, 78.0, vDepth) * 0.8, smoothstep(55.0, 130.0, vDepth));
    col = mix(col, uFog, far * uGround); // menyatu dengan langit di cakrawala
    gl_FragColor = vec4(col, 1.0);
    ${FINISH}
  }
`;

/** Permukaan air: pantulan bidang, riak, dan kilau matahari. */
export const waterVertex = /* glsl */ `
  uniform mat4 uMirrorView;
  varying vec3 vWorld;
  varying vec4 vMirror;
  varying float vDepth;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vMirror = uMirrorView * w;
    vec4 mv = viewMatrix * w;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const waterFragment = /* glsl */ `
  uniform sampler2D uMirror;
  uniform vec3 uLow, uMid, uHigh, uSun, uSunDir, uFog;
  uniform float uMirrorOn, uTime, uGround, uHdr;
  varying vec3 vWorld;
  varying vec4 vMirror;
  varying float vDepth;
  ${NOISE}
  ${POND}
  ${GRADE}
  float wave(vec2 p) { return noise(p * 2.6 + uTime * 0.16) + 0.5 * noise(p * 6.1 - uTime * 0.23); }
  void main() {
    float f = pond(vWorld.xz);
    float cover = smoothstep(1.0, 0.95, f) * smoothstep(0.55, 0.95, uGround);
    if (cover < 0.01) discard;
    vec2 p = vWorld.xz;
    float h = wave(p);
    vec2 slope = vec2(wave(p + vec2(0.05, 0.0)) - h, wave(p + vec2(0.0, 0.05)) - h);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vec3(-slope.x * 0.35, 1.0, -slope.y * 0.35));
    vec3 R = reflect(-V, n);
    vec3 sky = mix(uLow, uMid, smoothstep(0.0, 0.18, R.y));
    sky = mix(sky, uHigh, smoothstep(0.16, 0.62, R.y));
    sky = mix(sky, uSun * (1.0 + uHdr), smoothstep(0.055, 0.045, length(R - uSunDir)));
    vec3 mirror = sky;
    if (uMirrorOn > 0.5) mirror = texture2D(uMirror, vMirror.xy / vMirror.w * 0.5 + 0.5 - slope * 0.09).rgb;
    float fres = mix(0.5, 0.97, pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0));
    vec3 deep = mix(vec3(0.07, 0.17, 0.19), uMid, 0.28);
    vec3 col = mix(deep, mirror, fres);
    float glint = pow(max(dot(R, uSunDir), 0.0), 420.0);
    col += uSun * glint * 2.4 * uHdr;
    col = mix(col, vec3(1.0), smoothstep(0.9, 0.985, f) * 0.28); // garis tepi pensil terang
    col = mix(col, uFog, smoothstep(14.0, 78.0, vDepth) * 0.6);
    gl_FragColor = vec4(col, cover);
    ${FINISH}
  }
`;

/**
 * Hamparan helai rumput tanpa data per helai: letaknya dihitung dari nomor
 * instans dan dilipat mengikuti kamera, jadi ladang tak berujung dengan
 * jumlah helai tetap.
 */
export const bladeVertex = /* glsl */ `
  uniform float uTime, uGround;
  uniform vec3 uEye;
  varying float vTip, vTone;
  ${POND}
  const vec2 AREA = vec2(11.0, 13.0);
  float rnd(float n) { return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
  void main() {
    float id = float(gl_InstanceID);
    vec4 k = vec4(rnd(id), rnd(id + 0.37), rnd(id + 0.71), rnd(id + 0.13));
    vec2 mid = uEye.xz - vec2(0.0, AREA.y * 0.42);
    vec2 at = mod(k.xy * AREA - mid, AREA) - AREA * 0.5;
    vec2 edge = smoothstep(vec2(0.5), vec2(0.36), abs(at) / AREA);
    at += mid;
    float h = mix(0.12, 0.42, k.z * k.z) * edge.x * edge.y * uGround * smoothstep(1.02, 1.3, pond(at));
    float y = position.y;
    float wind = sin(uTime * 1.4 + at.x * 0.9 + at.y * 0.6) * 0.5 + 0.5;
    vec2 lean = (vec2(k.w, rnd(id + 0.9)) - 0.5) * 1.5 + vec2(wind * 0.35, 0.0);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 p = vec3(at.x, 0.0, at.y) + right * position.x * mix(0.012, 0.022, k.w) * (1.0 - y * y * 0.6) * step(0.001, h);
    p.y += y * h;
    p.xz += lean * h * y * y;
    vTip = y;
    vTone = k.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const bladeFragment = /* glsl */ `
  uniform vec3 uKeyColor, uSunLight;
  uniform float uHdr;
  varying float vTip, vTone;
  ${GRADE}
  void main() {
    vec3 col = mix(vec3(0.27, 0.5, 0.13), mix(vec3(0.38, 0.64, 0.2), vec3(0.58, 0.78, 0.33), vTone), vTip);
    col *= mix(vec3(1.0), uKeyColor, 0.5) + uSunLight * vTip * 0.12;
    gl_FragColor = vec4(min(col, 1.0), 1.0);
    ${FINISH}
  }
`;

/** Kelopak gugur di tanah dan mengapung di air. */
export const fallenVertex = /* glsl */ `
  attribute vec4 iHome; // xz, putaran, ukuran
  attribute vec3 iTint;
  uniform float uTime, uGround;
  varying vec2 vUv;
  varying vec3 vTint;
  void main() {
    vUv = uv;
    vTint = iTint;
    float a = iHome.z + sin(uTime * 0.3 + iHome.x * 5.0) * 0.12;
    vec2 c = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * iHome.w * uGround;
    gl_Position = projectionMatrix * viewMatrix * vec4(iHome.x + c.x, 0.015, iHome.y + c.y, 1.0);
  }
`;

export const fallenFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHdr;
  varying vec2 vUv;
  varying vec3 vTint;
  ${GRADE}
  void main() {
    vec4 t = texture2D(uMap, vUv);
    if (t.a < 0.08) discard;
    gl_FragColor = vec4(vTint * mix(0.72, 1.05, t.r / t.a), t.a);
    ${FINISH}
  }
`;

/** Kunang-kunang & serbuk bercahaya, juga dilipat mengikuti kamera. */
export const moteVertex = /* glsl */ `
  uniform float uTime, uGround;
  uniform vec3 uEye;
  varying vec2 vUv;
  varying float vGlow;
  float rnd(float n) { return fract(sin(n * 78.233 + 1.7) * 43758.5453); }
  void main() {
    vUv = uv;
    float id = float(gl_InstanceID);
    vec3 k = vec3(rnd(id), rnd(id + 0.31), rnd(id + 0.67));
    vec2 area = vec2(9.0, 13.0);
    vec2 mid = uEye.xz - vec2(0.0, 7.2);
    vec2 drift = vec2(sin(uTime * 0.31 + id), cos(uTime * 0.27 + id * 1.7)) * 0.5;
    vec2 at = mod(k.xy * area + drift - mid, area) - area * 0.5;
    vec2 edge = smoothstep(vec2(0.5), vec2(0.4), abs(at) / area);
    vec3 p = vec3(at.x + mid.x, 0.35 + k.z * 1.9 + sin(uTime * 0.6 + id * 2.0) * 0.18, at.y + mid.y);
    float blink = pow(0.5 + 0.5 * sin(uTime * (0.9 + k.z) + id * 2.4), 2.0);
    vGlow = (0.25 + blink) * edge.x * edge.y * uGround;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * mix(0.05, 0.1, k.x);
    gl_Position = projectionMatrix * mv;
  }
`;

export const moteFragment = /* glsl */ `
  varying vec2 vUv;
  varying float vGlow;
  uniform float uHdr;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = (smoothstep(1.0, 0.0, d) * 0.35 + smoothstep(0.45, 0.2, d)) * vGlow;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.6, 0.18) * (1.0 + uHdr * 2.2), clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = p;
  }
`;

export const skyFragment = /* glsl */ `
  uniform sampler2D uCloud;
  uniform vec3 uLow, uMid, uHigh, uSun;
  uniform float uTime, uHdr;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  ${GRADE}
  void main() {
    vec3 d = normalize(vDir);
    float az = atan(d.x, -d.z);
    float el = d.y;
    vec3 col = mix(uLow, uMid, smoothstep(-0.01, 0.16, el));
    col = mix(col, uHigh, smoothstep(0.16, 0.62, el));
    float c = texture2D(uCloud, vec2(az * 0.3 + uTime * 0.0016, el * 1.15 + az * 0.05)).r;
    col = mix(col, mix(uMid, uHigh, smoothstep(0.35, 0.1, el)) * 1.03, smoothstep(0.2, 0.9, c) * 0.75 * smoothstep(0.02, 0.14, el));
    float streak = texture2D(uCloud, vec2(az * 1.9 + el * 2.4, el * 5.0 - az * 1.1)).r;
    col += (streak - 0.4) * 0.05 * smoothstep(0.03, 0.2, el);
    float disc = smoothstep(0.0485, 0.046, length(d - uSunDir));
    col = mix(col, uSun, pow(max(dot(d, uSunDir), 0.0), 26.0) * 0.16); // udara hangat di sekitar matahari
    col = mix(col, uSun * (0.92 + 0.3 * streak) * (1.0 + uHdr * 0.9), disc * 0.93);
    gl_FragColor = vec4(col, uHdr > 0.5 ? 0.0 : 1.0); // alpha 0 = langit, sumber berkas cahaya
    ${FINISH}
  }
`;

export const flyVertex = /* glsl */ `
  attribute vec4 iHome; // pusat xyz, fase
  attribute vec2 iSize; // ukuran, jari-jari terbang
  uniform float uTime, uGround;
  varying vec2 vUv;
  varying vec3 vTan, vBit;
  varying float vDepth, vUp;
  void main() {
    vUv = uv;
    float t = uTime * 0.55 + iHome.w * 6.283;
    vec3 p = iHome.xyz;
    p += vec3(sin(t) + 0.4 * sin(t * 2.3 + 1.0), 0.45 * sin(t * 1.7 + iHome.w * 9.0), cos(t * 0.8)) * iSize.y;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float flap = 0.28 + 0.72 * abs(sin(uTime * (7.0 + iHome.w * 3.0) + iHome.w * 20.0));
    vec2 c = position.xy * iSize.x * vec2(flap, 1.0) * uGround;
    float r = 0.45 * cos(t) + 0.2;
    mv.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * c;
    vDepth = -mv.z;
    vUp = p.y + c.y;
    vTan = vec3(1.0, 0.0, 0.0);
    vBit = vec3(0.0, 1.0, 0.0);
    gl_Position = projectionMatrix * mv;
  }
`;

export const thingVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vTan, vBit;
  varying float vDepth, vUp;
  void main() {
    vUv = uv;
    vTan = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
    vBit = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vUp = (modelMatrix * vec4(position, 1.0)).y;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const thingFragment = /* glsl */ `
  uniform sampler2D uMap, uRelief;
  uniform float uMirrored, uHasRelief, // uHasRelief: 0 = tanpa peta; nilainya juga kekuatan tepi menyala
    uTime, uInvite;
  varying vec2 vUv;
  varying vec3 vTan, vBit;
  varying float vDepth, vUp;
  ${CUTOUT}
  ${LIGHT}
  ${GRADE}
  void main() {
    if (uMirrored > 0.5 && vUp < 0.0) discard;
    vec4 t = texture2D(uMap, vUv);
    t.rgb /= max(t.a, 0.05); // tekstur premultiplied: tepi bebas lingkar putih
    float a = cutout(t.a) * smoothstep(0.35, 1.0, vDepth);
    if (a < 0.02) discard;
    vec3 col = t.rgb;
    if (uPbr > 0.5 && uHasRelief > 0.0) {
      vec4 m = texture2D(uRelief, vUv);
      vec2 q = m.rg * 2.0 - 1.0;
      vec3 n = normalize(vTan * q.x + vBit * q.y + cross(vTan, vBit) * sqrt(max(0.05, 1.0 - dot(q, q))));
      col = light(col, n, m.b, 0.1);
      // Tepi benda yang bisa diketuk menyala pelan. Bagian tengah (foto) tidak pernah ikut.
      float rim = smoothstep(0.92, 0.55, textureLod(uMap, vUv, 4.0).a);
      col += vec3(0.85, 0.5, 0.24) * rim * uInvite * uHasRelief * (0.6 + 0.4 * sin(uTime * 1.8));
      if (uHdr > 0.5 && a > 0.99) a = 2.0; // tanda untuk lintasan akhir: berkas cahaya tidak melintasi foto
    }
    gl_FragColor = vec4(col, a);
    ${FINISH}
  }
`;

/*
 * Kelopak penutup. Digambar di ruang kamera: terbit dari bawah layar, memenuhi
 * layar, lalu berkumpul membentuk foto. Dua interaksi: kelopak menyingkir di
 * dekat pointer, dan tersedot berpusar saat layar diketuk.
 */
export const petalVertex = /* glsl */ `
  attribute vec3 iStart;  // x, tunda, kedalaman (ruang layar -1..1)
  attribute vec2 iSky;    // posisi saat memenuhi layar
  attribute vec3 iTarget; // posisi di foto (ruang layar), ukuran relatif
  attribute vec4 iRnd;
  attribute vec3 iPetal, iPhoto;
  uniform float uTime, uFly, uForm, uSuck, uPointerOn;
  uniform vec2 uHalf, uPointer, uSuckAt;
  varying vec2 vUv;
  varying vec3 vCol;
  varying float vAlpha;
  float ease(float t) { return t * t * (3.0 - 2.0 * t); }
  void main() {
    vUv = uv;
    float a = ease(clamp(uFly * 1.55 - iStart.y * 0.55, 0.0, 1.0));
    float stay = step(iTarget.z, 0.001); // kelopak yang tetap melayang
    float b = (1.0 - stay) * ease(clamp((uForm * 1.4 - iRnd.x * 0.4), 0.0, 1.0));
    float drift = 1.0 - b * 0.985;
    vec2 wob = vec2(sin(uTime * (0.5 + iRnd.y) + iRnd.z * 40.0), cos(uTime * (0.4 + iRnd.z) + iRnd.y * 40.0)) * 0.05;
    vec2 sky = iSky + wob;
    sky.y = mod(sky.y - uTime * 0.02 * (0.4 + iRnd.y) + 1.25, 2.5) - 1.25;
    vec2 start = vec2(iStart.x, -1.25);
    vec2 p = mix(start, sky, a);
    p.x += sin(a * 3.1416) * (iRnd.x - 0.5) * 0.9;
    vec2 q = iTarget.xy + wob * 0.05;
    float swirl = sin(b * 3.1416) * (iRnd.w - 0.5) * 1.6;
    vec2 m = mix(p * uHalf, q * uHalf, b);
    m = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * m;

    float unit = min(uHalf.x, uHalf.y);
    // Larut di dekat pointer.
    vec2 away = m - uPointer * uHalf;
    float dist = length(away);
    float rad = unit * 0.34;
    float push = uPointerOn * b * smoothstep(rad, 0.0, dist);
    vec2 n = away / max(dist, 0.001);
    m += (n * (0.55 + iRnd.x) + vec2(-n.y, n.x) * (iRnd.y - 0.5) * 1.6) * push * rad * 0.8;
    // Tersedot ke titik ketuk.
    vec2 rel = m - uSuckAt * uHalf;
    float pull = uSuck * smoothstep(0.0, 0.35, uSuck + iRnd.w * 0.35);
    float ang = pull * (3.5 + iRnd.z * 2.5);
    rel = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * rel * (1.0 - pull * 0.93);
    m = rel + uSuckAt * uHalf;

    float big = unit * mix(0.035, 0.1, iRnd.y * iRnd.y);
    float size = mix(big, unit * iTarget.z, b) * (1.0 + push * 1.3) * smoothstep(0.0, 0.08, a);
    size *= mix(1.0, 0.55, stay * uForm);
    float turn = iRnd.z * 6.283 + uTime * (iRnd.w - 0.5) * 1.6 * (drift + push);
    float tumble = mix(1.0, 0.35 + 0.65 * abs(cos(uTime * (0.8 + iRnd.x) + iRnd.y * 6.283)), max(drift - 0.1, push));
    vec2 c = position.xy * size * vec2(tumble, 1.0);
    c = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * c;
    vCol = mix(iPetal, iPhoto, b * (1.0 - push * 0.55)) * mix(0.93, 1.06, iRnd.w);
    vAlpha = 1.0 - pull * 0.35;
    gl_Position = projectionMatrix * vec4(m + c, -8.0, 1.0);
  }
`;

export const petalFragment = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying vec3 vCol;
  varying float vAlpha;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    if (t.a < 0.08) discard;
    t.rgb /= t.a;
    gl_FragColor = vec4(vCol * mix(0.72, 1.12, t.r), t.a * vAlpha);
    #include <colorspace_fragment>
  }
`;

export const washFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
    #include <colorspace_fragment>
  }
`;

export const screenVertex = /* glsl */ `
  uniform vec2 uHalf, uCenter, uScale;
  varying vec2 vUv, vPos;
  void main() {
    vUv = uv;
    vPos = (uCenter + position.xy * 2.0 * uScale) * uHalf;
    gl_Position = projectionMatrix * vec4(vPos, -8.0, 1.0);
  }
`;

/** Foto di balik kelopak: lonjong bertepi sobek, berlubang di dekat pointer. */
export const photoFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCrop, uHalf, uPointer;
  uniform float uOpacity, uPointerOn;
  varying vec2 vUv, vPos;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 uv = (vUv - 0.5) * uCrop + 0.5;
    vec3 col = texture2D(uMap, uv).rgb;
    vec2 e = (vUv - 0.5) * 2.0;
    float grain = hash(floor(vUv * 130.0));
    float edge = smoothstep(1.0, 0.72, length(e) + (grain - 0.5) * 0.3);
    float hole = uPointerOn * smoothstep(min(uHalf.x, uHalf.y) * 0.34, 0.0, length(vPos - uPointer * uHalf) + (grain - 0.5) * 0.5);
    gl_FragColor = vec4(col, edge * uOpacity * (1.0 - hole));
    #include <colorspace_fragment>
  }
`;
