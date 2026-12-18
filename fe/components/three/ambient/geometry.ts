import * as THREE from "three";

/**
 * Procedural geometry for the invitation's 3D world. Everything is generated
 * at runtime (no downloaded models), so it stays light and recolourable.
 */

/** A flat satin ribbon swept along a curve, twisting as it travels. */
export function ribbonGeometry(curve: THREE.Curve<THREE.Vector3>, width: number, twists: number, segments = 320): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const frames = curve.computeFrenetFrames(segments, false);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    const a = t * Math.PI * 2 * twists;
    // rotate the cross-section around the tangent to make the ribbon twist
    const dir = n.clone().multiplyScalar(Math.cos(a)).add(b.clone().multiplyScalar(Math.sin(a)));
    // taper the very ends so the ribbon looks cut, not sliced
    const w = width * (0.6 + 0.4 * Math.min(1, Math.min(t, 1 - t) * 12));
    const l = p.clone().addScaledVector(dir, w / 2);
    const r = p.clone().addScaledVector(dir, -w / 2);
    pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    uv.push(t, 0, t, 1);
    if (i < segments) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Generic parametric surface: f(u, v) → point, u,v ∈ [0,1]. */
export function parametric(f: (u: number, v: number, out: THREE.Vector3) => void, slicesU: number, slicesV: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= slicesV; j++) {
    for (let i = 0; i <= slicesU; i++) {
      f(i / slicesU, j / slicesV, p);
      pos.push(p.x, p.y, p.z);
      uv.push(i / slicesU, j / slicesV);
    }
  }
  const row = slicesU + 1;
  for (let j = 0; j < slicesV; j++) {
    for (let i = 0; i < slicesU; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Calla lily spathe: a sheet rolled into a funnel whose rim flares open and
 * curls back at the tip. v runs base → lip, u across the sheet.
 */
export function callaSpathe(): THREE.BufferGeometry {
  return parametric(
    (u, v, out) => {
      const span = Math.PI * (1.25 + 0.75 * v); // more open towards the lip
      const theta = (u - 0.5) * span;
      const flare = 0.035 + 0.32 * Math.pow(v, 1.7);
      // the front lip curls outward and the back rises into a pointed tip
      const back = Math.cos(theta) * 0.5 + 0.5;
      const height = v * 1.05 + Math.pow(v, 3) * back * 0.55;
      const curl = Math.pow(Math.max(0, v - 0.55), 2) * (1 - back) * 1.6;
      const r = flare + curl * 0.35;
      out.set(Math.sin(theta) * r, height - curl * 0.5, Math.cos(theta) * r * 0.82 + curl * 0.25);
    },
    40,
    48,
  );
}

/** A cupped petal (rose, peony, lotus, blossom): u across, v base → tip. */
export function petalGeometry(o: { length: number; width: number; cup: number; tipCurl: number; pointed?: boolean }): THREE.BufferGeometry {
  return parametric(
    (u, v, out) => {
      const x = (u - 0.5) * 2;
      const shape = o.pointed ? Math.sin(Math.PI * Math.min(1, v * 1.1)) * (1 - v * 0.35) : Math.sin(Math.PI * Math.pow(v, 0.7)) ** 0.8;
      const w = o.width * shape * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.4) * 0.15));
      const px = x * w * 0.5;
      const cup = o.cup * (1 - x * x) * Math.sin(Math.PI * v * 0.9);
      const curl = o.tipCurl * Math.pow(v, 3);
      out.set(px, v * o.length - curl * 0.3, cup - curl);
    },
    14,
    18,
  );
}

/** A Chinese/Vietnamese lantern body as a lathe with ribs. */
export function lanternGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = (t - 0.5) * 1.1;
    const r = 0.12 + 0.42 * Math.sin(Math.PI * t) ** 0.85;
    pts.push(new THREE.Vector2(r, y));
  }
  const g = new THREE.LatheGeometry(pts, 48);
  // pinch radially to make soft ribs
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 - 0.045 * Math.pow(Math.abs(Math.cos(a * 6)), 6);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Balloon: slightly teardrop sphere with a knot. */
export function balloonGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const a = Math.PI * t;
    const r = Math.sin(a) * (0.5 - 0.08 * t);
    const y = -Math.cos(a) * 0.6 - 0.1 * t * t;
    pts.push(new THREE.Vector2(Math.max(0.0001, r), y));
  }
  pts.unshift(new THREE.Vector2(0.0001, -0.78));
  pts.splice(1, 0, new THREE.Vector2(0.05, -0.74));
  return new THREE.LatheGeometry(pts, 48);
}

/** Five-pointed star with bevelled depth. */
export function starGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.21;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3 });
  g.center();
  return g;
}

/** Deterministic pseudo-random so layouts are stable across reloads. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}
