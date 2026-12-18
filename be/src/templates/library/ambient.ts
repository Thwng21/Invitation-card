import type { Experience3DInput } from '../domain/experience.schema.js';

type Ambient = NonNullable<Experience3DInput['ambient']>;

/**
 * The 3D world of each template's online invitation. Chosen per template so
 * no two share the same combination of motif, flower, colours and particles.
 */
export const AMBIENT: Record<string, Ambient> = {
  // weddings
  'WED-AURELIA-01': { motif: 'floral', flower: 'calla', flowerColor: '#F7F3E8', flowerAccent: '#E9C46A', stemColor: '#6F8B45', ribbonColor: '#C9D3A4', particles: 'petals', particleColors: ['#FFFFFF', '#F1EEDC'], density: 0.45, sky: ['#FBFAF4', '#EEF1E2'] },
  'WED-HYSU-02': { motif: 'lanterns', flower: 'peony', flowerColor: '#E8505B', flowerAccent: '#F4C04E', stemColor: '#3F6B3A', palette: ['#B71C1C', '#D4A537'], particles: 'sparkles', particleColors: ['#F6D47A', '#FFE9A8'], density: 0.5, sky: ['#FFF6EC', '#F6DCCB'] },
  'WED-NOIR-03': { motif: 'starlight', flower: 'rose', flowerColor: '#1D2240', flowerAccent: '#C9A45C', stemColor: '#2F3A33', ribbonColor: '#C9A45C', palette: ['#C9A45C'], particles: 'sparkles', particleColors: ['#E9CF8E', '#FFFFFF'], density: 0.6, sky: ['#0E1122', '#1C2140'] },
  'WED-VOMNANG-04': { motif: 'satin-ribbon', flower: 'blossom', flowerColor: '#FFFFFF', flowerAccent: '#F2C14E', stemColor: '#7C8B4A', ribbonColor: '#E7B9A0', particles: 'petals', particleColors: ['#FFFFFF', '#FBE3D2'], density: 0.5, sky: ['#FFF9F0', '#FBE7D3'] },
  // engagement
  'ENG-ROSA-01': { motif: 'floral', flower: 'rose', flowerColor: '#E9B7B5', flowerAccent: '#F3D6C4', stemColor: '#5F7A4A', ribbonColor: '#E3C1BC', particles: 'petals', particleColors: ['#F2C9C6', '#FFFFFF'], density: 0.55, sky: ['#FDF6F3', '#F4E2DE'] },
  'ENG-THUTAY-02': { motif: 'satin-ribbon', flower: 'none', ribbonColor: '#B9C8D8', particles: 'fireflies', particleColors: ['#FFF4C9'], density: 0.35, sky: ['#F5F7FA', '#E3E9F0'] },
  // anniversary
  'ANN-BAC-01': { motif: 'satin-ribbon', flower: 'calla', flowerColor: '#EDEDED', flowerAccent: '#C5C9CE', stemColor: '#6C7568', ribbonColor: '#C9CDD2', particles: 'sparkles', particleColors: ['#FFFFFF', '#D9DDE2'], density: 0.4, sky: ['#F6F5F2', '#E6E4DF'] },
  'ANN-PHIM-02': { motif: 'minimal', flower: 'none', particles: 'fireflies', particleColors: ['#FFD58A'], density: 0.4, sky: ['#2A2420', '#3B302A'] },
  // birthdays
  'BDAY-POP-01': { motif: 'balloons', flower: 'none', palette: ['#FF5A5F', '#FFB400', '#00A699', '#7B61FF', '#FF8AC8'], particles: 'confetti', particleColors: ['#FF5A5F', '#FFB400', '#00A699', '#7B61FF'], density: 0.7, sky: ['#FFF8EC', '#FFE9F1'] },
  'BDAY-SOIREE-02': { motif: 'starlight', flower: 'none', ribbonColor: '#D6B370', palette: ['#D6B370', '#8E6B3A'], particles: 'sparkles', particleColors: ['#F3DDA2', '#FFFFFF'], density: 0.65, sky: ['#120F0C', '#2A2018'] },
  'ONE-BONGBAY-01': { motif: 'balloons', flower: 'none', palette: ['#A7C7E7', '#F8C8DC', '#FDFD96', '#C1E1C1'], particles: 'confetti', particleColors: ['#A7C7E7', '#F8C8DC', '#FDFD96'], density: 0.5, sky: ['#F7FBFF', '#EAF3FB'] },
  'BABY-TRANG-01': { motif: 'starlight', flower: 'none', palette: ['#F3E3B5', '#B7CDE3'], particles: 'fireflies', particleColors: ['#FFF3C4'], density: 0.45, sky: ['#F4F6FB', '#DDE5F1'] },
  // graduation
  'GRAD-VINHDANH-01': { motif: 'confetti', flower: 'none', ribbonColor: '#B8963E', palette: ['#1B2A4A', '#B8963E'], particles: 'confetti', particleColors: ['#B8963E', '#1B2A4A', '#FFFFFF'], density: 0.55, sky: ['#F7F4EC', '#E7E2D4'] },
  'GRAD-CHUONGMOI-02': { motif: 'satin-ribbon', flower: 'none', ribbonColor: '#F28C38', particles: 'confetti', particleColors: ['#F28C38', '#2E86AB', '#F6F1E7'], density: 0.5, sky: ['#FDF7EE', '#F3E8D7'] },
  // home, corporate, opening
  'HOME-CHIAKHOA-01': { motif: 'floral', flower: 'blossom', flowerColor: '#FFF4E6', flowerAccent: '#E0A458', stemColor: '#7A6A4F', particles: 'fireflies', particleColors: ['#FFE6B0'], density: 0.4, sky: ['#FBF6EE', '#EFE3D0'] },
  'CORP-NHIPDIEU-01': { motif: 'minimal', flower: 'none', ribbonColor: '#3D5AFE', particles: 'sparkles', particleColors: ['#9DB2FF', '#FFFFFF'], density: 0.3, sky: ['#F4F6FB', '#E5E9F5'] },
  'OPEN-HONGPHAT-01': { motif: 'lanterns', flower: 'none', ribbonColor: '#C62828', palette: ['#C62828', '#F4B400'], particles: 'confetti', particleColors: ['#C62828', '#F4B400', '#FFFFFF'], density: 0.6, sky: ['#FFF8EE', '#FBE3C8'] },
  'GALA-HOINGO-01': { motif: 'starlight', flower: 'none', ribbonColor: '#C8A04F', palette: ['#C8A04F'], particles: 'sparkles', particleColors: ['#E8CB85', '#FFFFFF'], density: 0.7, sky: ['#09090B', '#1A1A1F'] },
  // seasonal
  'XMAS-NOEL-01': { motif: 'winter', flower: 'none', ribbonColor: '#B23A3A', palette: ['#B23A3A', '#1E3B2F', '#C9A45C'], particles: 'snow', particleColors: ['#FFFFFF'], density: 0.75, sky: ['#14261E', '#24402F'] },
  'NY-PHAOHOA-01': { motif: 'starlight', flower: 'none', palette: ['#FFD166', '#EF476F', '#06D6A0'], particles: 'sparkles', particleColors: ['#FFD166', '#EF476F', '#06D6A0', '#FFFFFF'], density: 0.8, sky: ['#070B1F', '#1A1F45'] },
  'HOL-XUANDAO-01': { motif: 'lanterns', flower: 'blossom', flowerColor: '#F7A1B5', flowerAccent: '#F6D365', stemColor: '#5A3E2B', palette: ['#D62828', '#F6D365'], particles: 'petals', particleColors: ['#F7A1B5', '#FBD3DE'], density: 0.6, sky: ['#FFF7F2', '#FCE3E3'] },
  'PARTY-BANTIEC-01': { motif: 'confetti', flower: 'none', palette: ['#FF6B6B', '#4ECDC4', '#FFE66D'], particles: 'confetti', particleColors: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#1A535C'], density: 0.65, sky: ['#FFFDF7', '#F0F7F4'] },
  'CUSTOM-TRANG-01': { motif: 'minimal', flower: 'none', particles: 'sparkles', particleColors: ['#C9B79C'], density: 0.25, sky: ['#FAF8F4', '#EFEBE3'] },
};

const hex6 = (c: string | undefined, fallback: string) => {
  if (!c || !c.startsWith('#')) return fallback;
  if (c.length === 4) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toUpperCase();
  return c.slice(0, 7).toUpperCase();
};

/** Envelope for templates that do not define one, taken from the card colours. */
export function defaultEnvelope(colors: Record<string, string>): Experience3DInput {
  const paper = hex6(colors.paper, '#F6F1E7');
  const accent = hex6(colors.accent, '#B08D57');
  const ink = hex6(colors.ink, '#2E2A26');
  return {
    schemaVersion: 1,
    format: 'envelope-card',
    paper: { color: paper, thicknessMm: 0.6, roughness: 0.85, sheen: 0.1, edge: 'straight' },
    envelope: { color: mix(paper, ink, 0.12), flap: 'pointed', seal: { type: 'wax', color: accent }, addressing: 'guest-salutation' },
    lighting: 'studio-soft',
    surface: 'linen',
  };
}

function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
}
