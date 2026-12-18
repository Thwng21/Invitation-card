"use client";

import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { balloonGeometry, callaSpathe, lanternGeometry, petalGeometry, ribbonGeometry, rng, starGeometry } from "./geometry";

/** Satin: soft sheen with a clear highlight, like the real fabric. */
export function satin(color: string) {
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    metalness: 0.05,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.55),
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
  });
  // gentle wave travelling along the ribbon
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    m.userData.shader = shader;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y += sin(transformed.x * 1.6 + uTime * 0.9) * 0.06;\ntransformed.z += cos(transformed.x * 1.1 + uTime * 0.7) * 0.05;");
  };
  return m;
}

function useWaveTime(materials: THREE.Material[]) {
  useFrame(({ clock }) => {
    for (const m of materials) {
      const s = (m.userData as { shader?: { uniforms: { uTime: { value: number } } } }).shader;
      if (s) s.uniforms.uTime.value = clock.elapsedTime;
    }
  });
}

/** A satin ribbon sweeping across the screen with loops and twists. */
export function SatinRibbon({ color, y, width, seed, span }: { color: string; y: number; width: number; seed: number; span: number }) {
  const r = rng(seed);
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push(new THREE.Vector3((t - 0.5) * span * 1.4, Math.sin(t * Math.PI * (1.5 + r())) * 0.55 + (r() - 0.5) * 0.4, Math.cos(t * Math.PI * 2 + r() * 3) * 0.6));
    }
    return ribbonGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5), width, 2.5 + r() * 1.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [span, width, seed]);
  const mat = useMemo(() => satin(color), [color]);
  useWaveTime([mat]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.x = Math.sin(clock.elapsedTime * 0.25 + seed) * 0.12;
  });
  return <mesh ref={ref} geometry={geo} material={mat} position={[0, y, -0.4]} rotation={[0, 0, (r() - 0.5) * 0.35]} castShadow />;
}

/** Thin flowing stems / streamers (also used as confetti streamers). */
export function Streamer({ color, points, width = 0.035 }: { color: string; points: THREE.Vector3[]; width?: number }) {
  const geo = useMemo(() => ribbonGeometry(new THREE.CatmullRomCurve3(points), width, 0.5, 160), [points, width]);
  const mat = useMemo(() => satin(color), [color]);
  useWaveTime([mat]);
  return <mesh geometry={geo} material={mat} />;
}

function petalMaterial(color: string, accent: string, translucent = true) {
  return new THREE.MeshPhysicalMaterial({
    color,
    // petals glow faintly from within, like real petals against light
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.22,
    roughness: 0.5,
    sheen: 1,
    sheenColor: new THREE.Color(accent),
    sheenRoughness: 0.6,
    transmission: translucent ? 0.18 : 0,
    thickness: 0.25,
    side: THREE.DoubleSide,
  });
}

function stemMaterial(color: string) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
}

function Stem({ color, from, to, bend = 0.4, radius = 0.028 }: { color: string; from: THREE.Vector3; to: THREE.Vector3; bend?: number; radius?: number }) {
  const geo = useMemo(() => {
    const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(bend, 0, 0.1));
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 40, radius, 8, false);
  }, [from, to, bend, radius]);
  const mat = useMemo(() => stemMaterial(color), [color]);
  return <mesh geometry={geo} material={mat} />;
}

/** Calla lily with its yellow spadix and a long curving stem. */
export function Calla({ color, accent, stem, scale = 1, ...props }: { color: string; accent: string; stem: string; scale?: number } & ThreeElements["group"]) {
  const spathe = useMemo(() => callaSpathe(), []);
  const mats = useMemo(() => ({ petal: petalMaterial(color, "#ffffff"), spadix: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.85 }) }), [color, accent]);
  return (
    <group scale={scale} {...props}>
      <mesh geometry={spathe} material={mats.petal} castShadow />
      <mesh position={[0, 0.32, 0.05]} rotation={[0.18, 0, 0]} material={mats.spadix}>
        <capsuleGeometry args={[0.032, 0.36, 6, 12]} />
      </mesh>
      <Stem color={stem} from={new THREE.Vector3(0, 0.02, 0)} to={new THREE.Vector3(0.35, -2.6, -0.3)} bend={-0.5} />
    </group>
  );
}

/** Rose, peony, lotus or blossom built from individually shaped petals. */
export function Flower({ kind, color, accent, stem, scale = 1, withStem = true, ...props }: { kind: "rose" | "peony" | "lotus" | "blossom"; color: string; accent: string; stem: string; scale?: number; withStem?: boolean } & ThreeElements["group"]) {
  const petals = useMemo(() => {
    const out: { geo: THREE.BufferGeometry; rot: [number, number, number]; pos: [number, number, number] }[] = [];
    if (kind === "rose" || kind === "peony") {
      const n = kind === "rose" ? 26 : 34;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const geo = petalGeometry({ length: 0.22 + 0.28 * t, width: 0.22 + (kind === "peony" ? 0.4 : 0.26) * t, cup: 0.08 + 0.06 * t, tipCurl: 0.02 + 0.1 * t * t });
        const a = i * 2.39996;
        const open = 0.15 + t * (kind === "peony" ? 1.25 : 1.05);
        out.push({ geo, rot: [-open, a, 0], pos: [Math.sin(a) * 0.02 * t, -0.02 * t, Math.cos(a) * 0.02 * t] });
      }
    } else if (kind === "lotus") {
      [8, 8, 6].forEach((count, ring) => {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + ring * 0.35;
          out.push({ geo: petalGeometry({ length: 0.62 - ring * 0.12, width: 0.3 - ring * 0.04, cup: 0.12, tipCurl: -0.06, pointed: true }), rot: [-(1.15 - ring * 0.35), a, 0], pos: [0, ring * 0.03, 0] });
        }
      });
    } else {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        out.push({ geo: petalGeometry({ length: 0.34, width: 0.36, cup: 0.05, tipCurl: 0.02 }), rot: [-1.35, a, 0], pos: [0, 0, 0] });
      }
    }
    return out;
  }, [kind]);
  const mats = useMemo(() => ({ petal: petalMaterial(color, accent), center: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7 }) }), [color, accent]);
  const stamens = kind === "blossom" || kind === "lotus";
  return (
    <group scale={scale} {...props}>
      {petals.map((p, i) => (
        <group key={i} rotation={[0, p.rot[1], 0]} position={p.pos}>
          <mesh geometry={p.geo} material={mats.petal} rotation={[p.rot[0], 0, 0]} castShadow />
        </group>
      ))}
      {stamens
        ? Array.from({ length: 14 }, (_, i) => {
            const a = i * 2.4;
            const r = 0.04 + (i % 3) * 0.02;
            return (
              <mesh key={i} position={[Math.cos(a) * r, 0.08 + (i % 2) * 0.02, Math.sin(a) * r]} material={mats.center}>
                <sphereGeometry args={[0.016, 8, 8]} />
              </mesh>
            );
          })
        : null}
      {withStem ? <Stem color={stem} from={new THREE.Vector3(0, -0.02, 0)} to={new THREE.Vector3(-0.2, -2.2, -0.3)} bend={0.4} radius={0.024} /> : null}
      {withStem ? <Leaf color={stem} position={[-0.08, -0.9, 0]} rotation={[0.3, 0.6, 1.1]} /> : null}
    </group>
  );
}

export function Leaf({ color, ...props }: { color: string } & ThreeElements["group"]) {
  const geo = useMemo(() => petalGeometry({ length: 0.7, width: 0.28, cup: 0.04, tipCurl: -0.05, pointed: true }), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color("#ffffff"), side: THREE.DoubleSide }), [color]);
  return (
    <group {...props}>
      <mesh geometry={geo} material={mat} />
    </group>
  );
}

/** Hanging lantern with a warm inner glow and a tassel; sways on its string. */
export function Lantern({ color, trim, seed = 1, ...props }: { color: string; trim: string; seed?: number } & ThreeElements["group"]) {
  const body = useMemo(() => lanternGeometry(), []);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, emissive: new THREE.Color(color).lerp(new THREE.Color("#ffb347"), 0.4), emissiveIntensity: 0.55, sheen: 0.6, sheenColor: new THREE.Color("#ffd27a") }),
      trim: new THREE.MeshStandardMaterial({ color: trim, metalness: 0.8, roughness: 0.3 }),
    }),
    [color, trim],
  );
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + seed) * 0.06;
  });
  return (
    <group {...props}>
      <group ref={ref}>
        <mesh position={[0, 1.6, 0]} material={mats.trim}>
          <cylinderGeometry args={[0.006, 0.006, 2.4, 4]} />
        </mesh>
        <mesh geometry={body} material={mats.body} />
        <mesh position={[0, 0.58, 0]} material={mats.trim}>
          <cylinderGeometry args={[0.16, 0.2, 0.08, 24]} />
        </mesh>
        <mesh position={[0, -0.58, 0]} material={mats.trim}>
          <cylinderGeometry args={[0.2, 0.16, 0.08, 24]} />
        </mesh>
        <mesh position={[0, -0.85, 0]} material={mats.body}>
          <cylinderGeometry args={[0.015, 0.06, 0.45, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/** Glossy balloon with a string. */
export function Balloon({ color, seed = 1, ...props }: { color: string; seed?: number } & ThreeElements["group"]) {
  const geo = useMemo(() => balloonGeometry(), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3 }), [color]);
  const str = useMemo(() => {
    const pts = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(Math.sin(i * 0.9 + seed) * 0.05, -0.8 - i * 0.18, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 4);
  }, [seed]);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.6 + seed) * 0.08;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.4 + seed * 2) * 0.08;
  });
  return (
    <group {...props}>
      <group ref={ref}>
        <mesh geometry={geo} material={mat} castShadow />
        <mesh geometry={str}>
          <meshStandardMaterial color="#d8d2c8" />
        </mesh>
      </group>
    </group>
  );
}

/** Gold star / bauble that turns slowly. */
export function Trinket({ kind, color, seed = 1, ...props }: { kind: "star" | "bauble" | "ring"; color: string; seed?: number } & ThreeElements["group"]) {
  const geo = useMemo(() => (kind === "star" ? starGeometry() : kind === "ring" ? new THREE.TorusGeometry(0.32, 0.05, 24, 64) : new THREE.SphereGeometry(0.3, 40, 40)), [kind]);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color, metalness: 0.9, roughness: 0.18, clearcoat: 1 }), [color]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 0.4 + seed;
    ref.current.rotation.x = Math.sin(clock.elapsedTime * 0.3 + seed) * 0.3;
  });
  return (
    <group {...props}>
      <mesh ref={ref} geometry={geo} material={mat} />
    </group>
  );
}
