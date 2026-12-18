"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Experience3D } from "@/lib/domain/experience.schema";
import { rng } from "./geometry";
import { Balloon, Calla, Flower, Lantern, SatinRibbon, Streamer, Trinket } from "./Ornaments";
import { Particles } from "./Particles";

export type Ambient = NonNullable<Experience3D["ambient"]>;

/**
 * A fixed, transparent WebGL layer behind the invitation. The camera travels
 * down a column of sculpted ornaments in step with the page scroll, so
 * flowers, ribbons and lanterns drift past the text with real depth.
 */
export function AmbientWorld({ ambient, active = true }: { ambient: Ambient; active?: boolean }) {
  const [dpr, setDpr] = useState(1.5);
  const [pages, setPages] = useState(6);
  const reduced = useReducedMotion();

  useEffect(() => {
    const measure = () => setPages(Math.max(1, document.documentElement.scrollHeight / window.innerHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0">
      <Canvas
        dpr={dpr}
        frameloop={active ? "always" : "never"}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 7], fov: 35, near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.75)} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 5, 6]} intensity={1.5} color="#fff6e8" />
        <directionalLight position={[-4, -2, 3]} intensity={0.45} color="#dfe8ff" />
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={2.2} position={[0, 4, 4]} scale={[8, 3, 1]} />
          <Lightformer intensity={1.2} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#fff1dc" />
          <Lightformer intensity={0.9} position={[5, -1, 2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#e6eeff" />
        </Environment>
        <Rig pages={pages} reduced={reduced}>
          <Layout ambient={ambient} pages={pages} />
        </Rig>
        <Particles kind={ambient.particles} colors={ambient.particleColors} density={ambient.density} reduced={reduced} />
      </Canvas>
    </div>
  );
}

/** Moves the camera with the page scroll (smoothed) and the pointer (tilt). */
function Rig({ pages, reduced, children }: { pages: number; reduced: boolean; children: React.ReactNode }) {
  const { camera, viewport, pointer } = useThree();
  const target = useRef(0);
  useFrame((_, dt) => {
    const vh = viewport.getCurrentViewport(camera, [0, 0, 0]).height;
    const progress = window.scrollY / window.innerHeight; // in screens
    target.current = -progress * vh * 0.92; // slightly slower than the text: depth
    const k = 1 - Math.pow(0.0015, dt);
    camera.position.y += (target.current - camera.position.y) * k;
    if (!reduced) {
      camera.position.x += (pointer.x * 0.25 - camera.position.x) * k * 0.5;
      camera.lookAt(camera.position.x * 0.5, camera.position.y, 0);
    }
  });
  void pages;
  return <>{children}</>;
}

/** Places the motif's ornaments down the page, alternating sides. */
function Layout({ ambient: a, pages }: { ambient: Ambient; pages: number }) {
  const { viewport, camera } = useThree();
  const vp = viewport.getCurrentViewport(camera, [0, 0, 0]);
  const vh = vp.height;
  const edge = vp.width / 2;
  const narrow = vp.width < vh * 0.7;
  const s = narrow ? 0.85 : 1.25; // ornament scale
  const slots = Math.max(3, Math.ceil(pages / 1.1));
  const r = useMemo(() => rng(a.motif.length * 97 + a.sky[0].charCodeAt(2)), [a.motif, a.sky]);
  const pal = a.palette.length ? a.palette : [a.ribbonColor ?? a.flowerColor];

  const items = useMemo(() => {
    const out: React.ReactNode[] = [];
    for (let i = 0; i < slots; i++) {
      const y = -(i * 1.1 + 0.35) * vh;
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (edge - (narrow ? 0.15 : 0.55) * s);
      const jitter = (r() - 0.5) * 0.4 * vh;
      const key = `${a.motif}-${i}`;
      const flower = (fx: number, fy: number, rot: number, sc = s) =>
        a.flower === "calla" ? (
          <Calla key={`${key}-f${fx}`} color={a.flowerColor} accent={a.flowerAccent} stem={a.stemColor} scale={sc * 0.95} position={[fx, fy, 0.3]} rotation={[0.25, side * -0.5, side * rot]} />
        ) : a.flower !== "none" ? (
          <Flower key={`${key}-f${fx}`} kind={a.flower} color={a.flowerColor} accent={a.flowerAccent} stem={a.stemColor} scale={sc * (a.flower === "blossom" ? 0.7 : 0.85)} position={[fx, fy, 0.3]} rotation={[0.6, side * 0.4, side * rot]} />
        ) : null;

      switch (a.motif) {
        case "satin-ribbon":
          if (i % 2 === 1) out.push(<SatinRibbon key={key} color={a.ribbonColor ?? pal[0]} y={y + jitter * 0.3} width={narrow ? 0.32 : 0.42} seed={i + 3} span={vp.width} />);
          else out.push(flower(x, y + jitter, 0.35) ?? <Trinket key={key} kind="ring" color={a.ribbonColor ?? "#c9a45c"} position={[x * 0.9, y, 0]} scale={s} seed={i} />);
          break;
        case "floral":
          out.push(flower(x, y + jitter, 0.3));
          if (i % 3 === 2 && a.ribbonColor) out.push(<SatinRibbon key={`${key}-r`} color={a.ribbonColor} y={y - 0.55 * vh} width={narrow ? 0.28 : 0.36} seed={i + 11} span={vp.width} />);
          else if (i % 2 === 0) out.push(flower(-x * 1.02, y - 0.45 * vh, -0.4, s * 0.75));
          break;
        case "lanterns":
          out.push(<Lantern key={key} color={pal[0]} trim={pal[1] ?? "#d4a537"} position={[x, y + 0.2 * vh, -0.2]} scale={s * 0.75} seed={i} />);
          out.push(<Lantern key={`${key}-b`} color={pal[0]} trim={pal[1] ?? "#d4a537"} position={[x - side * 0.55 * s, y + 0.32 * vh, -0.8]} scale={s * 0.55} seed={i + 5} />);
          if (a.flower !== "none" && i % 2 === 1) out.push(flower(-x, y - 0.3 * vh, 0.5, s * 0.8));
          break;
        case "balloons":
          for (let k = 0; k < 3; k++) out.push(<Balloon key={`${key}-${k}`} color={pal[(i + k) % pal.length]} seed={i * 3 + k} position={[x - side * k * 0.35 * s, y + (k - 1) * 0.28 * s + jitter * 0.3, -k * 0.4]} scale={s * (0.62 - k * 0.07)} />);
          break;
        case "starlight":
          out.push(<Trinket key={key} kind={i % 3 === 0 ? "ring" : "star"} color={pal[i % pal.length]} seed={i} position={[x, y + jitter, 0]} scale={s * 0.8} />);
          out.push(<Trinket key={`${key}-b`} kind="bauble" color={pal[(i + 1) % pal.length]} seed={i + 9} position={[-x * 0.95, y - 0.5 * vh, -0.6]} scale={s * 0.45} />);
          if (a.ribbonColor && i % 3 === 1) out.push(<SatinRibbon key={`${key}-r`} color={a.ribbonColor} y={y - 0.2 * vh} width={0.18} seed={i + 21} span={vp.width} />);
          break;
        case "winter":
          out.push(<Trinket key={key} kind="bauble" color={pal[i % pal.length]} seed={i} position={[x, y + jitter, 0]} scale={s * 0.7} />);
          out.push(<Trinket key={`${key}-s`} kind="star" color={pal[pal.length - 1]} seed={i + 4} position={[-x, y - 0.55 * vh, -0.4]} scale={s * 0.55} />);
          if (i % 2 === 1 && a.ribbonColor) out.push(<SatinRibbon key={`${key}-r`} color={a.ribbonColor} y={y - 0.25 * vh} width={0.3} seed={i + 2} span={vp.width} />);
          break;
        case "confetti": {
          const pts = Array.from({ length: 7 }, (_, k) => new THREE.Vector3(x - side * k * 0.18, y + 0.6 - k * 0.22, Math.sin(k * 1.7) * 0.4));
          out.push(<Streamer key={key} color={pal[i % pal.length]} points={pts} width={0.05} />);
          out.push(<Trinket key={`${key}-s`} kind="star" color={pal[(i + 1) % pal.length]} seed={i} position={[-x, y - 0.4 * vh, -0.3]} scale={s * 0.5} />);
          break;
        }
        default:
          if (i % 2 === 0) out.push(<SatinRibbon key={key} color={a.ribbonColor ?? "#d9cbb5"} y={y} width={0.12} seed={i + 1} span={vp.width} />);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, slots, vh, edge, narrow]);

  return <group>{items}</group>;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}
