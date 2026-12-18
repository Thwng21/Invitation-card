"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { cardFaceTexture, linerTexture, paperGrainTexture, type CardFaceSpec } from "./paper";

export type EnvelopeLook = {
  envelope: string;
  liner: { base: string; line: string; accent: string };
  seal: string;
  cardPaper: string;
  /** Drawn card face, used when no rendered artwork is given (homepage hero). */
  card?: CardFaceSpec;
  /** Rendered artwork of a real design (PNG data URL), used as the card face. */
  cardImage?: string;
  /** Card width / height; defaults to A6 portrait. */
  cardAspect?: number;
};

function cardSize(aspect = 105 / 148): [number, number] {
  if (aspect >= 1) return [CARD_W, CARD_W / aspect];
  const h = Math.min(CARD_H, 1.08 / aspect);
  return [h * aspect, h];
}

function imageTexture(src: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const t = new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      resolve(t);
    };
    img.onerror = reject;
    img.src = src;
  });
}

const CARD_W = 1.05, CARD_H = 1.48, CARD_T = 0.012;
const ENV_W = 1.16, ENV_H = 1.6;
const FLAP_H = 0.78;
const FLAP_OPEN = -Math.PI * 1.04;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/**
 * A physically-proportioned envelope with a printed card. `progress` (0→1)
 * opens the flap (0–0.45) then draws the card out (0.4–1). The pointer adds a
 * gentle, damped parallax tilt.
 */
export function EnvelopeScene({ progress, look, className, label = "Phong bì thiệp mời 3D — cuộn trang để mở" }: { progress: MutableRefObject<number>; look: EnvelopeLook; className?: string; label?: string }) {
  const [dpr, setDpr] = useState(1.6);
  return (
    <Canvas
      className={className}
      shadows
      dpr={[1, dpr]}
      camera={{ position: [0, 0.25, 5.4], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false }}
      aria-label={label}
      role="img"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.6)} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[2.4, 3.6, 3.2]} intensity={2.1} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-2.5, 2.5, 2.5, -2.5, 0.1, 12]} />
      </directionalLight>
      <directionalLight position={[-3, 1, 2]} intensity={0.45} color="#ffe9cc" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[2, 3, 4]} scale={[4, 2, 1]} color="#fff4e2" />
        <Lightformer form="rect" intensity={0.8} position={[-4, 1, 2]} scale={[3, 3, 1]} color="#e9e2ff" />
        <Lightformer form="ring" intensity={1.4} position={[0, 4, -2]} scale={2} color="#ffffff" />
      </Environment>
      <FitCamera />
      <Envelope progress={progress} look={look} />
      <ContactShadows position={[0, -1.45, 0]} opacity={0.35} scale={6} blur={2.6} far={3} color="#3a2a1a" />
    </Canvas>
  );
}

/** Pulls the camera back on narrow (portrait phone) screens so the envelope fits. */
function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    cam.position.z = Math.max(5.4, 0.8 / (half * aspect));
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function Envelope({ progress, look }: { progress: MutableRefObject<number>; look: EnvelopeLook }) {
  const root = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const card = useRef<THREE.Group>(null);
  const envelopeBody = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [face, setFace] = useState<THREE.Texture | null>(null);
  const [cw, ch] = cardSize(look.cardAspect);

  const grain = useMemo(() => paperGrainTexture(512, 3), []);
  const liner = useMemo(() => linerTexture(look.liner), [look.liner]);

  useEffect(() => {
    let alive = true;
    const load = look.cardImage ? imageTexture(look.cardImage) : look.card ? cardFaceTexture(look.card) : null;
    load?.then((t) => alive && setFace(t)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [look.card, look.cardImage]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const paperMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: look.envelope, roughness: 0.82, roughnessMap: grain, bumpMap: grain, bumpScale: 0.6, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color("#ffffff") }),
    [look.envelope, grain],
  );
  const linerMat = useMemo(() => new THREE.MeshStandardMaterial({ map: liner, roughness: 0.7, side: THREE.BackSide }), [liner]);
  const linerFront = useMemo(() => new THREE.MeshStandardMaterial({ map: liner, roughness: 0.7 }), [liner]);
  const cardEdge = useMemo(() => new THREE.MeshStandardMaterial({ color: look.cardPaper, roughness: 0.9, bumpMap: grain, bumpScale: 0.3 }), [look.cardPaper, grain]);
  const cardFront = useMemo(() => new THREE.MeshPhysicalMaterial({ map: face, color: face ? "#ffffff" : look.cardPaper, roughness: 0.78, bumpMap: grain, bumpScale: 0.25, sheen: 0.25 }), [face, look.cardPaper, grain]);
  const sealMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: look.seal, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 }), [look.seal]);

  const pocketGeo = useMemo(() => {
    const s = new THREE.Shape();
    const w = ENV_W / 2, h = ENV_H / 2;
    s.moveTo(-w, -h);
    s.lineTo(w, -h);
    s.lineTo(w, h * 0.62);
    s.quadraticCurveTo(w * 0.2, h * 0.05, 0, -h * 0.02);
    s.quadraticCurveTo(-w * 0.2, h * 0.05, -w, h * 0.62);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
  }, []);

  const flapGeo = useMemo(() => {
    const s = new THREE.Shape();
    const w = ENV_W / 2;
    s.moveTo(-w, 0);
    s.lineTo(w, 0);
    s.quadraticCurveTo(w * 0.25, -FLAP_H * 0.75, 0, -FLAP_H);
    s.quadraticCurveTo(-w * 0.25, -FLAP_H * 0.75, -w, 0);
    return new THREE.ShapeGeometry(s, 24);
  }, []);

  useFrame((_, dt) => {
    const p = progress.current;
    const open = ease(clamp01(p / 0.45));
    const rise = ease(clamp01((p - 0.4) / 0.6));

    if (flap.current) flap.current.rotation.x = THREE.MathUtils.damp(flap.current.rotation.x, FLAP_OPEN * open, 6, dt);
    if (card.current) {
      card.current.position.y = THREE.MathUtils.damp(card.current.position.y, rise * 1.08, 5, dt);
      card.current.position.z = THREE.MathUtils.damp(card.current.position.z, 0.012 + rise * 0.28, 5, dt);
      card.current.rotation.x = THREE.MathUtils.damp(card.current.rotation.x, -rise * 0.12, 5, dt);
      card.current.rotation.z = THREE.MathUtils.damp(card.current.rotation.z, rise * -0.03, 5, dt);
    }
    if (envelopeBody.current) envelopeBody.current.position.y = THREE.MathUtils.damp(envelopeBody.current.position.y, -rise * 0.62, 5, dt);
    if (root.current) {
      const t = performance.now() / 1000;
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, 0.32 - rise * 0.22 + pointer.current.x * 0.18, 3, dt);
      root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, -0.14 + pointer.current.y * 0.1 + Math.sin(t * 0.6) * 0.015, 3, dt);
      root.current.position.y = THREE.MathUtils.damp(root.current.position.y, -0.1 - rise * 0.2 + Math.sin(t * 0.8) * 0.02, 3, dt);
    }
  });

  return (
    <group ref={root} rotation={[-0.14, 0.32, 0.04]}>
      <group ref={envelopeBody}>
        {/* back panel: paper outside, patterned liner inside */}
        <mesh castShadow receiveShadow material={[paperMat, paperMat, paperMat, paperMat, linerFront, paperMat]}>
          <boxGeometry args={[ENV_W, ENV_H, 0.006]} />
        </mesh>

        {/* card */}
        <group ref={card} position={[0, 0, CARD_T]}>
          <mesh castShadow receiveShadow material={[cardEdge, cardEdge, cardEdge, cardEdge, cardFront, cardEdge]}>
            <boxGeometry args={[cw, ch, CARD_T]} />
          </mesh>
        </group>

        {/* front pocket */}
        <mesh geometry={pocketGeo} material={paperMat} position={[0, 0, 0.024]} castShadow receiveShadow />

        {/* flap, hinged on the top edge */}
        <group ref={flap} position={[0, ENV_H / 2, 0.031]}>
          <mesh geometry={flapGeo} material={paperMat} castShadow />
          <mesh geometry={flapGeo} material={linerMat} />
          <group position={[0, -FLAP_H + 0.13, 0.012]}>
            <mesh material={sealMat} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.115, 0.122, 0.028, 48]} />
            </mesh>
            <mesh material={sealMat} position={[0, 0, 0.016]}>
              <torusGeometry args={[0.072, 0.009, 12, 48]} />
            </mesh>
            <mesh material={sealMat} position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.01, 24]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
