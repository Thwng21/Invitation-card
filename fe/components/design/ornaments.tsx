import type { ReactNode } from "react";

/**
 * Ornament library — the platform's own decorative art.
 *
 * Every ornament is vector, drawn in code (many procedurally, so geometry is
 * exact), and exposes colour *slots* — `ink` (line work), `accent` (details),
 * `fill` (soft areas) — that templates map to their palette tokens through
 * `decor.recolor`. Templates reference ornaments as `assetId: "orn:<id>"`.
 */

export type OrnamentColors = { ink: string; accent: string; fill: string };
export type Ornament = {
  id: string;
  name: string;
  group: "botanical" | "frame" | "celebration" | "vietnamese" | "season" | "geometric" | "symbol";
  viewBox: string;
  /** Natural aspect ratio (w / h) for placing it in the editor. */
  aspect: number;
  draw: (c: OrnamentColors) => ReactNode;
};

/* ───────────── helpers ───────────── */

const TAU = Math.PI * 2;
const r2 = (n: number) => Math.round(n * 100) / 100;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A leaf as a closed path from (x,y) pointing at `angle`, length l, width w. */
function leaf(x: number, y: number, angle: number, l: number, w: number): string {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const tip = [x + cos * l, y + sin * l];
  const nx = -sin * w, ny = cos * w;
  const m = [x + cos * l * 0.5, y + sin * l * 0.5];
  return `M${r2(x)} ${r2(y)} Q${r2(m[0] + nx)} ${r2(m[1] + ny)} ${r2(tip[0])} ${r2(tip[1])} Q${r2(m[0] - nx)} ${r2(m[1] - ny)} ${r2(x)} ${r2(y)}Z`;
}

function petalFlower(cx: number, cy: number, petals: number, r: number, rot = 0): string {
  let d = "";
  for (let i = 0; i < petals; i++) {
    const a = rot + (i / petals) * TAU;
    d += leaf(cx, cy, a, r, r * 0.42);
  }
  return d;
}

/* ───────────── ornaments ───────────── */

export const ORNAMENTS: Ornament[] = [
  {
    id: "wreath-botanical",
    name: "Vòng lá thực vật",
    group: "botanical",
    viewBox: "0 0 200 200",
    aspect: 1,
    draw: ({ ink, accent }) => {
      const leaves: string[] = [];
      const berries: [number, number][] = [];
      const rand = rng(7);
      for (let i = 0; i < 46; i++) {
        const t = (i / 46) * TAU * 0.86 + TAU * 0.32; // open at the bottom
        const R = 78 + (i % 2 ? 4 : -3);
        const x = 100 + Math.cos(t) * R, y = 100 + Math.sin(t) * R;
        const side = i % 2 ? 1 : -1;
        leaves.push(leaf(x, y, t + Math.PI / 2 + side * 0.85, 15 + rand() * 7, 4.6));
        if (i % 5 === 2) berries.push([100 + Math.cos(t) * (R + side * 9), 100 + Math.sin(t) * (R + side * 9)]);
      }
      return (
        <g>
          <path d={describeArc(100, 100, 78, 0.32 * 360 + 0, 0.32 * 360 + 0.86 * 360)} fill="none" stroke={ink} strokeWidth={1.2} />
          <path d={leaves.join("")} fill={ink} opacity={0.92} />
          {berries.map(([x, y], i) => <circle key={i} cx={r2(x)} cy={r2(y)} r={2.6} fill={accent} />)}
        </g>
      );
    },
  },
  {
    id: "branch-eucalyptus",
    name: "Cành bạch đàn",
    group: "botanical",
    viewBox: "0 0 240 90",
    aspect: 240 / 90,
    draw: ({ ink, fill }) => {
      const circles: ReactNode[] = [];
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const x = 12 + t * 216, y = 45 + Math.sin(t * Math.PI * 1.2) * -14;
        const side = i % 2 ? -1 : 1;
        circles.push(
          <ellipse key={i} cx={r2(x)} cy={r2(y + side * 13)} rx={10 - t * 3} ry={8 - t * 2.4} fill={fill} stroke={ink} strokeWidth={0.9} transform={`rotate(${side * 20} ${r2(x)} ${r2(y + side * 13)})`} />,
        );
      }
      return (
        <g>
          <path d="M8 46 C 70 20, 150 70, 232 40" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          {circles}
        </g>
      );
    },
  },
  {
    id: "laurel-pair",
    name: "Cành nguyệt quế",
    group: "botanical",
    viewBox: "0 0 220 140",
    aspect: 220 / 140,
    draw: ({ ink, accent }) => {
      const make = (dir: 1 | -1) => {
        const parts: string[] = [];
        for (let i = 0; i < 13; i++) {
          const t = i / 12;
          const a = Math.PI * (0.55 + t * 0.8);
          const x = 110 + dir * Math.cos(a) * -95, y = 125 - Math.sin(a) * 95 * 0.95;
          const tangent = Math.atan2(-Math.cos(a) * 0.95, dir * Math.sin(a) * -1);
          parts.push(leaf(x, y, tangent - dir * 0.7, 17 - t * 6, 4.4));
          parts.push(leaf(x, y, tangent + dir * 0.7 + Math.PI, 13 - t * 4, 3.6));
        }
        return parts.join("");
      };
      return (
        <g>
          <path d={make(1) + make(-1)} fill={ink} />
          <path d="M110 130 l-6 8 M110 130 l6 8" stroke={accent} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    },
  },
  {
    id: "frame-deco-double",
    name: "Khung kép Art Deco",
    group: "frame",
    viewBox: "0 0 105 148",
    aspect: 105 / 148,
    draw: ({ ink, accent }) => (
      <g fill="none" strokeLinecap="square">
        <rect x={5} y={5} width={95} height={138} stroke={ink} strokeWidth={0.7} />
        <path d="M9 17 V9 H17 M88 9 H96 V17 M96 131 V139 H88 M17 139 H9 V131" stroke={ink} strokeWidth={0.5} />
        <rect x={11} y={11} width={83} height={126} stroke={accent} strokeWidth={0.35} />
        {[[9, 9], [96, 9], [96, 139], [9, 139]].map(([x, y], i) => (
          <rect key={i} x={x - 1.4} y={y - 1.4} width={2.8} height={2.8} fill={accent} transform={`rotate(45 ${x} ${y})`} />
        ))}
      </g>
    ),
  },
  {
    id: "corner-fan",
    name: "Góc quạt Deco",
    group: "geometric",
    viewBox: "0 0 100 100",
    aspect: 1,
    draw: ({ ink, accent }) => {
      const rays: ReactNode[] = [];
      for (let i = 0; i <= 9; i++) {
        const a = (i / 9) * (Math.PI / 2);
        rays.push(<line key={i} x1={4} y1={4} x2={r2(4 + Math.cos(a) * 62)} y2={r2(4 + Math.sin(a) * 62)} stroke={ink} strokeWidth={0.6} />);
      }
      return (
        <g fill="none">
          {rays}
          <path d={describeArc(4, 4, 62, 0, 90)} stroke={ink} strokeWidth={1} />
          <path d={describeArc(4, 4, 70, 0, 90)} stroke={accent} strokeWidth={0.6} />
          <path d={describeArc(4, 4, 28, 0, 90)} stroke={accent} strokeWidth={0.8} />
          <path d="M4 82 V96 M82 4 H96" stroke={ink} strokeWidth={0.6} />
        </g>
      );
    },
  },
  {
    id: "arch-window",
    name: "Khung vòm",
    group: "frame",
    viewBox: "0 0 120 170",
    aspect: 120 / 170,
    draw: ({ ink, accent }) => (
      <g fill="none">
        <path d="M6 166 V60 A54 54 0 0 1 114 60 V166 Z" stroke={ink} strokeWidth={1} />
        <path d="M13 166 V62 A47 47 0 0 1 107 62 V166" stroke={accent} strokeWidth={0.5} />
        <circle cx={60} cy={10} r={2} fill={accent} />
      </g>
    ),
  },
  {
    id: "border-scallop",
    name: "Viền vỏ sò",
    group: "frame",
    viewBox: "0 0 140 140",
    aspect: 1,
    draw: ({ ink, fill }) => {
      const n = 14, s = 120 / n;
      let d = `M10 10`;
      for (let i = 0; i < n; i++) d += ` a${s / 2} ${s / 2} 0 0 1 ${s} 0`;
      for (let i = 0; i < n; i++) d += ` a${s / 2} ${s / 2} 0 0 1 0 ${s}`;
      for (let i = 0; i < n; i++) d += ` a${s / 2} ${s / 2} 0 0 1 ${-s} 0`;
      for (let i = 0; i < n; i++) d += ` a${s / 2} ${s / 2} 0 0 1 0 ${-s}`;
      return (
        <g>
          <path d={d + "Z"} fill={fill} stroke={ink} strokeWidth={0.8} />
          <rect x={18} y={18} width={104} height={104} fill="none" stroke={ink} strokeWidth={0.4} strokeDasharray="1 2.4" />
        </g>
      );
    },
  },
  {
    id: "sunburst",
    name: "Tia nắng",
    group: "geometric",
    viewBox: "0 0 200 200",
    aspect: 1,
    draw: ({ ink, accent }) => {
      const rays: ReactNode[] = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU;
        const long = i % 2 === 0;
        rays.push(
          <line key={i} x1={r2(100 + Math.cos(a) * 34)} y1={r2(100 + Math.sin(a) * 34)} x2={r2(100 + Math.cos(a) * (long ? 96 : 76))} y2={r2(100 + Math.sin(a) * (long ? 96 : 76))} stroke={long ? ink : accent} strokeWidth={long ? 0.9 : 0.6} />,
        );
      }
      return <g>{rays}<circle cx={100} cy={100} r={28} fill="none" stroke={ink} strokeWidth={1} /></g>;
    },
  },
  {
    id: "song-hy",
    name: "Chữ Song Hỷ",
    group: "vietnamese",
    viewBox: "0 0 160 160",
    aspect: 1,
    draw: ({ ink, accent, fill }) => {
      const dots: ReactNode[] = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU;
        dots.push(<circle key={i} cx={r2(80 + Math.cos(a) * 74)} cy={r2(80 + Math.sin(a) * 74)} r={1.3} fill={accent} />);
      }
      return (
        <g>
          <circle cx={80} cy={80} r={66} fill={fill} stroke={ink} strokeWidth={1.4} />
          <circle cx={80} cy={80} r={60} fill="none" stroke={accent} strokeWidth={0.6} />
          {dots}
          <text x={80} y={80} textAnchor="middle" dominantBaseline="central" fontSize={78} fontFamily="'Noto Serif SC','Songti SC','SimSun',serif" fill={ink}>囍</text>
        </g>
      );
    },
  },
  {
    id: "lotus",
    name: "Hoa sen",
    group: "vietnamese",
    viewBox: "0 0 200 140",
    aspect: 200 / 140,
    draw: ({ ink, fill, accent }) => (
      <g strokeLinejoin="round">
        <path d="M100 18 C116 44 118 78 100 112 C82 78 84 44 100 18Z" fill={fill} stroke={ink} strokeWidth={1.2} />
        <path d="M100 112 C82 86 68 58 64 34 C88 48 100 76 100 112Z" fill={fill} stroke={ink} strokeWidth={1.1} />
        <path d="M100 112 C118 86 132 58 136 34 C112 48 100 76 100 112Z" fill={fill} stroke={ink} strokeWidth={1.1} />
        <path d="M100 112 C70 104 42 84 30 62 C60 64 86 84 100 112Z" fill={fill} stroke={ink} strokeWidth={1} />
        <path d="M100 112 C130 104 158 84 170 62 C140 64 114 84 100 112Z" fill={fill} stroke={ink} strokeWidth={1} />
        <path d="M40 120 C70 112 130 112 160 120" fill="none" stroke={accent} strokeWidth={1} />
        <path d="M58 130 C82 124 118 124 142 130" fill="none" stroke={accent} strokeWidth={0.7} />
        <path d="M100 30 V100" stroke={accent} strokeWidth={0.5} />
      </g>
    ),
  },
  {
    id: "peach-blossom",
    name: "Cành hoa đào",
    group: "vietnamese",
    viewBox: "0 0 260 150",
    aspect: 260 / 150,
    draw: ({ ink, accent, fill }) => {
      const flowers: [number, number, number][] = [[70, 52, 11], [122, 34, 13], [176, 62, 10], [210, 40, 8], [96, 92, 9], [150, 96, 7]];
      return (
        <g>
          <path d="M6 140 C50 110 80 90 120 70 S 200 40 252 30 M120 70 C130 90 140 100 152 108 M80 92 C70 72 66 62 70 52" fill="none" stroke={ink} strokeWidth={2.2} strokeLinecap="round" />
          {flowers.map(([x, y, r], i) => (
            <g key={i}>
              <path d={petalFlower(x, y, 5, r, i)} fill={fill} stroke={accent} strokeWidth={0.6} />
              <circle cx={x} cy={y} r={r * 0.22} fill={accent} />
            </g>
          ))}
          {[[200, 70], [232, 24], [56, 70]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={3} ry={4.2} fill={accent} />)}
        </g>
      );
    },
  },
  {
    id: "lantern",
    name: "Đèn lồng",
    group: "vietnamese",
    viewBox: "0 0 80 170",
    aspect: 80 / 170,
    draw: ({ ink, accent, fill }) => (
      <g>
        <line x1={40} y1={0} x2={40} y2={22} stroke={ink} strokeWidth={1} />
        <rect x={28} y={22} width={24} height={8} fill={ink} />
        <path d="M28 30 C 4 50 4 104 28 124 H52 C76 104 76 50 52 30Z" fill={fill} stroke={ink} strokeWidth={1.2} />
        <path d="M40 30 V124 M33 30 C22 60 22 94 33 124 M47 30 C58 60 58 94 47 124" stroke={accent} strokeWidth={0.7} fill="none" />
        <rect x={28} y={124} width={24} height={8} fill={ink} />
        {[-6, -2, 2, 6].map((dx) => <line key={dx} x1={40 + dx} y1={132} x2={40 + dx * 1.3} y2={166} stroke={accent} strokeWidth={1} />)}
      </g>
    ),
  },
  {
    id: "auspicious-cloud",
    name: "Mây lành",
    group: "vietnamese",
    viewBox: "0 0 220 90",
    aspect: 220 / 90,
    draw: ({ ink, fill }) => (
      <g fill={fill} stroke={ink} strokeWidth={1.2} strokeLinecap="round">
        <path d="M20 70 C20 52 40 46 52 54 C56 30 90 26 100 46 C110 30 140 34 142 54 C156 44 182 50 180 70 Z" />
        <path d="M52 62 c0 -8 12 -8 12 0 c0 5 -7 5 -7 1 M100 56 c0 -9 13 -9 13 0 c0 6 -8 6 -8 1 M144 64 c0 -7 10 -7 10 0 c0 4 -6 4 -6 1" fill="none" />
        <path d="M180 70 C196 70 204 62 214 64" fill="none" />
      </g>
    ),
  },
  {
    id: "bamboo",
    name: "Thân tre",
    group: "vietnamese",
    viewBox: "0 0 90 220",
    aspect: 90 / 220,
    draw: ({ ink, accent }) => (
      <g>
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={36} y={8 + i * 52} width={14} height={48} rx={3} fill="none" stroke={ink} strokeWidth={1.3} />
            <line x1={33} y1={56 + i * 52} x2={53} y2={56 + i * 52} stroke={ink} strokeWidth={2} />
          </g>
        ))}
        <path d={leaf(50, 60, -0.5, 36, 6) + leaf(50, 64, -0.15, 30, 5) + leaf(36, 120, Math.PI + 0.45, 34, 6) + leaf(50, 170, -0.35, 28, 5)} fill={accent} />
      </g>
    ),
  },
  {
    id: "firework",
    name: "Pháo hoa",
    group: "celebration",
    viewBox: "0 0 200 200",
    aspect: 1,
    draw: ({ ink, accent }) => {
      const els: ReactNode[] = [];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        const r1 = 18, r2_ = i % 2 ? 70 : 88;
        els.push(<line key={i} x1={r2(100 + Math.cos(a) * r1)} y1={r2(100 + Math.sin(a) * r1)} x2={r2(100 + Math.cos(a) * r2_)} y2={r2(100 + Math.sin(a) * r2_)} stroke={i % 3 ? ink : accent} strokeWidth={1.1} strokeLinecap="round" />);
        els.push(<circle key={`d${i}`} cx={r2(100 + Math.cos(a) * (r2_ + 7))} cy={r2(100 + Math.sin(a) * (r2_ + 7))} r={1.8} fill={accent} />);
      }
      return <g>{els}</g>;
    },
  },
  {
    id: "confetti",
    name: "Hoa giấy",
    group: "celebration",
    viewBox: "0 0 240 160",
    aspect: 1.5,
    draw: ({ ink, accent, fill }) => {
      const rand = rng(42);
      const colors = [ink, accent, fill];
      return (
        <g>
          {Array.from({ length: 54 }, (_, i) => {
            const x = r2(rand() * 236 + 2), y = r2(rand() * 156 + 2), rot = Math.round(rand() * 180), c = colors[i % 3];
            const kind = i % 4;
            if (kind === 0) return <circle key={i} cx={x} cy={y} r={2.2} fill={c} />;
            if (kind === 1) return <rect key={i} x={x} y={y} width={7} height={3} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
            if (kind === 2) return <path key={i} d={`M${x} ${y} q4 -5 8 0 t8 0`} fill="none" stroke={c} strokeWidth={1.4} transform={`rotate(${rot} ${x} ${y})`} />;
            return <path key={i} d={`M${x} ${y - 3} L${x + 3} ${y + 2.5} L${x - 3} ${y + 2.5}Z`} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
          })}
        </g>
      );
    },
  },
  {
    id: "balloons",
    name: "Bóng bay",
    group: "celebration",
    viewBox: "0 0 160 200",
    aspect: 0.8,
    draw: ({ ink, accent, fill }) => (
      <g strokeWidth={1.1}>
        {[[52, 62, fill, -8], [96, 48, accent, 6], [118, 92, fill, 14]].map(([x, y, c, tilt], i) => (
          <g key={i} transform={`rotate(${tilt} ${x} ${y})`}>
            <path d={`M${x} ${Number(y) + 34} C${Number(x) + 60} ${Number(y) - 4} ${Number(x) + 18} ${Number(y) - 44} ${x} ${Number(y) - 44} C${Number(x) - 18} ${Number(y) - 44} ${Number(x) - 60} ${Number(y) - 4} ${x} ${Number(y) + 34}Z`} fill={c as string} stroke={ink} />
            <path d={`M${Number(x) - 4} ${Number(y) + 38} h8 l-4 -5z`} fill={ink} />
            <path d={`M${x} ${Number(y) + 38} C ${Number(x) - 10} ${Number(y) + 70}, ${Number(x) + 10} ${Number(y) + 100}, 84 196`} fill="none" stroke={ink} strokeWidth={0.7} />
            <path d={`M${Number(x) - 12} ${Number(y) - 22} q6 -10 14 -10`} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />
          </g>
        ))}
      </g>
    ),
  },
  {
    id: "grad-cap",
    name: "Mũ tốt nghiệp",
    group: "symbol",
    viewBox: "0 0 200 140",
    aspect: 200 / 140,
    draw: ({ ink, accent }) => (
      <g strokeLinejoin="round">
        <path d="M100 18 L190 54 L100 90 L10 54Z" fill={ink} />
        <path d="M46 70 V104 C46 120 154 120 154 104 V70 L100 90Z" fill={ink} opacity={0.88} />
        <path d="M100 54 L168 70 V108" fill="none" stroke={accent} strokeWidth={2} />
        <path d="M162 108 h12 l-2 22 h-8z" fill={accent} />
        <circle cx={100} cy={54} r={4} fill={accent} />
      </g>
    ),
  },
  {
    id: "sparkles",
    name: "Lấp lánh",
    group: "celebration",
    viewBox: "0 0 200 120",
    aspect: 200 / 120,
    draw: ({ ink, accent }) => {
      const star = (x: number, y: number, s: number) => `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`;
      return (
        <g>
          <path d={star(60, 60, 34) + star(140, 34, 16) + star(160, 88, 10)} fill={ink} />
          <path d={star(26, 24, 8) + star(110, 96, 7) + star(186, 18, 6)} fill={accent} />
        </g>
      );
    },
  },
  {
    id: "snowflake",
    name: "Bông tuyết",
    group: "season",
    viewBox: "0 0 160 160",
    aspect: 1,
    draw: ({ ink, accent }) => (
      <g stroke={ink} strokeWidth={2} strokeLinecap="round" fill="none">
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 60} 80 80)`}>
            <path d="M80 80 V14 M80 34 l-12 -12 M80 34 l12 -12 M80 54 l-16 -14 M80 54 l16 -14" />
            <circle cx={80} cy={12} r={3} fill={accent} stroke="none" />
          </g>
        ))}
        <circle cx={80} cy={80} r={8} stroke={accent} />
      </g>
    ),
  },
  {
    id: "pine-branch",
    name: "Cành thông",
    group: "season",
    viewBox: "0 0 240 100",
    aspect: 2.4,
    draw: ({ ink, accent }) => {
      const needles: ReactNode[] = [];
      for (let i = 0; i < 40; i++) {
        const t = i / 39, x = 10 + t * 220, y = 50 + Math.sin(t * 3) * 6, len = 26 - t * 10;
        needles.push(<line key={i} x1={r2(x)} y1={r2(y)} x2={r2(x + len * 0.6)} y2={r2(y - len)} stroke={ink} strokeWidth={1} />);
        needles.push(<line key={`b${i}`} x1={r2(x)} y1={r2(y)} x2={r2(x + len * 0.6)} y2={r2(y + len)} stroke={ink} strokeWidth={1} />);
      }
      return (
        <g strokeLinecap="round">
          <path d="M6 52 C80 40 160 60 236 48" stroke={ink} strokeWidth={2} fill="none" />
          {needles}
          {[[70, 62], [80, 70], [62, 72], [170, 60], [180, 52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4.5} fill={accent} />)}
        </g>
      );
    },
  },
  {
    id: "waves",
    name: "Sóng lượn",
    group: "geometric",
    viewBox: "0 0 240 60",
    aspect: 4,
    draw: ({ ink, accent }) => (
      <g fill="none" strokeLinecap="round">
        {[0, 1, 2, 3].map((i) => {
          let d = `M0 ${12 + i * 12}`;
          for (let x = 0; x < 240; x += 30) d += ` q7.5 ${i % 2 ? 6 : -6} 15 0 t15 0`;
          return <path key={i} d={d} stroke={i % 2 ? accent : ink} strokeWidth={i % 2 ? 0.8 : 1.2} />;
        })}
      </g>
    ),
  },
  {
    id: "monogram-ring",
    name: "Vòng monogram",
    group: "frame",
    viewBox: "0 0 160 160",
    aspect: 1,
    draw: ({ ink, accent }) => (
      <g fill="none">
        <circle cx={80} cy={80} r={70} stroke={ink} strokeWidth={1.2} />
        <circle cx={80} cy={80} r={63} stroke={accent} strokeWidth={0.6} strokeDasharray="0.6 3.2" strokeLinecap="round" />
        <circle cx={80} cy={80} r={56} stroke={ink} strokeWidth={0.4} />
        <path d="M80 4 l3 6 -3 6 -3 -6Z M80 144 l3 6 -3 6 -3 -6Z" fill={accent} />
      </g>
    ),
  },
  {
    id: "divider-flourish",
    name: "Đường phân cách",
    group: "geometric",
    viewBox: "0 0 240 24",
    aspect: 10,
    draw: ({ ink, accent }) => (
      <g>
        <path d="M10 12 H100 M140 12 H230" stroke={ink} strokeWidth={0.8} />
        <path d="M120 4 L128 12 L120 20 L112 12Z" fill="none" stroke={ink} strokeWidth={1} />
        <path d="M120 8 L124 12 L120 16 L116 12Z" fill={accent} />
        <circle cx={104} cy={12} r={1.6} fill={accent} />
        <circle cx={136} cy={12} r={1.6} fill={accent} />
      </g>
    ),
  },
  {
    id: "ribbon-banner",
    name: "Dải băng",
    group: "celebration",
    viewBox: "0 0 260 70",
    aspect: 260 / 70,
    draw: ({ ink, fill }) => (
      <g strokeLinejoin="round" stroke={ink} strokeWidth={1.1}>
        <path d="M8 26 H44 V58 H8 L20 42Z" fill={fill} />
        <path d="M252 26 H216 V58 H252 L240 42Z" fill={fill} />
        <path d="M36 14 C90 4 170 4 224 14 V46 C170 36 90 36 36 46Z" fill={fill} />
        <path d="M36 46 L44 58 M224 46 L216 58" fill="none" />
      </g>
    ),
  },
  {
    id: "moon-stars",
    name: "Trăng & sao",
    group: "symbol",
    viewBox: "0 0 200 160",
    aspect: 1.25,
    draw: ({ ink, accent, fill }) => (
      <g>
        <path d="M110 20 A62 62 0 1 0 170 106 A50 50 0 1 1 110 20Z" fill={fill} stroke={ink} strokeWidth={1.2} />
        {[[40, 30, 6], [26, 96, 4], [176, 32, 5], [150, 146, 3.5]].map(([x, y, s], i) => (
          <path key={i} d={`M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3}Z`} fill={accent} />
        ))}
      </g>
    ),
  },
  {
    id: "house-key",
    name: "Ngôi nhà",
    group: "symbol",
    viewBox: "0 0 180 160",
    aspect: 180 / 160,
    draw: ({ ink, accent, fill }) => (
      <g strokeLinejoin="round" strokeWidth={1.4} stroke={ink}>
        <path d="M20 76 L90 18 L160 76" fill="none" />
        <path d="M34 66 V148 H146 V66" fill={fill} />
        <path d="M76 148 V104 H104 V148" fill="none" />
        <rect x={46} y={84} width={20} height={20} fill="none" />
        <rect x={114} y={84} width={20} height={20} fill="none" />
        <path d="M120 36 V22 H136 V50" fill="none" />
        <circle cx={98} cy={128} r={2.4} fill={accent} stroke="none" />
      </g>
    ),
  },
  {
    id: "champagne",
    name: "Ly sâm panh",
    group: "celebration",
    viewBox: "0 0 180 180",
    aspect: 1,
    draw: ({ ink, accent }) => (
      <g strokeLinecap="round" strokeLinejoin="round" fill="none" stroke={ink} strokeWidth={1.4}>
        <g transform="rotate(-14 70 100)">
          <path d="M52 40 H88 L82 92 C80 104 60 104 58 92Z" />
          <path d="M70 104 V150 M54 152 H86" />
        </g>
        <g transform="rotate(14 110 100)">
          <path d="M92 40 H128 L122 92 C120 104 100 104 98 92Z" />
          <path d="M110 104 V150 M94 152 H126" />
        </g>
        {[[90, 22], [80, 10], [100, 8], [110, 24]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2} fill={accent} stroke="none" />)}
      </g>
    ),
  },
  {
    id: "deco-steps",
    name: "Viền bậc Deco",
    group: "geometric",
    viewBox: "0 0 240 40",
    aspect: 6,
    draw: ({ ink, accent }) => (
      <g fill="none" strokeWidth={0.9}>
        <path d="M0 36 H90 V28 H104 V20 H112 V12 H128 V20 H136 V28 H150 V36 H240" stroke={ink} />
        <path d="M0 30 H84 M156 30 H240" stroke={accent} strokeWidth={0.5} />
        <circle cx={120} cy={6} r={2.4} fill={accent} stroke="none" />
      </g>
    ),
  },
  {
    id: "rose-sprig",
    name: "Nhành hồng",
    group: "botanical",
    viewBox: "0 0 200 160",
    aspect: 1.25,
    draw: ({ ink, accent, fill }) => {
      const rose = (cx: number, cy: number, s: number) => (
        <g>
          <circle cx={cx} cy={cy} r={s} fill={fill} stroke={ink} strokeWidth={1} />
          <path d={`M${cx - s * 0.6} ${cy} a${s * 0.6} ${s * 0.6} 0 1 1 ${s * 0.9} ${s * 0.3} M${cx - s * 0.2} ${cy - s * 0.1} a${s * 0.3} ${s * 0.3} 0 1 1 ${s * 0.35} ${s * 0.2} M${cx - s * 0.9} ${cy + s * 0.2} C${cx - s * 0.5} ${cy + s * 0.9} ${cx + s * 0.6} ${cy + s * 0.9} ${cx + s * 0.9} ${cy + s * 0.1}`} fill="none" stroke={ink} strokeWidth={0.8} />
        </g>
      );
      return (
        <g>
          <path d="M100 150 C96 120 82 96 64 70 M100 150 C110 116 128 96 148 80 M100 150 V96" stroke={ink} strokeWidth={1.4} fill="none" />
          <path d={leaf(84, 110, Math.PI + 0.7, 28, 8) + leaf(120, 112, -0.6, 28, 8) + leaf(100, 128, Math.PI + 0.2, 22, 6)} fill={accent} />
          {rose(64, 62, 18)}
          {rose(150, 72, 15)}
          {rose(100, 84, 13)}
        </g>
      );
    },
  },
];

const BY_ID = new Map(ORNAMENTS.map((o) => [o.id, o]));

export function getOrnament(assetId: string): Ornament | undefined {
  return assetId.startsWith("orn:") ? BY_ID.get(assetId.slice(4)) : undefined;
}

/** SVG arc path from startDeg to endDeg (clockwise, 0° = +x). */
function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = (startDeg * Math.PI) / 180, e = (endDeg * Math.PI) / 180;
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M${r2(cx + Math.cos(s) * r)} ${r2(cy + Math.sin(s) * r)} A${r} ${r} 0 ${large} 1 ${r2(cx + Math.cos(e) * r)} ${r2(cy + Math.sin(e) * r)}`;
}

export function OrnamentSvg({ ornament, colors, className, title }: { ornament: Ornament; colors: OrnamentColors; className?: string; title?: string }) {
  return (
    <svg viewBox={ornament.viewBox} className={className} preserveAspectRatio="xMidYMid meet" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} xmlns="http://www.w3.org/2000/svg">
      {title ? <title>{title}</title> : null}
      {ornament.draw(colors)}
    </svg>
  );
}
