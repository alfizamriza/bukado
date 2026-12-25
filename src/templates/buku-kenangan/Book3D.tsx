"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/*
 * Buku 3D (react-three-fiber). Tiap lembar = satu PlaneGeometry bersegmen yang
 * berputar di jilid (x = 0). Saat dibalik, ujung lembar tertinggal sedikit
 * sehingga kertas tampak melengkung. Sisi depan & belakang memakai geometri
 * yang sama dengan dua material (FrontSide / BackSide).
 */

const W = 1;
const H = PAGE_RATIO();
const SEG = 28;
const GAP = 0.0035; // jarak antar lembar agar tidak z-fighting
const COVER = 0.012; // tebal papan sampul

function PAGE_RATIO() {
  return 1000 / 768;
}

type Props = {
  /** Canvas tiap sisi, berurutan: [depan lembar 0, belakang lembar 0, depan lembar 1, …]. */
  faces: HTMLCanvasElement[];
  /** Jumlah lembar yang sudah dibalik (0 = tertutup). */
  page: number;
  /** Lembar yang sedang diseret & progresnya 0..1 (null = tidak diseret). */
  drag: { leaf: number; p: number } | null;
  coverColor: string;
};

export default function Book3D(props: Props) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 32, position: [0, 0, 5], near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      shadows
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[-2.5, 3, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[3, -1, 2]} intensity={0.35} />
      <Rig {...props} />
    </Canvas>
  );
}

function Rig({ faces, page, drag, coverColor }: Props) {
  const group = useRef<THREE.Group>(null);
  const leaves = faces.length / 2;
  const { camera, size } = useThree();

  // Jarak kamera agar buku pas di layar: tertutup → satu halaman, terbuka → dua.
  const fit = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const t = Math.tan((cam.fov * Math.PI) / 360);
    const dist = (w: number) => Math.max((H * 1.25) / 2 / t, (w * 1.12) / 2 / (t * aspect));
    return { open: dist(2 * W), closed: dist(W * 1.15) };
  }, [camera, size]);

  // Geser buku: tertutup → sampul di tengah; habis → sampul belakang di tengah.
  const closed = page === 0 || page >= leaves;
  const targetX = page === 0 ? -W / 2 : page >= leaves ? W / 2 : 0;
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.exp(-dt * 6);
    g.position.x += (targetX - g.position.x) * k;
    const cam = state.camera;
    const z = closed && !drag ? fit.closed : fit.open;
    cam.position.z += (z - cam.position.z) * (1 - Math.exp(-dt * 3.5));
    cam.position.y = -0.35;
    cam.lookAt(0, 0, 0);
    // Goyang halus mengikuti pointer.
    const px = state.pointer.x;
    const py = state.pointer.y;
    g.rotation.x += (-0.32 + py * 0.06 - g.rotation.x) * k;
    g.rotation.y += (px * 0.1 - g.rotation.y) * k;
  });

  return (
    <group ref={group} rotation={[-0.32, 0, 0]}>
      {/* Papan sampul belakang (kanan) & jilid. */}
      <mesh position={[W / 2, 0, -COVER / 2 - leaves * GAP]} receiveShadow castShadow>
        <boxGeometry args={[W * 1.02, H * 1.02, COVER]} />
        <meshStandardMaterial color={coverColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, -leaves * GAP * 0.5]} castShadow>
        <boxGeometry args={[0.03, H * 1.02, leaves * GAP + COVER]} />
        <meshStandardMaterial color={coverColor} roughness={0.8} />
      </mesh>
      {Array.from({ length: leaves }, (_, i) => (
        <Leaf
          key={i}
          index={i}
          leaves={leaves}
          front={faces[i * 2]!}
          back={faces[i * 2 + 1]!}
          flipped={i < page}
          dragP={drag && drag.leaf === i ? drag.p : null}
          isCover={i === 0}
        />
      ))}
      <mesh position={[0, -H * 0.62, -0.25]} rotation={[-Math.PI / 2.4, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 3]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
    </group>
  );
}

function useTexture(canvas: HTMLCanvasElement, mirror: boolean) {
  const gl = useThree((s) => s.gl);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    if (mirror) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
    }
    return t;
  }, [canvas, mirror, gl]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Leaf({
  index,
  leaves,
  front,
  back,
  flipped,
  dragP,
  isCover,
}: {
  index: number;
  leaves: number;
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
  flipped: boolean;
  dragP: number | null;
  isCover: boolean;
}) {
  const frontMesh = useRef<THREE.Mesh>(null);
  const backMesh = useRef<THREE.Mesh>(null);
  const frontTex = useTexture(front, false);
  const backTex = useTexture(back, true);
  const angle = useRef(flipped ? Math.PI : 0);
  const shown = useRef(-1);

  useFrame((_, dt) => {
    const target = dragP !== null ? dragP * Math.PI : flipped ? Math.PI : 0;
    const k = dragP !== null ? 1 - Math.exp(-dt * 18) : 1 - Math.exp(-dt * 5.5);
    angle.current += (target - angle.current) * k;
    if (Math.abs(target - angle.current) < 0.0005) angle.current = target;
    const fm = frontMesh.current;
    const bm = backMesh.current;
    if (!fm || !bm) return;
    const geo = fm.geometry;
    // Sisi belakang memakai geometri yang sama dengan sisi depan.
    if (bm.geometry !== geo) {
      bm.geometry.dispose();
      bm.geometry = geo;
    }
    const a = angle.current;
    // Lewati hitung ulang vertex bila sudut tidak berubah.
    if (Math.abs(a - shown.current) < 1e-5) return;
    shown.current = a;

    const p = a / Math.PI; // 0 kanan … 1 kiri
    // Tumpukan: kanan → lembar atas (indeks kecil) paling depan; kiri → sebaliknya.
    const zStack = (p < 0.5 ? leaves - index : index + 1) * GAP;
    const lift = Math.sin(p * Math.PI);
    const curl = isCover ? 0 : 0.55 * lift; // sampul kaku, kertas melengkung
    const pos = geo.attributes.position!;
    const arr = pos.array as Float32Array;
    const cols = SEG + 1;
    for (let row = 0; row < 2; row++) {
      let px = 0;
      let pz = 0;
      for (let c = 0; c < cols; c++) {
        const i = (row * cols + c) * 3;
        const s = c / SEG; // 0 di jilid … 1 di ujung
        if (c > 0) {
          const seg = W / SEG;
          const theta = a - curl * s * (p < 0.5 ? 1 : -1) * 0.9;
          px += Math.cos(theta) * seg;
          pz += Math.sin(theta) * seg;
        }
        arr[i] = px;
        arr[i + 1] = row === 0 ? H / 2 : -H / 2;
        arr[i + 2] = pz + zStack + lift * 0.02;
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <group>
      <mesh ref={frontMesh} castShadow receiveShadow>
        <planeGeometry args={[W, H, SEG, 1]} />
        <meshStandardMaterial map={frontTex} side={THREE.FrontSide} roughness={isCover ? 0.7 : 0.92} />
      </mesh>
      <mesh ref={backMesh} castShadow receiveShadow>
        <planeGeometry args={[W, H, 1, 1]} />
        <meshStandardMaterial map={backTex} side={THREE.BackSide} roughness={0.92} />
      </mesh>
    </group>
  );
}
