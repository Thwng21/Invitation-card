import * as THREE from "three";

/**
 * Procedural paper textures: a fibrous roughness/bump map so surfaces catch
 * light like real stock, and printable card faces drawn on a 2D canvas.
 */

export function paperGrainTexture(size = 512, seed = 1): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < size * size; i++) {
    const v = 200 + rand() * 40;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // fibres
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = rand() > 0.5 ? "#000" : "#fff";
    ctx.lineWidth = 0.6;
    const x = rand() * size, y = rand() * size, a = rand() * Math.PI, l = 4 + rand() * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function linerTexture(colors: { base: string; line: string; accent: string }, size = 512): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = colors.base;
  ctx.fillRect(0, 0, size, size);
  const step = size / 16;
  for (let y = 0; y < size + step; y += step) {
    for (let x = 0; x < size + step; x += step) {
      const ox = (y / step) % 2 ? step / 2 : 0;
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + ox, y, step * 0.42, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(x + ox, y - step * 0.42, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  return t;
}

export type CardFaceSpec = {
  paper: string;
  ink: string;
  accent: string;
  eyebrow: string;
  names: [string, string];
  date: string;
  place: string;
  /** Serialized SVG markup of an ornament to stamp at the top. */
  ornamentSvg?: string;
};

function cssFontFamily(variable: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

/** Draw a portrait invitation face (ratio 105×148) onto a canvas texture. */
export async function cardFaceTexture(spec: CardFaceSpec, width = 1050): Promise<THREE.CanvasTexture> {
  const height = Math.round(width * (148 / 105));
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d")!;
  await document.fonts.ready;
  const display = cssFontFamily("--font-fraunces", "Georgia");
  const serif = cssFontFamily("--font-cormorant", "Georgia");
  const sans = cssFontFamily("--font-be-vietnam", "sans-serif");

  ctx.fillStyle = spec.paper;
  ctx.fillRect(0, 0, width, height);

  const u = width / 105; // 1 mm
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 0.45 * u;
  ctx.strokeRect(6 * u, 6 * u, 93 * u, 136 * u);
  ctx.lineWidth = 0.2 * u;
  ctx.strokeRect(8 * u, 8 * u, 89 * u, 132 * u);

  if (spec.ornamentSvg) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(spec.ornamentSvg);
    const ok = await img.decode().then(() => true, () => false);
    if (ok && img.naturalWidth > 0) {
      const w = 34 * u, h = w * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, (width - w) / 2, 16 * u, w, h);
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = spec.ink;
  ctx.font = `500 ${2.6 * u}px ${sans}`;
  ctx.letterSpacing = `${0.9 * u}px`;
  ctx.fillText(spec.eyebrow.toUpperCase(), width / 2, 58 * u);
  ctx.letterSpacing = "0px";

  ctx.font = `italic 300 ${13 * u}px ${display}`;
  ctx.fillText(spec.names[0], width / 2, 76 * u);
  ctx.fillStyle = spec.accent;
  ctx.font = `italic 400 ${8 * u}px ${serif}`;
  ctx.fillText("&", width / 2, 87 * u);
  ctx.fillStyle = spec.ink;
  ctx.font = `italic 300 ${13 * u}px ${display}`;
  ctx.fillText(spec.names[1], width / 2, 101 * u);

  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 0.25 * u;
  ctx.beginPath();
  ctx.moveTo(38 * u, 110 * u);
  ctx.lineTo(67 * u, 110 * u);
  ctx.stroke();

  ctx.font = `400 ${3.4 * u}px ${sans}`;
  ctx.fillText(spec.date, width / 2, 119 * u);
  ctx.font = `italic 400 ${4.2 * u}px ${serif}`;
  ctx.fillStyle = spec.accent;
  ctx.fillText(spec.place, width / 2, 127 * u);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Detect whether WebGL is usable and the device is not very low-end. */
export function canRender3D(): boolean {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    if (!gl) return false;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (mem !== undefined && mem < 2) return false;
    return true;
  } catch {
    return false;
  }
}
