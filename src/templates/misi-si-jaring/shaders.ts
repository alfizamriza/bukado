/*
 * Shader gaya komik tinta. Bahan PBR (normal + kekasaran prosedural, GGX) dihitung
 * seperti biasa, lalu terangnya diterjemahkan menjadi arsiran yang menempel di benda.
 */

/** Nada akhir: abu-abu hangat, hanya merah dan cahaya yang tetap berwarna. */
export const GRADE = /* glsl */ `
  uniform vec3 uPaper;
  uniform float uKeep;
  vec3 grade(vec3 c) {
    c = mix(c, 1.0 - exp(-c * 1.35), step(0.8, c) * 0.55);
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    float red = smoothstep(0.06, 0.3, c.r - max(c.g, c.b) * 1.05);
    vec3 ink = mix(vec3(0.012, 0.01, 0.012), uPaper, smoothstep(0.0, 1.0, l));
    return mix(ink, c, clamp(max(red, uKeep), 0.0, 1.0));
  }
`;

export const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }
`;

const OUT = /* glsl */ `
  uniform float uHdr;
  void emit(vec3 c, float solid) {
    gl_FragColor = vec4(uHdr > 0.5 ? c : grade(min(c, 1.6)), solid);
    if (uHdr < 0.5) gl_FragColor = linearToOutputTexel(gl_FragColor);
  }
`;

const HATCH = /* glsl */ `
  float stroke(float q, float t) {
    float w = fwidth(q);
    float line = abs(fract(q) - 0.5) * 2.0;
    float ink = smoothstep(t + w * 2.0, t - w * 2.0, line);
    return mix(ink, t * 0.9, smoothstep(0.25, 0.7, w)) * smoothstep(0.0, 0.14, t);
  }
  /* dark 0..1: satu arah, lalu silang, lalu hampir pekat. */
  float hatch(vec2 p, float dark) {
    float wob = sin(p.x * 1.7 + p.y * 2.3) * 0.12 + sin(p.y * 7.1) * 0.05;
    float a = stroke((p.x + p.y) * 3.4 + wob, clamp(dark * 1.15 - 0.16, 0.0, 0.9));
    float b = stroke((p.x - p.y * 0.8) * 3.9 - wob, clamp(dark * 1.5 - 0.85, 0.0, 0.7));
    return max(a, b);
  }
`;

/** Semua benda kota: gedung, atap, perkakas, kue. Satu shader, dibedakan uKind. */
export const inkVertex = /* glsl */ `
  varying vec3 vWorld, vLocal, vNormal, vFace, vTint, vPaint;
  varying float vSeed;
  varying vec3 vSize;
  void main() {
    mat4 m = modelMatrix * instanceMatrix;
    vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vLocal = position * vSize;
    vFace = normal;
    vNormal = normalize(mat3(m) * (normal / (vSize * vSize)));
    vec4 w = m * vec4(position, 1.0);
    vWorld = w.xyz;
    vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
    vTint = vec3(1.0);
    vPaint = vec3(1.0);
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor.rgb;
    #endif
    #ifdef USE_COLOR
      vPaint = color.rgb;
    #endif
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const inkFragment = /* glsl */ `
  precision highp float;
  uniform int uKind;            // 0 cat, 1 muka gedung, 2 atap basah, 3 aspal, 4 logam
  uniform sampler2D uRelief;    // normal.xy, kekasaran, tinggi
  uniform sampler2D uMirror;
  uniform mat4 uMirrorView;
  uniform float uMirrorOn, uClip, uTime, uGlowUp, uPbr, uNight;
  uniform vec3 uEye, uKey, uKeyColor, uSkyLight, uFog, uCandle;
  uniform float uCandleOn;
  uniform vec3 uLamps[2];
  varying vec3 vWorld, vLocal, vNormal, vFace, vTint, vPaint;
  varying float vSeed;
  varying vec3 vSize;
  ${GRADE}${OUT}${HATCH}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float ggx(float nh, float a) { float d = nh * nh * (a * a - 1.0) + 1.0; return a * a / (3.1416 * d * d); }
  void main() {
    if (vWorld.y < uClip) discard;
    vec3 face = abs(vFace);
    vec2 uv; vec3 T, B;
    if (face.y > 0.6) { uv = vLocal.xz; T = vec3(1, 0, 0); B = vec3(0, 0, 1); }
    else if (face.x > face.z) { uv = vLocal.zy; T = vec3(0, 0, 1); B = vec3(0, 1, 0); }
    else { uv = vLocal.xy; T = vec3(1, 0, 0); B = vec3(0, 1, 0); }
    bool side = face.y < 0.6;

    vec3 albedo = vTint * vPaint;
    float rough = 0.8, height = 0.5, metal = uKind == 4 ? vPaint.b * step(abs(vPaint.r - vPaint.b), 0.05) : 0.0;
    vec3 n = normalize(vNormal);
    if (uPbr > 0.5) {
      vec4 r = uKind == 4 ? texture2D(uRelief, uv * 0.9, 3.2) : texture2D(uRelief, uv * (uKind == 1 ? 0.25 : 0.22));
      vec3 wT = normalize(T - n * dot(T, n)), wB = cross(n, wT);
      n = normalize(n + (wT * (r.r - 0.5) + wB * (r.g - 0.5)) * (uKind == 4 || uKind == 0 ? 0.5 : 1.5));
      rough = mix(0.35, 1.0, r.b);
      height = r.a;
    }
    vec3 glow = vec3(0.0);
    float line = 0.0;

    if (uKind == 1 && side) {
      // Jendela: kisi dari sudut gedung, tiap jendela punya nasib sendiri.
      float wide = face.x > face.z ? vSize.z : vSize.x;
      float cols = max(2.0, floor(wide / 2.3));
      vec2 g = vec2((uv.x / wide + 0.5) * cols, (uv.y + vSize.y * 0.5) / 3.1);
      vec2 id = floor(g), f = fract(g);
      float aa = max(fwidth(g.x), fwidth(g.y));
      vec2 q = abs(f - vec2(0.5, 0.52)) - vec2(0.24, 0.3);
      float d = max(q.x, q.y);
      float pane = smoothstep(aa, -aa, d);
      float frame = smoothstep(aa + 0.05, 0.03, abs(d - 0.03));
      float sill = step(abs(f.x - 0.5), 0.34) * smoothstep(0.03, 0.0, abs(f.y - 0.17));
      float pick = hash(id + vSeed * 91.0 + face.x * 7.0);
      float lit = step(0.84, pick);
      float bars = smoothstep(0.03 + aa, 0.01, min(abs(f.x - 0.5), abs(f.y - 0.55)));
      albedo *= 1.9 * mix(0.6, 1.0, height) * (1.0 + sill * 0.9);
      albedo = mix(albedo, vec3(0.018), pane);
      float shine = smoothstep(0.1, 0.0, abs(fract(f.x * 0.9 + f.y * 0.55 + pick) - 0.5)) * (1.0 - lit) * 0.16;
      glow += vec3(1.35, 1.06, 0.68) * pane * (lit * (1.0 - bars * 0.85) * uGlowUp + shine);
      line = max(line, frame * 0.9);
      rough = mix(rough, 0.2, pane);
    } else if (uKind == 1) {
      albedo *= 2.0 * (0.8 + 0.3 * height);
    }

    // Garis tepi kotak, tetap ada walau efek akhir dimatikan.
    if (uKind == 1) {
      vec2 half2 = face.y > 0.6 ? vSize.xz * 0.5 : face.x > face.z ? vSize.zy * 0.5 : vSize.xy * 0.5;
      vec2 e = half2 - abs(uv);
      float w = fwidth(uv.x) + fwidth(uv.y);
      line = max(line, smoothstep(0.1 + w * 1.2, 0.03, min(e.x, e.y)));
    }

    vec3 v = normalize(uEye - vWorld);
    float a = rough * rough;
    vec3 f0 = mix(vec3(0.04), albedo, metal);
    vec3 light = uSkyLight * (0.5 + 0.5 * n.y);
    vec3 spec = vec3(0.0);
    float nl = max(dot(n, uKey), 0.0);
    light += uKeyColor * (nl + 0.16 * (1.0 - nl));
    spec += uKeyColor * f0 * ggx(max(dot(n, normalize(uKey + v)), 0.0), a) * nl * 0.5;
    for (int i = 0; i < 2; i++) {
      vec3 to = uLamps[i] - vWorld;
      float dist = length(to);
      to /= dist;
      float k = max(dot(n, to), 0.0) * smoothstep(0.15, 0.7, to.y) * 26.0 / (4.0 + dist * dist);
      light += vec3(1.2, 1.0, 0.72) * k;
      spec += f0 * ggx(max(dot(n, normalize(to + v)), 0.0), a) * k * 0.3;
    }
    vec3 to = uCandle - vWorld;
    float cd = length(to);
    light += vec3(1.5, 0.95, 0.5) * uCandleOn * max(dot(n, to / cd), 0.1) * 1.7 / (1.0 + cd * cd);

    vec3 c = albedo * light * (1.0 - metal * 0.6) + min(spec, 2.0);
    float tone = dot(light, vec3(0.33)) * (0.75 + 0.25 * height);
    float dark = clamp(1.0 - tone * 1.25, 0.0, 1.0);

    if (uKind == 2 || uKind == 3) {
      float puddle = smoothstep(0.46, 0.62, noise(vWorld.xz * 0.75) * 0.7 + noise(vWorld.xz * 2.1) * 0.3);
      c *= mix(1.0, 0.35, puddle);
      dark *= 1.0 - puddle * 0.8;
      if (uKind == 2 && uMirrorOn > 0.5) {
        vec4 p = uMirrorView * vec4(vWorld.x + (n.x) * 0.25, vWorld.y, vWorld.z + n.z * 0.25, 1.0);
        vec3 seen = texture2D(uMirror, p.xy / p.w * 0.5 + 0.5).rgb;
        float fres = 0.16 + 0.84 * pow(1.0 - max(v.y, 0.0), 3.0);
        c = mix(c, seen, clamp(fres * mix(0.35, 1.0, puddle), 0.0, 0.95));
      }
    }
    c *= 1.0 - hatch(uKind == 4 || uKind == 0 ? uv * 2.6 : uv * 0.62, dark) * 0.86;
    c = mix(c, vec3(0.006), line) + glow;
    float far = smoothstep(26.0, 190.0, length(vWorld - uEye));
    c = mix(c, uFog, far * 0.9 * (1.0 - smoothstep(60.0, 150.0, uEye.y)));
    emit(c, 1.0);
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`;

export const skyFragment = /* glsl */ `
  uniform vec3 uLow, uHigh, uMoon, uMoonDir;
  uniform float uTime;
  varying vec3 vDir;
  ${GRADE}${OUT}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec3 d = normalize(vDir);
    vec2 p = d.xz / (abs(d.y) + 0.28) * 2.2 + uTime * 0.008;
    float cloud = noise(p) * 0.55 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.15;
    vec3 c = mix(uLow, uHigh, smoothstep(-0.05, 0.75, d.y));
    c *= 0.9 + 0.2 * smoothstep(0.35, 0.7, cloud);
    float m = dot(d, uMoonDir);
    float disc = smoothstep(0.9925, 0.9933, m);
    float crater = smoothstep(0.5, 0.62, noise(d.xy * 38.0));
    c = mix(c, uMoon * (1.0 - crater * 0.13), disc);
    c += uMoon * 0.22 * smoothstep(0.93, 0.9935, m) * (1.0 - disc);
    emit(c, 0.0);
  }
`;

/** Nyala lilin: papan menghadap kamera, bentuk tetes, lebih terang dari 1 supaya berpendar. */
export const flameVertex = /* glsl */ `
  attribute float aSeed;
  attribute float aOn;
  uniform float uTime;
  varying vec2 vP;
  varying float vOn;
  void main() {
    vP = position.xy;
    vOn = aOn;
    vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sway = sin(uTime * 7.0 + aSeed * 20.0) * 0.08 + sin(uTime * 13.0 + aSeed * 9.0) * 0.05;
    mv.xy += vec2(position.x + sway * max(position.y + 0.5, 0.0), position.y + 0.42) * vec2(0.2, 0.34) * aOn;
    gl_Position = projectionMatrix * mv;
  }
`;
export const flameFragment = /* glsl */ `
  varying vec2 vP;
  varying float vOn;
  ${GRADE}${OUT}
  void main() {
    vec2 p = vP * vec2(2.0, 1.0);
    float w = 0.62 * sqrt(max(0.0, p.y + 0.5)) * (1.0 - smoothstep(-0.1, 0.5, p.y));
    float d = abs(p.x) - w;
    if (d > 0.0 || vOn < 0.02) discard;
    vec3 c = d > -0.1 ? vec3(0.02, 0.01, 0.01) : mix(vec3(3.4, 2.5, 1.2), vec3(2.6, 0.75, 0.16), smoothstep(-0.25, 0.4, p.y));
    emit(c, 1.0);
  }
`;

/** Kerucut lampu gang. */
export const beamVertex = /* glsl */ `
  varying vec3 vN, vV;
  varying float vH;
  void main() {
    vH = uv.y;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
export const beamFragment = /* glsl */ `
  uniform float uTime, uGlowUp;
  varying vec3 vN, vV;
  varying float vH;
  ${GRADE}${OUT}
  void main() {
    float rim = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.52) * rim * vH * vH * 0.42 * uGlowUp, 0.0);
  }
`;

export const confettiVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uBurst;
  uniform vec3 uFrom;
  varying vec3 vC;
  varying float vShade;
  void main() {
    float t = max(uBurst - aSeed.w * 0.35, 0.0);
    vec3 dir = vec3(cos(aSeed.x * 6.283) * (0.4 + aSeed.y), 2.6 + aSeed.z * 2.6, sin(aSeed.x * 6.283) * (0.4 + aSeed.y));
    float drag = 1.0 - exp(-t * 1.6);
    vec3 p = uFrom + dir * drag * 1.5 - vec3(0.0, t * t * 0.55, 0.0);
    p.x += sin(t * 3.0 + aSeed.y * 20.0) * 0.16;
    float a = t * (4.0 + aSeed.z * 7.0) + aSeed.x * 6.0;
    vec2 q = position.xy * vec2(0.075, 0.13) * step(0.001, t) * step(t, 5.0);
    vec3 off = vec3(q.x * cos(a), q.y, q.x * sin(a));
    vShade = 0.65 + 0.35 * abs(cos(a));
    vC = aSeed.w < 0.4 ? vec3(0.62, 0.02, 0.035) : aSeed.w < 0.75 ? vec3(0.9, 0.76, 0.5) : vec3(0.02);
    gl_Position = projectionMatrix * viewMatrix * vec4(p + off, 1.0);
  }
`;
export const confettiFragment = /* glsl */ `
  varying vec3 vC;
  varying float vShade;
  ${GRADE}${OUT}
  void main() { emit(vC * vShade, 1.0); }
`;

/* ---------- Lorong waktu ---------- */

const BEND = /* glsl */ `
  uniform vec2 uBend;
  vec4 bend(vec4 mv) { float d = mv.z * mv.z; mv.xy += uBend * d; return mv; }
`;

export const tunnelVertex = /* glsl */ `
  ${BEND}
  varying vec3 vW;
  varying vec2 vUv;
  varying float vFar;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vec4 mv = bend(viewMatrix * w);
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/** Dinding berjaring: benang memanjang lurus, benang melintang melengkung di antaranya. */
export const tunnelFragment = /* glsl */ `
  uniform vec2 uHalf;
  uniform float uLight, uTime, uPulse;
  varying vec3 vW;
  varying vec2 vUv;
  varying float vFar;
  ${GRADE}${OUT}
  float thread(float q, float w) { float f = fwidth(q); return smoothstep(w + f * 1.4, w, abs(fract(q + 0.5) - 0.5)) * mix(1.0, w / max(f, 0.0001), smoothstep(0.35, 1.0, f)); }
  void main() {
    bool wall = abs(vW.x) > uHalf.x - 0.01;
    float across = (wall ? vW.y / uHalf.y : vW.x / uHalf.x) * 2.5 + 0.5;
    float l = fract(across);
    float sag = 1.3 * l * (1.0 - l);
    float a = thread(across, 0.012);
    float b = thread((vW.z + sag) / 1.9, 0.008);
    float web = max(a, b);
    float fade = exp(-vFar * 0.032);
    vec3 dark = vec3(0.007, 0.006, 0.008) + vec3(0.62, 0.58, 0.55) * web * fade;
    float ring = smoothstep(1.6, 0.0, abs(vFar - uPulse * 60.0)) * step(0.001, uPulse) * step(uPulse, 0.999);
    dark += vec3(2.2, 0.2, 0.22) * web * ring;
    vec3 paper = uPaper * 1.3;
    vec3 bright = mix(paper, vec3(0.03, 0.025, 0.03), web * fade * 0.5);
    emit(mix(dark, bright, uLight), 1.0);
  }
`;

/** Foto: dua warna tinta saat jauh, warna asli saat dekat. */
export const photoFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCrop;
  uniform float uNear, uReady, uLight;
  uniform vec3 uInk;
  varying vec3 vW;
  varying vec2 vUv;
  varying float vFar;
  ${OUT.replace("grade(min(c, 1.6))", "min(c, 1.0)")}
  void main() {
    vec2 e = min(vUv, 1.0 - vUv) * vec2(0.8, 1.0);
    float edge = min(e.x, e.y);
    vec3 t = texture2D(uMap, (vUv - 0.5) * uCrop + 0.5).rgb * uReady + vec3(0.25) * (1.0 - uReady);
    float l = dot(t, vec3(0.3, 0.59, 0.11));
    vec3 duo = mix(vec3(0.015, 0.008, 0.01), mix(uInk, vec3(0.95, 0.8, 0.55), smoothstep(0.3, 0.85, l)), smoothstep(0.03, 0.35, l));
    vec3 c = mix(duo, t, uNear);
    c *= 1.0 - smoothstep(10.0, 46.0, vFar) * 0.75 * (1.0 - uLight);
    c = mix(vec3(0.93, 0.86, 0.72), c, step(0.028, edge));
    c = mix(vec3(0.008), c, step(0.009, edge));
    emit(c, 2.0);
  }
`;

export const shardVertex = /* glsl */ `
  ${BEND}
  varying vec3 vN, vP;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vP = position;
    vec4 mv = bend(modelViewMatrix * vec4(position, 1.0));
    gl_Position = projectionMatrix * mv;
  }
`;
export const shardFragment = /* glsl */ `
  uniform float uTime;
  varying vec3 vN, vP;
  ${GRADE}${OUT}
  void main() {
    float k = 0.5 + 0.5 * dot(normalize(vN), normalize(vec3(0.4, 0.8, 0.6)));
    vec3 c = mix(vec3(0.8, 0.34, 0.06), vec3(1.5, 1.08, 0.42), step(0.55, k)) * (0.85 + 0.15 * sin(uTime * 3.0));
    emit(c, 2.0);
  }
`;
