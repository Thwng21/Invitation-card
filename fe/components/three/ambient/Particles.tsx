"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { petalGeometry, rng } from "./geometry";

export type ParticleKind = "none" | "petals" | "confetti" | "snow" | "sparkles" | "fireflies";

/**
 * One instanced draw call for the whole particle layer. Particles live in a
 * box around the camera and wrap, so the effect follows the reader down the
 * page at no extra cost.
 */
export function Particles({ kind, colors, density, reduced }: { kind: ParticleKind; colors: string[]; density: number; reduced: boolean }) {
  const count = kind === "none" ? 0 : Math.round((reduced ? 0.3 : 1) * (kind === "snow" || kind === "sparkles" ? 80 : kind === "petals" ? 34 : 55) * (0.3 + density));
  const mesh = useRef<THREE.InstancedMesh>(null);
  const { viewport, camera } = useThree();

  const geo = useMemo(() => {
    switch (kind) {
      case "petals":
        return petalGeometry({ length: 0.09, width: 0.075, cup: 0.018, tipCurl: 0.012 });
      case "confetti":
        return new THREE.PlaneGeometry(0.07, 0.12);
      case "snow":
        return new THREE.IcosahedronGeometry(0.035, 1);
      case "sparkles":
        return new THREE.OctahedronGeometry(0.035, 0);
      case "fireflies":
        return new THREE.SphereGeometry(0.03, 8, 8);
      default:
        return new THREE.PlaneGeometry(0.01, 0.01);
    }
  }, [kind]);

  const mat = useMemo(() => {
    const glow = kind === "sparkles" || kind === "fireflies";
    return glow
      ? new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      : new THREE.MeshPhysicalMaterial({
          roughness: 0.55,
          sheen: kind === "petals" ? 1 : 0,
          sheenColor: new THREE.Color("#ffffff"),
          side: THREE.DoubleSide,
          metalness: kind === "confetti" ? 0.3 : 0,
          // a little self-light keeps pale petals and snow from turning grey
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: kind === "petals" || kind === "snow" ? 0.35 : 0.1,
          transparent: true,
          opacity: kind === "petals" ? 0.92 : 1,
        });
  }, [kind]);

  const seeds = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: count }, () => ({
      x: r(), y: r(), z: r(),
      speed: 0.15 + r() * 0.35,
      sway: 0.2 + r() * 0.6,
      phase: r() * Math.PI * 2,
      spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2.5),
      scale: 0.6 + r() * 0.9,
    }));
  }, [count]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) m.setColorAt(i, c.set(colors[i % colors.length] ?? "#ffffff"));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [colors, count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime * (reduced ? 0.3 : 1);
    const w = viewport.width * 1.3;
    const h = viewport.height * 1.4;
    const rising = kind === "fireflies";
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const fall = (s.y * h + t * s.speed * (rising ? -0.25 : 1)) % h;
      const y = camera.position.y + h / 2 - (fall < 0 ? fall + h : fall);
      const x = (s.x - 0.5) * w + Math.sin(t * s.sway + s.phase) * 0.35;
      const z = (s.z - 0.5) * 3 - 0.5;
      dummy.position.set(x, y, z);
      dummy.rotation.set(s.spin.x * t, s.spin.y * t, s.spin.z * t);
      const twinkle = kind === "sparkles" ? 0.5 + 0.5 * Math.sin(t * 3 + s.phase) : kind === "fireflies" ? 0.6 + 0.4 * Math.sin(t * 1.7 + s.phase) : 1;
      dummy.scale.setScalar(s.scale * twinkle);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  if (!count) return null;
  return <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} />;
}
