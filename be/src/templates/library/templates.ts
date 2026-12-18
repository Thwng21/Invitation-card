import type { Experience3DInput } from '../domain/experience.schema.js';
import type { DesignDocumentInput } from '../domain/design-document.schema.js';
import { design, envelopeExperience, f, linear, ornament, photo, radial, rect, rule, SIZES, solid, text } from './compose.js';
import type { StoryCopy } from './story.js';

/**
 * The platform's own starter collection. Each design is composed from scratch
 * — its own layout, type pairing, palette and ornament — so no two templates
 * are recolours of each other.
 */
export type TemplateSpec = {
  code: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  artDirection: string;
  styleTags: string[];
  tags: string[];
  formats: { print: boolean; digital: boolean; story: boolean; threeD: boolean };
  exclusive?: boolean;
  popularity: number;
  /** VND. digital: flat price; print: price per card for `min` cards. */
  price: { digital?: number; print?: { unit: number; min: number } };
  defaultFinish?: string[];
  design: DesignDocumentInput;
  story?: { copy: StoryCopy; look: { light: string; dark: string; accent: string; enter: 'fade' | 'slide-up' | 'curtain' | 'iris' | 'page-turn' | 'zoom-through' | 'ink-bleed'; ornament?: string } };
  experience?: Experience3DInput;
};

const weddingPeople = [
  { role: 'Chú rể', field: 'groom' },
  { role: 'Cô dâu', field: 'bride' },
];

/* ───────────────────────── wedding ───────────────────────── */

const aurelia: TemplateSpec = {
  code: 'WED-AURELIA-01',
  slug: 'aurelia-vong-la',
  name: 'Aurelia — Vòng Lá',
  category: 'wedding',
  description: 'Vòng lá thực vật ép kim vàng ôm trọn tên hai bạn, chữ nghiêng Cormorant mềm như nét bút.',
  artDirection: 'Letterpress thực vật, khoảng trắng rộng, một điểm nhấn ép kim duy nhất.',
  styleTags: ['botanical', 'classic', 'foil'],
  tags: ['vòng lá', 'ép kim', 'cổ điển'],
  formats: { print: true, digital: true, story: true, threeD: true },
  popularity: 96,
  price: { digital: 490000, print: { unit: 26000, min: 50 } },
  defaultFinish: ['fin-gold-foil'],
  design: design({
    size: SIZES.a6,
    colors: { paper: '#F4EFE6', ink: '#2E3A2F', accent: '#B08D57', soft: '#7C8B72' },
    fonts: { display: { family: 'Cormorant Garamond', weight: 500, style: 'italic' }, caps: { family: 'Cormorant Garamond', weight: 600 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    palettes: [
      { id: 'dusk', name: 'Hoàng hôn tím', colors: { paper: '#EEE8F1', ink: '#2B2340', accent: '#A98B6B', soft: '#8A7FA0' } },
      { id: 'blush', name: 'Hồng phấn', colors: { paper: '#F7ECE8', ink: '#4A2A2E', accent: '#B9806A', soft: '#C49A92' } },
    ],
    curatedFonts: ['Cormorant Garamond', 'Playfair Display'],
    fields: [f.guest(), f.name('bride', 'Cô dâu', 'Thu Hà'), f.name('groom', 'Chú rể', 'Minh Quân'), f.text('date', 'Ngày cưới', 'Chủ nhật · 14 tháng 6 · 2027', 60, true), f.text('lunar', 'Ngày âm lịch', 'Tức ngày 10 tháng 5 năm Đinh Mùi', 60), f.time('time', 'Giờ đón khách', '17:30'), f.text('venue', 'Địa điểm', 'Nhà hàng Mây Trắng · Sảnh Ngọc', 80, true), f.address('address', 'Địa chỉ', '12 Phan Đình Phùng, Ba Đình, Hà Nội'), f.eventAt('2027-06-14T17:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          text('eyebrow', 'Trân trọng báo tin lễ thành hôn', [10, 11, 85, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.28, color: 'token:soft' }),
          ornament('wreath', 'wreath-botanical', [15, 19, 75, 75], { ink: 'token:accent', accent: 'token:soft', finish: 'gold-foil' }),
          text('bride', 'Thu Hà', [20, 37, 65, 14], { font: 'display', size: 27, field: 'bride' }),
          text('amp', '&', [40, 50, 25, 9], { font: 'display', size: 17, color: 'token:accent' }),
          text('groom', 'Minh Quân', [20, 58, 65, 14], { font: 'display', size: 27, field: 'groom' }),
          text('invite', 'Kính mời', [10, 98, 85, 5], { font: 'body', size: 6.5, color: 'token:soft' }),
          text('guest', '{{guest}}', [10, 103, 85, 6], { font: 'display', size: 11, editable: true }),
          text('date', 'Chủ nhật · 14 tháng 6 · 2027', [10, 111, 85, 6], { font: 'caps', size: 8.5, transform: 'uppercase', tracking: 0.16, field: 'date' }),
          text('lunar', 'Tức ngày 10 tháng 5 năm Đinh Mùi', [10, 117, 85, 5], { font: 'body', size: 6, color: 'token:soft', field: 'lunar' }),
          rule('rule', 45, 124, 15),
          text('venue', 'Nhà hàng Mây Trắng · Sảnh Ngọc', [10, 127, 85, 6], { font: 'display', size: 10.5, field: 'venue' }),
          text('address', '12 Phan Đình Phùng, Ba Đình, Hà Nội', [10, 133, 85, 5], { font: 'body', size: 6, color: 'token:soft', field: 'address' }),
        ],
      },
      {
        id: 'back',
        name: 'Mặt sau',
        role: 'back',
        background: solid('token:accent'),
        layers: [
          ornament('sprig', 'branch-eucalyptus', [22.5, 56, 60, 22.5], { ink: 'token:paper', accent: 'token:paper' }),
          text('monogram', 'H · Q', [10, 80, 85, 12], { font: 'display', size: 20, color: 'token:paper', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Chúng mình cưới', headline: ['bride', 'groom'], people: weddingPeople, storyTitle: 'Từ một buổi chiều tháng Sáu', details: ['date', 'lunar', 'time', 'venue', 'address'], venueField: 'venue', closing: 'Sự hiện diện của bạn là niềm hạnh phúc của gia đình chúng tôi.', signature: 'Hà & Quân' },
    look: { light: '#F4EFE6', dark: '#2E3A2F', accent: '#B08D57', enter: 'fade', ornament: 'orn:wreath-botanical' },
  },
  experience: envelopeExperience({ paper: '#F4EFE6', envelope: '#E5DCCB', seal: { type: 'wax', color: '#B08D57' }, lighting: 'morning-window', surface: 'linen' }),
};

const songHy: TemplateSpec = {
  code: 'WED-HYSU-02',
  slug: 'hy-su-song-hy',
  name: 'Hỷ Sự — Song Hỷ',
  category: 'wedding',
  description: 'Thiệp cưới truyền thống nền đỏ son, chữ Hỷ ép kim, hai cột nhà trai – nhà gái và hoa đào góc.',
  artDirection: 'Bố cục đối xứng kiểu thiệp Việt, viền kép mảnh, một khối vàng ở trung tâm.',
  styleTags: ['traditional', 'vietnamese', 'foil'],
  tags: ['song hỷ', 'truyền thống', 'nhà trai nhà gái', 'đỏ'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 92,
  price: { digital: 390000, print: { unit: 19000, min: 100 } },
  defaultFinish: ['fin-gold-foil'],
  design: design({
    size: SIZES.a6Landscape,
    colors: { paper: '#9E1B1E', ink: '#F6E3B4', accent: '#D9B56C', deep: '#741115' },
    fonts: { display: { family: 'Playfair Display', weight: 600 }, body: { family: 'Be Vietnam Pro', weight: 400 }, caps: { family: 'Be Vietnam Pro', weight: 600 } },
    palettes: [{ id: 'cream', name: 'Nền kem', colors: { paper: '#F5ECD9', ink: '#8C1C1F', accent: '#B8913F', deep: '#E9DCC1' } }],
    fields: [f.guest(), f.text('groom_parents', 'Nhà trai', 'Ông Nguyễn Văn An\nBà Trần Thị Bình', 120, true), f.text('groom_home', 'Địa chỉ nhà trai', 'Phường Hàng Bạc, Hà Nội', 80), f.text('bride_parents', 'Nhà gái', 'Ông Lê Đức Thịnh\nBà Phạm Thị Hoa', 120, true), f.text('bride_home', 'Địa chỉ nhà gái', 'Phường Tây Hồ, Hà Nội', 80), f.name('groom', 'Chú rể', 'Minh Quân'), f.name('bride', 'Cô dâu', 'Thu Hà'), f.text('date', 'Ngày cưới', 'Thứ bảy, ngày 20 tháng 11 năm 2027', 60, true), f.text('lunar', 'Ngày âm lịch', 'Tức ngày 21 tháng 10 năm Đinh Mùi', 60), f.time('time', 'Giờ khai tiệc', '11:00'), f.text('venue', 'Nơi tổ chức', 'Trung tâm Tiệc cưới Hoa Sen', 80, true), f.address('address', 'Địa chỉ', '88 Lạc Long Quân, Tây Hồ, Hà Nội'), f.eventAt('2027-11-20T11:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('frame-outer', [5, 5, 138, 95], { stroke: 'token:accent', strokeWidth: 0.45 }),
          rect('frame-inner', [7, 7, 134, 91], { stroke: 'token:accent', strokeWidth: 0.2 }),
          ornament('blossom-tl', 'peach-blossom', [-2, -2, 40, 23], { ink: 'token:deep', accent: 'token:accent', fill: '#F2A7B5', optional: true }),
          ornament('blossom-br', 'peach-blossom', [110, 84, 40, 23], { ink: 'token:deep', accent: 'token:accent', fill: '#F2A7B5', rotation: 180, optional: true }),
          ornament('hy', 'song-hy', [61, 9, 26, 26], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil' }),
          text('groom-side', 'Nhà trai', [14, 14, 40, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.3, color: 'token:accent' }),
          text('groom-parents', 'Ông Nguyễn Văn An\nBà Trần Thị Bình', [14, 20, 40, 9], { font: 'body', size: 6.5, leading: 1.35, field: 'groom_parents', maxLines: 2 }),
          text('groom-home', 'Phường Hàng Bạc, Hà Nội', [14, 29, 40, 4], { font: 'body', size: 5, field: 'groom_home', opacity: 0.85 }),
          text('bride-side', 'Nhà gái', [94, 14, 40, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.3, color: 'token:accent' }),
          text('bride-parents', 'Ông Lê Đức Thịnh\nBà Phạm Thị Hoa', [94, 20, 40, 9], { font: 'body', size: 6.5, leading: 1.35, field: 'bride_parents', maxLines: 2 }),
          text('bride-home', 'Phường Tây Hồ, Hà Nội', [94, 29, 40, 4], { font: 'body', size: 5, field: 'bride_home', opacity: 0.85 }),
          text('announce', 'Trân trọng báo tin lễ thành hôn của con chúng tôi', [19, 40, 110, 5], { font: 'caps', size: 6, transform: 'uppercase', tracking: 0.2, color: 'token:accent' }),
          text('groom', 'Minh Quân', [12, 47, 58, 11], { font: 'display', size: 19, align: 'right', field: 'groom' }),
          text('amp', '&', [69, 47, 10, 11], { font: 'display', size: 15, color: 'token:accent' }),
          text('bride', 'Thu Hà', [78, 47, 58, 11], { font: 'display', size: 19, align: 'left', field: 'bride' }),
          text('date', 'Thứ bảy, ngày 20 tháng 11 năm 2027', [24, 61, 100, 5], { font: 'caps', size: 7.5, transform: 'uppercase', tracking: 0.12, field: 'date' }),
          text('lunar', 'Tức ngày 21 tháng 10 năm Đinh Mùi', [24, 67, 100, 4.5], { font: 'body', size: 5.5, field: 'lunar', opacity: 0.85 }),
          text('invite', 'Tiệc mừng được tổ chức vào lúc', [24, 74, 100, 4], { font: 'body', size: 5.5, color: 'token:accent' }),
          text('time', '11:00', [24, 78, 100, 6], { font: 'display', size: 11, field: 'time' }),
          text('venue', 'Trung tâm Tiệc cưới Hoa Sen', [24, 84.5, 100, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.1, field: 'venue' }),
          text('address', '88 Lạc Long Quân, Tây Hồ, Hà Nội', [24, 89.5, 100, 4.5], { font: 'body', size: 5.5, field: 'address' }),
          text('guest', '{{guest}}', [24, 93.5, 100, 4], { font: 'body', size: 5.5, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Báo hỷ', headline: ['groom', 'bride'], people: weddingPeople, details: ['date', 'lunar', 'time', 'venue', 'address'], venueField: 'venue', closing: 'Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi.' },
    look: { light: '#F5ECD9', dark: '#9E1B1E', accent: '#D9B56C', enter: 'curtain', ornament: 'orn:song-hy' },
  },
};

const gatsby: TemplateSpec = {
  code: 'WED-NOIR-03',
  slug: 'noir-art-deco',
  name: 'Noir — Art Deco',
  category: 'wedding',
  description: 'Khung Art Deco kép ép kim trên nền xanh đêm, tia mặt trời hình học và chữ in hoa giãn rộng.',
  artDirection: 'Thập niên 1920: đối xứng tuyệt đối, hình học sắc nét, tương phản vàng – xanh đêm.',
  styleTags: ['art-deco', 'luxury', 'dark', 'foil'],
  tags: ['art deco', 'gatsby', 'dạ tiệc', 'sang trọng'],
  formats: { print: true, digital: true, story: true, threeD: true },
  exclusive: true,
  popularity: 88,
  price: { digital: 690000, print: { unit: 38000, min: 50 } },
  defaultFinish: ['fin-gold-foil', 'fin-edge-paint'],
  design: design({
    size: SIZES.fiveBySeven,
    colors: { paper: '#14182B', ink: '#ECE2CB', accent: '#C9A45C' },
    fonts: { display: { family: 'Playfair Display', weight: 400, style: 'italic' }, caps: { family: 'Josefin Sans', weight: 300 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    palettes: [{ id: 'emerald', name: 'Lục bảo', colors: { paper: '#0F2A24', ink: '#EFE6CF', accent: '#C9A45C' } }, { id: 'onyx', name: 'Đen tuyền', colors: { paper: '#101010', ink: '#F1EADB', accent: '#BFC3C7' } }],
    fields: [f.guest(), f.name('bride', 'Cô dâu', 'Thu Hà'), f.name('groom', 'Chú rể', 'Minh Quân'), f.text('date', 'Ngày & giờ', 'Thứ bảy · 18.09.2027 · 18:30', 60, true), f.text('venue', 'Địa điểm', 'Khách sạn Metropole · Phòng Club Bar', 80, true), f.address('address', 'Địa chỉ', '15 Ngô Quyền, Hoàn Kiếm, Hà Nội'), f.eventAt('2027-09-18T18:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('frame', 'frame-deco-double', [6, 6, 115, 166], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil' }),
          ornament('sun', 'sunburst', [38.5, 20, 50, 50], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil' }),
          text('initials', 'H & Q', [38.5, 38, 50, 14], { font: 'display', size: 18, editable: true }),
          text('eyebrow', 'Cùng gia đình hai bên', [15, 78, 97, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.38, color: 'token:accent' }),
          text('bride', 'Thu Hà', [15, 86, 97, 13], { font: 'display', size: 25, field: 'bride' }),
          text('and', 'và', [15, 99, 97, 6], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.4, color: 'token:accent' }),
          text('groom', 'Minh Quân', [15, 106, 97, 13], { font: 'display', size: 25, field: 'groom' }),
          text('invite', 'Trân trọng kính mời', [15, 123, 97, 4.5], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.35 }),
          text('guest', '{{guest}}', [15, 128, 97, 6], { font: 'display', size: 11, color: 'token:accent', editable: true }),
          ornament('steps', 'deco-steps', [38.5, 137, 50, 8.3], { ink: 'token:accent', accent: 'token:accent' }),
          text('date', 'Thứ bảy · 18.09.2027 · 18:30', [15, 148, 97, 5.5], { font: 'caps', size: 8, transform: 'uppercase', tracking: 0.22, field: 'date' }),
          text('venue', 'Khách sạn Metropole · Phòng Club Bar', [15, 154.5, 97, 5], { font: 'caps', size: 6, transform: 'uppercase', tracking: 0.18, color: 'token:accent', field: 'venue' }),
          text('address', '15 Ngô Quyền, Hoàn Kiếm, Hà Nội', [15, 160, 97, 4.5], { font: 'body', size: 5.5, field: 'address' }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Một đêm năm 1927, nhưng là năm 2027', headline: ['bride', 'groom'], people: weddingPeople, details: ['date', 'venue', 'address'], venueField: 'venue', closing: 'Hãy đến, và mang theo những điệu nhảy đẹp nhất của bạn.' },
    look: { light: '#ECE2CB', dark: '#14182B', accent: '#C9A45C', enter: 'iris', ornament: 'orn:sunburst' },
  },
  experience: envelopeExperience({ paper: '#14182B', envelope: '#1D2240', seal: { type: 'wax', color: '#C9A45C' }, lighting: 'candlelight', surface: 'velvet', edge: 'gilded', edgeColor: '#C9A45C' }),
};

const vomNang: TemplateSpec = {
  code: 'WED-VOMNANG-04',
  slug: 'vom-nang-anh-cuoi',
  name: 'Vòm Nắng — Ảnh Cưới',
  category: 'wedding',
  description: 'Ảnh cưới đặt trong khung vòm cửa sổ, tông đất nung ấm và chữ Fraunces nghiêng hiện đại.',
  artDirection: 'Biên tập kiểu tạp chí: một bức ảnh làm chủ, chữ nằm gọn bên dưới như chú thích.',
  styleTags: ['photo', 'modern', 'warm'],
  tags: ['ảnh cưới', 'vòm', 'hiện đại', 'đất nung'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 84,
  price: { digital: 450000, print: { unit: 24000, min: 50 } },
  design: design({
    size: SIZES.fiveBySeven,
    colors: { paper: '#EFE7DA', ink: '#3A2A20', accent: '#B5654A' },
    fonts: { display: { family: 'Fraunces', weight: 300, style: 'italic' }, caps: { family: 'Be Vietnam Pro', weight: 500 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    palettes: [{ id: 'olive', name: 'Ô liu', colors: { paper: '#ECEBE0', ink: '#2F3326', accent: '#7D7A45' } }],
    fields: [f.guest(), f.name('bride', 'Cô dâu', 'Thu Hà'), f.name('groom', 'Chú rể', 'Minh Quân'), f.text('date', 'Ngày & giờ', '05 · 12 · 2027 — 16:00', 60, true), f.text('venue', 'Địa điểm', 'The Garden House, Đà Lạt', 80, true), f.eventAt('2027-12-05T16:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          photo('portrait', [28.5, 17, 70, 96], 'Ảnh cưới của bạn', 'arch', { filter: 'warm' }),
          ornament('arch', 'arch-window', [24.5, 12, 78, 110.5], { ink: 'token:accent', accent: 'token:accent', fill: '#00000000' }),
          text('bride', 'Thu Hà', [8, 127, 52, 12], { font: 'display', size: 21, align: 'right', field: 'bride' }),
          text('amp', '&', [60, 127, 7, 12], { font: 'display', size: 15, color: 'token:accent' }),
          text('groom', 'Minh Quân', [67, 127, 52, 12], { font: 'display', size: 21, align: 'left', field: 'groom' }),
          text('date', '05 · 12 · 2027 — 16:00', [10, 142, 107, 5.5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.3, color: 'token:accent', field: 'date' }),
          text('venue', 'The Garden House, Đà Lạt', [10, 149, 107, 5.5], { font: 'body', size: 8, field: 'venue' }),
          text('guest', 'Thân mời {{guest}}', [10, 158, 107, 5], { font: 'display', size: 8.5, editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Save the date', headline: ['bride', 'groom'], people: weddingPeople, storyTitle: 'Đà Lạt, mùa thứ năm', details: ['date', 'venue'], venueField: 'venue' },
    look: { light: '#EFE7DA', dark: '#3A2A20', accent: '#B5654A', enter: 'slide-up', ornament: 'orn:arch-window' },
  },
};

/* ───────────────────────── engagement ───────────────────────── */

const rosa: TemplateSpec = {
  code: 'ENG-ROSA-01',
  slug: 'rosa-dinh-uoc',
  name: 'Rosa — Đính Ước',
  category: 'engagement',
  description: 'Vòng monogram ép kim hồng, nhành hồng vẽ tay và tên hai bạn viết bằng chữ thảo Great Vibes.',
  artDirection: 'Lãng mạn, mềm, chữ thảo làm nhân vật chính, một nhành hoa lệch tâm tạo nhịp.',
  styleTags: ['romantic', 'script', 'foil'],
  tags: ['monogram', 'hoa hồng', 'chữ thảo'],
  formats: { print: true, digital: true, story: true, threeD: true },
  popularity: 81,
  price: { digital: 420000, print: { unit: 23000, min: 30 } },
  defaultFinish: ['fin-rose-foil'],
  design: design({
    size: SIZES.a6,
    colors: { paper: '#F6ECE9', ink: '#5A2E36', accent: '#C99A8B' },
    fonts: { display: { family: 'Great Vibes', weight: 400 }, caps: { family: 'Cormorant Garamond', weight: 600 }, mono: { family: 'Cormorant Garamond', weight: 500, style: 'italic' }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    palettes: [{ id: 'sage', name: 'Xanh xô thơm', colors: { paper: '#EEF0E8', ink: '#3D4A3B', accent: '#A3AE92' } }],
    fields: [f.guest(), f.name('bride', 'Cô dâu', 'Thu Hà'), f.name('groom', 'Chú rể', 'Minh Quân'), f.text('date', 'Ngày & giờ', '17:00 · Thứ bảy · 20.03.2027', 60, true), f.text('venue', 'Địa điểm', 'Tư gia nhà gái', 80, true), f.address('address', 'Địa chỉ', '25 Trần Hưng Đạo, Quận 1, TP. Hồ Chí Minh'), f.eventAt('2027-03-20T17:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('ring', 'monogram-ring', [22.5, 12, 60, 60], { ink: 'token:accent', accent: 'token:accent', finish: 'rose-foil' }),
          text('initials', 'H · Q', [22.5, 33, 60, 18], { font: 'mono', size: 26, editable: true }),
          ornament('rose', 'rose-sprig', [64, 56, 36, 28.8], { ink: 'token:ink', accent: 'token:accent', fill: 'token:paper', rotation: -14, optional: true }),
          text('eyebrow', 'Lễ đính hôn', [10, 80, 85, 5], { font: 'caps', size: 7.5, transform: 'uppercase', tracking: 0.4, color: 'token:accent' }),
          text('bride', 'Thu Hà', [10, 86, 85, 14], { font: 'display', size: 30, field: 'bride' }),
          text('with', 'cùng', [10, 99, 85, 5], { font: 'mono', size: 9, color: 'token:accent' }),
          text('groom', 'Minh Quân', [10, 104, 85, 14], { font: 'display', size: 30, field: 'groom' }),
          text('date', '17:00 · Thứ bảy · 20.03.2027', [10, 123, 85, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.2, field: 'date' }),
          text('venue', 'Tư gia nhà gái', [10, 129, 85, 5], { font: 'mono', size: 9, field: 'venue' }),
          text('address', '25 Trần Hưng Đạo, Quận 1, TP. Hồ Chí Minh', [10, 135, 85, 4.5], { font: 'body', size: 5.5, field: 'address' }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Chúng mình đính hôn', headline: ['bride', 'groom'], people: weddingPeople, storyTitle: 'Lời hứa đầu tiên', details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#F6ECE9', dark: '#5A2E36', accent: '#C99A8B', enter: 'fade', ornament: 'orn:monogram-ring' },
  },
  experience: envelopeExperience({ paper: '#F6ECE9', envelope: '#E8CFC8', seal: { type: 'wax', color: '#B5747A' }, lighting: 'golden-hour', surface: 'linen', edge: 'deckled' }),
};

const thuTay: TemplateSpec = {
  code: 'ENG-THUTAY-02',
  slug: 'thu-tay-bien-tap',
  name: 'Thư Tay — Biên Tập',
  category: 'engagement',
  description: 'Bố cục ngang như một trang tạp chí: tiêu đề lớn căn trái, lá thư ngắn và cột thông tin bên phải.',
  artDirection: 'Không hoạ tiết: chỉ có chữ, đường kẻ mảnh và một ảnh vuông. Nhịp điệu đến từ lưới.',
  styleTags: ['editorial', 'minimal', 'modern'],
  tags: ['tạp chí', 'tối giản', 'lá thư'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 70,
  price: { digital: 360000, print: { unit: 21000, min: 30 } },
  design: design({
    size: SIZES.a6Landscape,
    colors: { paper: '#FAF7F2', ink: '#2B2024', accent: '#8C2F39' },
    fonts: { display: { family: 'Playfair Display', weight: 500 }, body: { family: 'Lora', weight: 400, style: 'italic' }, caps: { family: 'Montserrat', weight: 500 } },
    fields: [f.guest(), f.name('bride', 'Cô dâu', 'Thu Hà'), f.name('groom', 'Chú rể', 'Minh Quân'), f.long('message', 'Lời nhắn', 'Sau sáu năm, ba thành phố và rất nhiều cốc cà phê, chúng mình quyết định nói "có". Mời bạn đến chung vui trong buổi tối thân mật này.'), f.text('date', 'Ngày & giờ', 'Thứ bảy 20.03.2027\n18:00', 60, true), f.text('venue', 'Địa điểm', 'Nhà hàng Ngự Uyển', 80, true), f.address('address', 'Địa chỉ', '9 Phan Bội Châu, Huế'), f.eventAt('2027-03-20T18:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          text('issue', 'Thư mời — Số 01', [12, 11, 70, 4], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          rule('rule-top', 12, 16.5, 76, 'token:ink', 0.2),
          text('headline', 'Chúng mình\nđính hôn rồi!', [12, 20, 78, 26], { font: 'display', size: 25, align: 'left', leading: 1.05, editable: true }),
          text('message', 'Sau sáu năm, ba thành phố và rất nhiều cốc cà phê, chúng mình quyết định nói "có". Mời bạn đến chung vui trong buổi tối thân mật này.', [12, 50, 72, 30], { font: 'body', size: 7.5, align: 'left', leading: 1.5, field: 'message' }),
          photo('photo', [96, 11, 40, 40], 'Ảnh hai bạn', 'rect', { filter: 'mono' }),
          text('date-label', 'Khi nào', [96, 55, 40, 3.5], { font: 'caps', size: 4.8, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          text('date', 'Thứ bảy 20.03.2027\n18:00', [96, 59, 40, 9], { font: 'caps', size: 6.5, align: 'left', leading: 1.35, field: 'date' }),
          text('venue-label', 'Ở đâu', [96, 70, 40, 3.5], { font: 'caps', size: 4.8, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          text('venue', 'Nhà hàng Ngự Uyển', [96, 74, 40, 5], { font: 'caps', size: 6.5, align: 'left', field: 'venue' }),
          text('address', '9 Phan Bội Châu, Huế', [96, 79, 40, 5], { font: 'body', size: 6, align: 'left', field: 'address' }),
          rule('rule-bottom', 12, 88, 124, 'token:ink', 0.2),
          text('bride', 'Thu Hà', [12, 90.5, 30, 7], { font: 'display', size: 11, align: 'left', field: 'bride' }),
          text('groom', 'Minh Quân', [44, 90.5, 40, 7], { font: 'display', size: 11, align: 'left', field: 'groom' }),
          text('guest', 'Gửi {{guest}}', [90, 91.5, 46, 5], { font: 'body', size: 6.5, align: 'right', color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Thư mời — Số 01', headline: ['bride', 'groom'], people: weddingPeople, storyTitle: 'Sáu năm, ba thành phố', details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#FAF7F2', dark: '#2B2024', accent: '#8C2F39', enter: 'page-turn' },
  },
};

/* ───────────────────────── anniversary ───────────────────────── */

const bac: TemplateSpec = {
  code: 'ANN-BAC-01',
  slug: 'hai-muoi-lam-nam',
  name: 'Hai Mươi Lăm — Cành Nguyệt Quế',
  category: 'anniversary',
  description: 'Con số lớn đặt giữa cành nguyệt quế ép kim bạc, dành cho kỷ niệm ngày cưới tròn năm.',
  artDirection: 'Số làm trung tâm, kiểu huy chương; chữ thảo nhỏ kể phần cảm xúc.',
  styleTags: ['classic', 'foil', 'numeral'],
  tags: ['kỷ niệm ngày cưới', 'đám cưới bạc', 'nguyệt quế'],
  formats: { print: true, digital: true, story: true, threeD: true },
  popularity: 64,
  price: { digital: 390000, print: { unit: 22000, min: 30 } },
  defaultFinish: ['fin-emboss'],
  design: design({
    size: SIZES.a6,
    colors: { paper: '#EFE8DD', ink: '#3B2F2A', accent: '#9AA0A6' },
    fonts: { display: { family: 'Fraunces', weight: 600 }, script: { family: 'Dancing Script', weight: 500 }, caps: { family: 'Be Vietnam Pro', weight: 500 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    palettes: [{ id: 'ruby', name: 'Hồng ngọc (40 năm)', colors: { paper: '#F3E6E4', ink: '#4A1E24', accent: '#A4343A' } }, { id: 'golden', name: 'Vàng (50 năm)', colors: { paper: '#F4EDDC', ink: '#3A2E1E', accent: '#B8913F' } }],
    fields: [f.guest(), f.text('years', 'Số năm', '25', 3, true), f.text('hosts', 'Hai vợ chồng', 'Lê Hoàng & Nguyễn Mai', 60, true), f.text('span', 'Năm cưới — nay', '2002 — 2027', 20), f.text('date', 'Ngày & giờ', 'Chủ nhật 08.08.2027 · 18:00', 60, true), f.text('venue', 'Địa điểm', 'Nhà hàng Sen Tây Hồ', 80, true), f.address('address', 'Địa chỉ', '614 Lạc Long Quân, Hà Nội'), f.eventAt('2027-08-08T18:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          text('guest', 'Thân mời {{guest}}', [10, 10, 85, 5], { font: 'body', size: 6.5, editable: true }),
          ornament('laurel', 'laurel-pair', [12.5, 20, 80, 51], { ink: 'token:accent', accent: 'token:accent', finish: 'silver-foil' }),
          text('years', '25', [27.5, 25, 50, 34], { font: 'display', size: 70, tracking: -0.03, leading: 1, field: 'years' }),
          text('together', 'năm bên nhau', [10, 67, 85, 9], { font: 'script', size: 17, color: 'token:accent', editable: true }),
          text('hosts', 'Lê Hoàng & Nguyễn Mai', [10, 82, 85, 9], { font: 'display', size: 13, field: 'hosts' }),
          text('span', '2002 — 2027', [10, 92, 85, 5], { font: 'caps', size: 6.5, tracking: 0.4, color: 'token:accent', field: 'span' }),
          rule('rule', 45, 104, 15, 'token:ink'),
          text('date', 'Chủ nhật 08.08.2027 · 18:00', [10, 110, 85, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.15, field: 'date' }),
          text('venue', 'Nhà hàng Sen Tây Hồ', [10, 117, 85, 6], { font: 'display', size: 10, field: 'venue' }),
          text('address', '614 Lạc Long Quân, Hà Nội', [10, 124, 85, 5], { font: 'body', size: 6, field: 'address' }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Kỷ niệm ngày cưới', headline: ['hosts'], milestones: [{ date: '2002', title: 'Ngày cưới' }, { date: '2005', title: 'Đón con đầu lòng' }, { date: '2016', title: 'Ngôi nhà mới' }, { date: '2027', title: 'Hai mươi lăm năm' }], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#EFE8DD', dark: '#3B2F2A', accent: '#9AA0A6', enter: 'ink-bleed', ornament: 'orn:laurel-pair' },
  },
  experience: envelopeExperience({ paper: '#EFE8DD', envelope: '#D9D6D2', seal: { type: 'wax', color: '#8C9196' }, lighting: 'gallery', surface: 'walnut' }),
};

const thuocPhim: TemplateSpec = {
  code: 'ANN-PHIM-02',
  slug: 'thuoc-phim-polaroid',
  name: 'Thước Phim — Polaroid',
  category: 'anniversary',
  description: 'Một tấm polaroid với dòng chú thích viết tay, màu phim cũ và chữ serif ấm áp.',
  artDirection: 'Hoài niệm: ảnh là kỷ vật, chữ như ghi chú phía sau tấm ảnh.',
  styleTags: ['photo', 'vintage', 'nostalgic'],
  tags: ['polaroid', 'ảnh phim', 'hoài niệm'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 58,
  price: { digital: 350000, print: { unit: 20000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#E9E3D7', ink: '#2A2522', accent: '#C2552F', card: '#FBFAF6' },
    fonts: { display: { family: 'Fraunces', weight: 400, style: 'italic' }, hand: { family: 'Dancing Script', weight: 500 }, caps: { family: 'Be Vietnam Pro', weight: 500 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    fields: [f.guest(), f.text('caption', 'Chú thích ảnh', 'Mười năm, vẫn là em', 40), f.text('title', 'Dịp kỷ niệm', 'Kỷ niệm 10 năm ngày cưới', 60, true), f.text('hosts', 'Hai vợ chồng', 'Tuấn & Vy', 60, true), f.text('date', 'Ngày & giờ', '19:00 · 14.02.2027', 60, true), f.text('venue', 'Địa điểm', 'Bếp nhà mình', 80, true), f.address('address', 'Địa chỉ', '41 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh'), f.eventAt('2027-02-14T19:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('polaroid', [15, 11, 75, 85], { fill: 'token:card' }),
          photo('photo', [20, 16, 65, 62], 'Ảnh kỷ niệm', 'rect', { filter: 'film' }),
          text('caption', 'Mười năm, vẫn là em', [20, 81, 65, 11], { font: 'hand', size: 15, field: 'caption' }),
          text('title', 'Kỷ niệm 10 năm ngày cưới', [10, 102, 85, 9], { font: 'display', size: 15, field: 'title' }),
          text('hosts', 'Tuấn & Vy', [10, 112, 85, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.3, color: 'token:accent', field: 'hosts' }),
          text('date', '19:00 · 14.02.2027', [10, 120, 85, 5], { font: 'body', size: 7.5, field: 'date' }),
          text('venue', 'Bếp nhà mình', [10, 126, 85, 5], { font: 'display', size: 9, field: 'venue' }),
          text('address', '41 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', [10, 132, 85, 4.5], { font: 'body', size: 5.5, field: 'address' }),
          text('guest', 'Thân mời {{guest}}', [10, 137.5, 85, 4.5], { font: 'body', size: 5.5, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Thước phim của chúng mình', headline: ['hosts'], milestones: [{ date: '2017', title: 'Ngày cưới' }, { date: '2020', title: 'Chuyến đi xa đầu tiên' }, { date: '2027', title: 'Mười năm' }], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#E9E3D7', dark: '#2A2522', accent: '#C2552F', enter: 'fade' },
  },
};

/* ───────────────────────── birthday ───────────────────────── */

const baMuoi: TemplateSpec = {
  code: 'BDAY-POP-01',
  slug: 'ba-muoi-poster',
  name: 'Ba Mươi — Poster',
  category: 'birthday',
  description: 'Con số tuổi khổng lồ, pháo giấy và khối màu san hô: một tấm poster tiệc đúng nghĩa.',
  artDirection: 'Đồ hoạ poster đậm, chữ grotesque nén, tương phản màu mạnh, năng lượng cao.',
  styleTags: ['bold', 'playful', 'colorful'],
  tags: ['sinh nhật tuổi 30', 'poster', 'pháo giấy'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 79,
  price: { digital: 290000, print: { unit: 16000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#FFF4E0', ink: '#1F1B4D', accent: '#FF6B4A', sun: '#FFC24B' },
    fonts: { display: { family: 'Bricolage Grotesque', weight: 800 }, body: { family: 'Be Vietnam Pro', weight: 500 } },
    palettes: [{ id: 'mint', name: 'Bạc hà', colors: { paper: '#ECF7F1', ink: '#123B33', accent: '#2BB38A', sun: '#FFB703' } }, { id: 'lilac', name: 'Tím oải hương', colors: { paper: '#F3EEFF', ink: '#2A1B4D', accent: '#8A5CF6', sun: '#FF8FB1' } }],
    fields: [f.guest(), f.text('age', 'Tuổi', '30', 3, true), f.name('honoree', 'Người được chúc mừng', 'Khánh Linh'), f.text('date', 'Ngày', 'Thứ sáu · 10.09.2027', 60, true), f.text('time_venue', 'Giờ & địa điểm', '20:00 · Rooftop Saigon Oi', 80, true), f.address('address', 'Địa chỉ', '22 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh'), f.eventAt('2027-09-10T20:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('confetti', 'confetti', [0, 0, 105, 70], { ink: 'token:accent', accent: 'token:sun', fill: 'token:ink' }),
          text('age', '30', [3, 10, 99, 62], { font: 'display', size: 160, tracking: -0.06, leading: 0.9, field: 'age' }),
          text('label', 'Tiệc sinh nhật', [8, 72, 89, 8], { font: 'display', size: 14, transform: 'uppercase', tracking: 0.02, color: 'token:accent' }),
          text('honoree', 'Khánh Linh', [8, 81, 89, 11], { font: 'display', size: 19, field: 'honoree' }),
          rect('band', [-3, 96, 111, 55], { fill: 'token:accent' }),
          text('date', 'Thứ sáu · 10.09.2027', [8, 102, 89, 6], { font: 'body', size: 9.5, color: 'token:paper', field: 'date' }),
          text('time-venue', '20:00 · Rooftop Saigon Oi', [8, 109, 89, 6], { font: 'body', size: 9.5, color: 'token:paper', field: 'time_venue' }),
          text('address', '22 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh', [8, 117, 89, 9], { font: 'body', size: 6.5, color: 'token:paper', leading: 1.35, field: 'address', maxLines: 2 }),
          text('guest', 'Hẹn gặp {{guest}}!', [8, 130, 89, 7], { font: 'display', size: 10, color: 'token:sun', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Một bữa tiệc, ba mươi ngọn nến', headline: ['honoree'], people: [{ role: 'Nhân vật chính', field: 'honoree' }], details: ['date', 'time_venue', 'address'], venueField: 'address' },
    look: { light: '#FFF4E0', dark: '#1F1B4D', accent: '#FF6B4A', enter: 'zoom-through', ornament: 'orn:confetti' },
  },
};

const soiree: TemplateSpec = {
  code: 'BDAY-SOIREE-02',
  slug: 'soiree-ly-champagne',
  name: 'Soirée — Ly Champagne',
  category: 'birthday',
  description: 'Hai ly champagne ép kim trên nền đen ấm, chữ Cormorant nghiêng: sinh nhật kiểu dạ tiệc.',
  artDirection: 'Tối, ấm, nhiều khoảng thở; ánh kim là nguồn sáng duy nhất.',
  styleTags: ['luxury', 'dark', 'foil'],
  tags: ['sinh nhật 40', 'champagne', 'dạ tiệc'],
  formats: { print: true, digital: true, story: false, threeD: true },
  popularity: 66,
  price: { digital: 390000, print: { unit: 28000, min: 30 } },
  defaultFinish: ['fin-gold-foil'],
  design: design({
    size: SIZES.square,
    colors: { paper: '#17130F', ink: '#F3E9D2', accent: '#D6B370' },
    fonts: { display: { family: 'Cormorant Garamond', weight: 500, style: 'italic' }, caps: { family: 'Montserrat', weight: 500 }, body: { family: 'Montserrat', weight: 300 } },
    fields: [f.guest(), f.name('honoree', 'Người được chúc mừng', 'Hoàng Nam'), f.text('occasion', 'Dịp', 'mừng sinh nhật tuổi bốn mươi', 60, true), f.text('date', 'Ngày & giờ', 'Thứ bảy 23.10.2027 · 19:30', 60, true), f.text('venue', 'Địa điểm', 'Le Club, Sofitel Legend Metropole', 80, true), f.address('address', 'Địa chỉ', '15 Ngô Quyền, Hoàn Kiếm, Hà Nội'), f.eventAt('2027-10-23T19:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('sparkle-a', 'sparkles', [10, 10, 40, 24], { ink: 'token:accent', accent: 'token:ink', optional: true }),
          ornament('sparkle-b', 'sparkles', [90, 104, 40, 24], { ink: 'token:accent', accent: 'token:ink', optional: true }),
          ornament('glasses', 'champagne', [45, 12, 50, 50], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil' }),
          text('invite', 'Mời bạn đến dự', [15, 67, 110, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.42 }),
          text('honoree', 'Hoàng Nam', [15, 74, 110, 16], { font: 'display', size: 32, field: 'honoree' }),
          text('occasion', 'mừng sinh nhật tuổi bốn mươi', [15, 91, 110, 8], { font: 'display', size: 13, color: 'token:accent', field: 'occasion' }),
          ornament('divider', 'divider-flourish', [45, 101, 50, 5], { ink: 'token:accent', accent: 'token:accent' }),
          text('date', 'Thứ bảy 23.10.2027 · 19:30', [15, 109, 110, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.25, field: 'date' }),
          text('venue', 'Le Club, Sofitel Legend Metropole', [15, 115.5, 110, 5], { font: 'body', size: 7, field: 'venue' }),
          text('address', '15 Ngô Quyền, Hoàn Kiếm, Hà Nội', [15, 121, 110, 4.5], { font: 'body', size: 5.5, field: 'address' }),
          text('guest', '{{guest}}', [15, 127, 110, 5], { font: 'display', size: 9, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  experience: envelopeExperience({ paper: '#17130F', envelope: '#26201A', flap: 'straight', seal: { type: 'wax', color: '#D6B370' }, lighting: 'candlelight', surface: 'velvet', edge: 'gilded', edgeColor: '#D6B370' }),
};

/* ───────────────────────── first birthday ───────────────────────── */

const bongBay: TemplateSpec = {
  code: 'ONE-BONGBAY-01',
  slug: 'bong-bay-thoi-noi',
  name: 'Bóng Bay — Thôi Nôi',
  category: 'first-birthday',
  description: 'Huy hiệu viền vỏ sò, chùm bóng bay pastel và chữ tròn Baloo cho bé tròn một tuổi.',
  artDirection: 'Ngây thơ, mềm, bo tròn mọi góc; màu kẹo pastel nhưng chữ vẫn rõ ràng.',
  styleTags: ['playful', 'pastel', 'kids'],
  tags: ['thôi nôi', 'bóng bay', 'em bé'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 74,
  price: { digital: 290000, print: { unit: 15000, min: 30 } },
  defaultFinish: ['fin-round-corners'],
  design: design({
    size: SIZES.square,
    colors: { paper: '#FDF6EE', ink: '#3D4A6B', accent: '#F2A7A0', sky: '#CFE3F3', sun: '#F6D27A' },
    fonts: { display: { family: 'Baloo 2', weight: 700 }, body: { family: 'Be Vietnam Pro', weight: 400 } },
    palettes: [{ id: 'boy', name: 'Xanh biển', colors: { paper: '#F3F8FC', ink: '#22416B', accent: '#7FB3E0', sky: '#E2F0D9', sun: '#F6D27A' } }],
    fields: [f.guest(), f.name('honoree', 'Tên bé', 'Bé Na'), f.text('date', 'Ngày & giờ', '10:00 · Chủ nhật 06.06.2027', 60, true), f.text('venue', 'Địa điểm', 'Nhà hàng Gánh Bông', 80, true), f.address('address', 'Địa chỉ', '17 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh'), f.eventAt('2027-06-06T10:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('badge', 'border-scallop', [8, 8, 124, 124], { ink: 'token:accent', accent: 'token:sun', fill: 'token:sky' }),
          ornament('balloons', 'balloons', [96, 4, 36, 45], { ink: 'token:ink', accent: 'token:accent', fill: 'token:sun', rotation: 10 }),
          text('eyebrow', 'Mừng thôi nôi', [25, 28, 90, 8], { font: 'display', size: 12, color: 'token:accent' }),
          text('honoree', 'Bé Na', [20, 37, 100, 20], { font: 'display', size: 38, field: 'honoree' }),
          text('age', 'tròn một tuổi', [20, 57, 100, 9], { font: 'display', size: 15, editable: true }),
          text('date', '10:00 · Chủ nhật 06.06.2027', [25, 74, 90, 6], { font: 'body', size: 8, field: 'date' }),
          text('venue', 'Nhà hàng Gánh Bông', [25, 81, 90, 6], { font: 'display', size: 10, field: 'venue' }),
          text('address', '17 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh', [28, 88, 84, 9], { font: 'body', size: 6.5, leading: 1.35, field: 'address', maxLines: 2 }),
          text('guest', 'Mời {{guest}} đến chung vui', [25, 102, 90, 6], { font: 'body', size: 7, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Tròn một năm yêu thương', headline: ['honoree'], people: [{ role: 'Nhân vật chính', field: 'honoree' }], milestones: [{ date: 'Tháng 1', title: 'Chào đời' }, { date: 'Tháng 6', title: 'Biết lẫy' }, { date: 'Tháng 12', title: 'Những bước đi đầu tiên' }], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#FDF6EE', dark: '#3D4A6B', accent: '#F2A7A0', enter: 'slide-up', ornament: 'orn:balloons' },
  },
};

/* ───────────────────────── baby shower ───────────────────────── */

const trangNho: TemplateSpec = {
  code: 'BABY-TRANG-01',
  slug: 'trang-nho-baby-shower',
  name: 'Trăng Nhỏ — Baby Shower',
  category: 'baby-shower',
  description: 'Vầng trăng và sao ép kim trên bầu trời chuyển sắc xanh đêm, chữ thảo Dancing Script dịu dàng.',
  artDirection: 'Ru ngủ: chuyển sắc trời đêm, một vầng trăng, chữ nhỏ và nhẹ.',
  styleTags: ['dreamy', 'gradient', 'foil'],
  tags: ['baby shower', 'trăng sao', 'em bé'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 52,
  price: { digital: 320000, print: { unit: 18000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#1E2A4A', night: '#3B4A78', ink: '#F5EBD7', accent: '#E8C77E' },
    fonts: { display: { family: 'Dancing Script', weight: 600 }, caps: { family: 'Josefin Sans', weight: 400 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    fields: [f.guest(), f.name('honoree', 'Lời chào đón', 'bé con của Mai & Tuấn'), f.text('date', 'Ngày & giờ', '15:00 · Thứ bảy 15.05.2027', 60, true), f.text('venue', 'Địa điểm', 'The Nest Café', 80, true), f.address('address', 'Địa chỉ', '5 Xuân Diệu, Tây Hồ, Hà Nội'), f.eventAt('2027-05-15T15:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: linear(180, 'token:paper', 'token:night'),
        layers: [
          ornament('moon', 'moon-stars', [17.5, 14, 70, 56], { ink: 'token:accent', accent: 'token:ink', fill: 'token:paper', finish: 'gold-foil' }),
          text('eyebrow', 'Baby shower', [10, 75, 85, 6], { font: 'caps', size: 8, transform: 'uppercase', tracking: 0.45, color: 'token:accent' }),
          text('welcome', 'Cùng chào đón', [10, 83, 85, 5], { font: 'body', size: 7.5 }),
          text('honoree', 'bé con của Mai & Tuấn', [8, 89, 89, 15], { font: 'display', size: 21, field: 'honoree' }),
          text('date', '15:00 · Thứ bảy 15.05.2027', [10, 110, 85, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.2, field: 'date' }),
          text('venue', 'The Nest Café', [10, 117, 85, 5], { font: 'body', size: 8, field: 'venue' }),
          text('address', '5 Xuân Diệu, Tây Hồ, Hà Nội', [10, 123, 85, 5], { font: 'body', size: 6, field: 'address' }),
          text('guest', 'Thân mời {{guest}}', [10, 131, 85, 6], { font: 'display', size: 11, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Một vầng trăng nhỏ sắp đến', headline: ['honoree'], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#F5EBD7', dark: '#1E2A4A', accent: '#E8C77E', enter: 'fade', ornament: 'orn:moon-stars' },
  },
};

/* ───────────────────────── graduation ───────────────────────── */

const vinhDanh: TemplateSpec = {
  code: 'GRAD-VINHDANH-01',
  slug: 'vinh-danh-tot-nghiep',
  name: 'Vinh Danh — Học Thuật',
  category: 'graduation',
  description: 'Khung kép kiểu bằng tốt nghiệp, mũ cử nhân và tên viết bằng chữ thảo trang trọng.',
  artDirection: 'Học thuật cổ điển: navy và vàng đồng, serif EB Garamond, đối xứng như một văn bằng.',
  styleTags: ['classic', 'academic', 'formal'],
  tags: ['tốt nghiệp', 'văn bằng', 'mũ cử nhân'],
  formats: { print: true, digital: true, story: true, threeD: true },
  popularity: 77,
  price: { digital: 290000, print: { unit: 17000, min: 30 } },
  defaultFinish: ['fin-gold-foil'],
  design: design({
    size: SIZES.a6Landscape,
    colors: { paper: '#F7F4EC', ink: '#1B2A4A', accent: '#B8963E' },
    fonts: { display: { family: 'Great Vibes', weight: 400 }, caps: { family: 'EB Garamond', weight: 600 }, body: { family: 'EB Garamond', weight: 400, style: 'italic' } },
    palettes: [{ id: 'crimson', name: 'Đỏ đô', colors: { paper: '#F8F2EC', ink: '#6B1A24', accent: '#B8963E' } }],
    fields: [f.guest(), f.name('honoree', 'Tân cử nhân', 'Phạm Gia Bảo'), f.text('degree', 'Bằng cấp', 'Cử nhân Kiến trúc · Khoá 2022 – 2027', 80, true), f.text('school', 'Trường', 'Trường Đại học Kiến trúc Hà Nội', 80, true), f.text('date', 'Ngày & giờ', '09:00 · Thứ bảy 26.06.2027', 60, true), f.text('venue', 'Địa điểm', 'Hội trường lớn, Km 10 Nguyễn Trãi', 80, true), f.eventAt('2027-06-26T09:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('frame-outer', [6, 6, 136, 93], { stroke: 'token:ink', strokeWidth: 0.6 }),
          rect('frame-inner', [8.5, 8.5, 131, 88], { stroke: 'token:accent', strokeWidth: 0.25 }),
          ornament('cap', 'grad-cap', [60, 12, 28, 19.6], { ink: 'token:ink', accent: 'token:accent', fill: 'token:ink', finish: 'gold-foil' }),
          text('eyebrow', 'Lễ tốt nghiệp', [14, 35, 120, 6], { font: 'caps', size: 9, transform: 'uppercase', tracking: 0.35 }),
          text('guest', 'Trân trọng kính mời {{guest}}', [14, 42, 120, 5], { font: 'body', size: 7, color: 'token:accent', editable: true }),
          text('honoree', 'Phạm Gia Bảo', [14, 48, 120, 15], { font: 'display', size: 32, field: 'honoree' }),
          text('degree', 'Cử nhân Kiến trúc · Khoá 2022 – 2027', [14, 64, 120, 5], { font: 'body', size: 8, field: 'degree' }),
          text('school', 'Trường Đại học Kiến trúc Hà Nội', [14, 70, 120, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.2, field: 'school' }),
          rule('rule', 64, 78, 20),
          text('date', '09:00 · Thứ bảy 26.06.2027', [14, 81, 120, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.15, field: 'date' }),
          text('venue', 'Hội trường lớn, Km 10 Nguyễn Trãi', [14, 87, 120, 5], { font: 'body', size: 7, field: 'venue' }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Khép lại một chặng', headline: ['honoree'], people: [{ role: 'Tân cử nhân', field: 'honoree' }], milestones: [{ date: '2022', title: 'Năm nhất' }, { date: '2025', title: 'Đồ án đầu tiên' }, { date: '2027', title: 'Tốt nghiệp' }], details: ['date', 'venue', 'school'], venueField: 'venue' },
    look: { light: '#F7F4EC', dark: '#1B2A4A', accent: '#B8963E', enter: 'curtain', ornament: 'orn:grad-cap' },
  },
  experience: envelopeExperience({ paper: '#F7F4EC', envelope: '#1B2A4A', flap: 'straight', seal: { type: 'wax', color: '#B8963E' }, lighting: 'gallery', surface: 'walnut' }),
};

const chuongMoi: TemplateSpec = {
  code: 'GRAD-CHUONGMOI-02',
  slug: 'chuong-moi-hien-dai',
  name: 'Chương Mới — Hiện Đại',
  category: 'graduation',
  description: 'Năm tốt nghiệp in khổ lớn tràn mép, ảnh chân dung và cột chữ căn trái theo lưới.',
  artDirection: 'Swiss modern: lưới, căn trái, một con số khổng lồ làm điểm nhấn màu.',
  styleTags: ['modern', 'bold', 'photo'],
  tags: ['tốt nghiệp', 'hiện đại', 'ảnh chân dung'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 61,
  price: { digital: 260000, print: { unit: 15000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#E8ECE4', ink: '#18241B', accent: '#D9562B' },
    fonts: { display: { family: 'Fraunces', weight: 800 }, body: { family: 'Montserrat', weight: 400 }, caps: { family: 'Montserrat', weight: 600 } },
    palettes: [{ id: 'ink', name: 'Mực xanh', colors: { paper: '#EEF1F6', ink: '#14213D', accent: '#3A6FF8' } }],
    fields: [f.guest(), f.text('year', 'Năm', "'27", 4, true), f.name('honoree', 'Tên bạn', 'Trần Minh Anh'), f.text('degree', 'Ngành học', 'Thạc sĩ Thiết kế Đồ hoạ, Đại học RMIT', 80, true), f.text('date', 'Ngày & giờ', '18:00 · Thứ sáu 16.07.2027', 60, true), f.text('venue', 'Địa điểm', 'Không gian Sáng tạo The Factory', 80, true), f.address('address', 'Địa chỉ', '15 Nguyễn Ư Dĩ, Thảo Điền, TP. Hồ Chí Minh'), f.eventAt('2027-07-16T18:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          text('year', "'27", [-1, 4, 106, 52], { font: 'display', size: 150, align: 'left', tracking: -0.06, leading: 0.9, color: 'token:accent', field: 'year' }),
          photo('portrait', [10, 56, 40, 52], 'Ảnh chân dung', 'rect', { filter: 'mono' }),
          text('label', 'Tốt nghiệp', [55, 57, 40, 9], { font: 'display', size: 16, align: 'left' }),
          text('honoree', 'Trần Minh Anh', [55, 68, 40, 18], { font: 'caps', size: 11, align: 'left', leading: 1.15, field: 'honoree', maxLines: 2 }),
          text('degree', 'Thạc sĩ Thiết kế Đồ hoạ, Đại học RMIT', [55, 89, 40, 14], { font: 'body', size: 6.5, align: 'left', leading: 1.4, field: 'degree', maxLines: 3 }),
          rule('rule', 10, 114, 85, 'token:ink', 0.3),
          text('date', '18:00 · Thứ sáu 16.07.2027', [10, 118, 85, 5], { font: 'caps', size: 7, align: 'left', transform: 'uppercase', tracking: 0.12, field: 'date' }),
          text('venue', 'Không gian Sáng tạo The Factory', [10, 124.5, 85, 5], { font: 'body', size: 7, align: 'left', field: 'venue' }),
          text('address', '15 Nguyễn Ư Dĩ, Thảo Điền, TP. Hồ Chí Minh', [10, 130, 60, 5], { font: 'body', size: 5.5, align: 'left', field: 'address' }),
          text('guest', 'Gửi {{guest}}', [60, 130, 35, 5], { font: 'body', size: 5.5, align: 'right', color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Chương mới bắt đầu', headline: ['honoree'], people: [{ role: 'Tân thạc sĩ', field: 'honoree' }], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#E8ECE4', dark: '#18241B', accent: '#D9562B', enter: 'slide-up' },
  },
};

/* ───────────────────────── housewarming ───────────────────────── */

const chiaKhoa: TemplateSpec = {
  code: 'HOME-CHIAKHOA-01',
  slug: 'chia-khoa-tan-gia',
  name: 'Chìa Khoá — Tân Gia',
  category: 'housewarming',
  description: 'Ngôi nhà nhỏ và chiếc chìa khoá trên nền giấy kraft, chữ Josefin in hoa rắn rỏi.',
  artDirection: 'Thủ công, mộc: hai màu mực như in risograph trên giấy kraft.',
  styleTags: ['handcrafted', 'kraft', 'minimal'],
  tags: ['tân gia', 'nhà mới', 'kraft'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 55,
  price: { digital: 250000, print: { unit: 14000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#E9DCC6', ink: '#2F3B2F', accent: '#C4552D' },
    fonts: { display: { family: 'Josefin Sans', weight: 700 }, body: { family: 'Lora', weight: 400 }, italic: { family: 'Lora', weight: 400, style: 'italic' } },
    fields: [f.guest(), f.text('hosts', 'Gia chủ', 'Gia đình Hải & Ngân', 60, true), f.address('address', 'Địa chỉ nhà mới', 'Căn 12A05, Toà Lotus, 2 Tôn Thất Thuyết, Cầu Giấy, Hà Nội'), f.text('date', 'Ngày & giờ', '11:30 · Chủ nhật 12.09.2027', 60, true), f.eventAt('2027-09-12T11:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('house', 'house-key', [22.5, 14, 60, 53.3], { ink: 'token:ink', accent: 'token:accent', fill: 'token:paper' }),
          text('title', 'Tân gia', [10, 72, 85, 16], { font: 'display', size: 34, transform: 'uppercase', tracking: 0.08 }),
          text('subtitle', 'Nhà mới, mời bạn ghé chơi', [10, 89, 85, 6], { font: 'italic', size: 9, color: 'token:accent', editable: true }),
          text('hosts', 'Gia đình Hải & Ngân', [10, 97, 85, 8], { font: 'body', size: 11, field: 'hosts' }),
          text('address', 'Căn 12A05, Toà Lotus, 2 Tôn Thất Thuyết, Cầu Giấy, Hà Nội', [12, 108, 81, 11], { font: 'display', size: 7, transform: 'uppercase', tracking: 0.1, leading: 1.5, field: 'address', maxLines: 2 }),
          rule('rule', 45, 122, 15, 'token:accent', 0.35),
          text('date', '11:30 · Chủ nhật 12.09.2027', [10, 125, 85, 5], { font: 'body', size: 8, field: 'date' }),
          text('guest', 'Thân mời {{guest}}', [10, 132, 85, 5], { font: 'italic', size: 7, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Cửa đã mở', headline: ['hosts'], storyTitle: 'Ngôi nhà của chúng mình', details: ['date', 'address'], venueField: 'address' },
    look: { light: '#E9DCC6', dark: '#2F3B2F', accent: '#C4552D', enter: 'slide-up', ornament: 'orn:house-key' },
  },
};

/* ───────────────────────── corporate ───────────────────────── */

const nhipDieu: TemplateSpec = {
  code: 'CORP-NHIPDIEU-01',
  slug: 'nhip-dieu-hoi-nghi',
  name: 'Nhịp Điệu — Hội Nghị',
  category: 'corporate-event',
  description: 'Bố cục vé sự kiện: cuống vé tối màu mang tên khách, thân vé là lưới thông tin ba cột.',
  artDirection: 'Hệ thống nhận diện: sans-serif đậm, lưới chặt, một màu thương hiệu dễ đổi.',
  styleTags: ['corporate', 'modern', 'ticket'],
  tags: ['hội nghị', 'sự kiện doanh nghiệp', 'vé mời'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 63,
  price: { digital: 590000, print: { unit: 12000, min: 100 } },
  design: design({
    size: SIZES.a6Landscape,
    colors: { paper: '#F4F4F1', ink: '#111418', accent: '#2F5BEA' },
    fonts: { display: { family: 'Montserrat', weight: 700 }, body: { family: 'Be Vietnam Pro', weight: 400 }, caps: { family: 'Be Vietnam Pro', weight: 600 } },
    palettes: [{ id: 'forest', name: 'Rừng', colors: { paper: '#F2F4EF', ink: '#0F1A14', accent: '#1F8A5B' } }, { id: 'ember', name: 'Than hồng', colors: { paper: '#F6F3EF', ink: '#17110E', accent: '#E0592A' } }],
    fields: [f.guest(), f.text('company', 'Đơn vị tổ chức', 'Atelier Studio', 40, true), f.text('event', 'Tên sự kiện', 'Hội nghị Đối tác 2027', 60, true), f.text('tagline', 'Chủ đề', 'Cùng nhau kiến tạo chặng tăng trưởng tiếp theo', 100), f.text('date', 'Ngày', '15.04.2027', 30, true), f.time('time', 'Giờ', '08:30'), f.text('venue', 'Địa điểm', 'GEM Center, Hội trường Ruby', 80, true), f.address('address', 'Địa chỉ', '8 Nguyễn Bỉnh Khiêm, Quận 1, TP. Hồ Chí Minh'), f.eventAt('2027-04-15T08:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('stub', [-3, -3, 46, 111], { fill: 'token:ink' }),
          text('stub-label', 'Thư mời', [5, 10, 33, 4], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.35, color: 'token:accent', align: 'left' }),
          text('company', 'Atelier Studio', [5, 16, 33, 14], { font: 'display', size: 11, align: 'left', color: 'token:paper', leading: 1.1, field: 'company', maxLines: 2 }),
          ornament('waves', 'waves', [5, 62, 33, 8.3], { ink: 'token:accent', accent: 'token:accent' }),
          text('guest-label', 'Dành cho', [5, 80, 33, 4], { font: 'caps', size: 5, transform: 'uppercase', tracking: 0.3, color: 'token:paper', align: 'left', opacity: 0.6 }),
          text('guest', '{{guest}}', [5, 85, 33, 10], { font: 'display', size: 8.5, align: 'left', color: 'token:paper', leading: 1.15, editable: true, maxLines: 2 }),
          rect('perforation', [43, 0, 0.3, 105], { fill: 'token:accent', opacity: 0.5 }),
          text('event', 'Hội nghị Đối tác 2027', [52, 12, 86, 22], { font: 'display', size: 20, align: 'left', leading: 1.05, field: 'event', maxLines: 2 }),
          text('tagline', 'Cùng nhau kiến tạo chặng tăng trưởng tiếp theo', [52, 36, 86, 10], { font: 'body', size: 7.5, align: 'left', leading: 1.4, field: 'tagline', maxLines: 2 }),
          rule('rule', 52, 52, 86, 'token:ink', 0.3),
          text('date-label', 'Ngày', [52, 56, 26, 4], { font: 'caps', size: 5, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          text('date', '15.04.2027', [52, 61, 26, 7], { font: 'display', size: 10, align: 'left', field: 'date' }),
          text('time-label', 'Giờ', [80, 56, 22, 4], { font: 'caps', size: 5, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          text('time', '08:30', [80, 61, 22, 7], { font: 'display', size: 10, align: 'left', field: 'time' }),
          text('venue-label', 'Địa điểm', [104, 56, 34, 4], { font: 'caps', size: 5, transform: 'uppercase', tracking: 0.3, color: 'token:accent', align: 'left' }),
          text('venue', 'GEM Center, Hội trường Ruby', [104, 61, 34, 11], { font: 'caps', size: 6.5, align: 'left', leading: 1.3, field: 'venue', maxLines: 2 }),
          text('address', '8 Nguyễn Bỉnh Khiêm, Quận 1, TP. Hồ Chí Minh', [52, 84, 86, 5], { font: 'body', size: 6, align: 'left', field: 'address' }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Thư mời sự kiện', headline: ['event'], schedule: [{ date: '08:30', title: 'Đón khách & check-in' }, { date: '09:00', title: 'Phát biểu khai mạc' }, { date: '10:30', title: 'Phiên thảo luận' }, { date: '12:00', title: 'Tiệc trưa kết nối' }], details: ['date', 'time', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#F4F4F1', dark: '#111418', accent: '#2F5BEA', enter: 'slide-up' },
  },
};

/* ───────────────────────── grand opening ───────────────────────── */

const hongPhat: TemplateSpec = {
  code: 'OPEN-HONGPHAT-01',
  slug: 'hong-phat-khai-truong',
  name: 'Hồng Phát — Khai Trương',
  category: 'grand-opening',
  description: 'Nền đỏ may mắn, tia nắng vàng toả từ trung tâm, đèn lồng hai bên và mây lành dưới chân.',
  artDirection: 'Lễ hội phương Đông: đối xứng, ấm, nhiều lớp hoạ tiết nhưng chữ vẫn dứt khoát.',
  styleTags: ['vietnamese', 'festive', 'bold'],
  tags: ['khai trương', 'hồng phát', 'đèn lồng'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 69,
  price: { digital: 350000, print: { unit: 13000, min: 100 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#B3121B', ink: '#FBE7B5', accent: '#E9B949', deep: '#7E0B11' },
    fonts: { display: { family: 'Playfair Display', weight: 700 }, body: { family: 'Be Vietnam Pro', weight: 500 }, caps: { family: 'Be Vietnam Pro', weight: 700 } },
    fields: [f.guest(), f.text('brand', 'Tên cửa hàng', 'Trà Quán Mộc', 40, true), f.text('tagline', 'Lời giới thiệu', 'Trà ngon, bánh mộc, chuyện vui', 80), f.text('date', 'Ngày & giờ', '08:08 · Thứ hai 08.03.2027', 60, true), f.address('address', 'Địa chỉ', '68 Hàng Gai, Hoàn Kiếm, Hà Nội'), f.eventAt('2027-03-08T08:08:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: radial([0.5, 0.35], '#C8202A', 'token:paper', 'token:deep'),
        layers: [
          ornament('rays', 'sunburst', [-17.5, -18, 140, 140], { ink: 'token:accent', accent: 'token:accent', fill: '#00000000', opacity: 0.22 }),
          ornament('lantern-l', 'lantern', [7, -2, 17, 36], { ink: 'token:accent', accent: 'token:accent', fill: '#E0352C' }),
          ornament('lantern-r', 'lantern', [81, -2, 17, 36], { ink: 'token:accent', accent: 'token:accent', fill: '#E0352C' }),
          text('title', 'Khai trương', [8, 38, 89, 16], { font: 'display', size: 30, color: 'token:accent' }),
          text('subtitle', 'Hồng phát', [10, 54, 85, 7], { font: 'caps', size: 10, transform: 'uppercase', tracking: 0.5 }),
          text('brand', 'Trà Quán Mộc', [10, 66, 85, 14], { font: 'display', size: 22, field: 'brand' }),
          text('tagline', 'Trà ngon, bánh mộc, chuyện vui', [10, 81, 85, 6], { font: 'body', size: 7.5, field: 'tagline' }),
          text('date', '08:08 · Thứ hai 08.03.2027', [10, 92, 85, 6], { font: 'caps', size: 8, transform: 'uppercase', tracking: 0.12, color: 'token:accent', field: 'date' }),
          text('address', '68 Hàng Gai, Hoàn Kiếm, Hà Nội', [12, 99, 81, 9], { font: 'body', size: 7, leading: 1.35, field: 'address', maxLines: 2 }),
          text('guest', 'Hân hạnh đón tiếp {{guest}}', [10, 110, 85, 5], { font: 'body', size: 6.5, color: 'token:accent', editable: true }),
          ornament('cloud-l', 'auspicious-cloud', [-6, 121, 55, 22.5], { ink: 'token:accent', accent: 'token:accent', fill: 'token:deep', opacity: 0.9 }),
          ornament('cloud-r', 'auspicious-cloud', [56, 124, 55, 22.5], { ink: 'token:accent', accent: 'token:accent', fill: 'token:deep', opacity: 0.9 }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Khai trương hồng phát', headline: ['brand'], storyTitle: 'Câu chuyện thương hiệu', details: ['date', 'address'], venueField: 'address' },
    look: { light: '#FBE7B5', dark: '#B3121B', accent: '#E9B949', enter: 'curtain', ornament: 'orn:lantern' },
  },
};

/* ───────────────────────── gala ───────────────────────── */

const daTiec: TemplateSpec = {
  code: 'GALA-HOINGO-01',
  slug: 'hoi-ngo-da-tiec',
  name: 'Hội Ngộ — Dạ Tiệc',
  category: 'gala',
  description: 'Bốn góc quạt Art Deco ép kim, bậc thang hình học và tên sự kiện in hoa mảnh trên nền đen.',
  artDirection: 'Khung khép kín, đối xứng bốn chiều, kim loại trên đen: trang trọng tuyệt đối.',
  styleTags: ['art-deco', 'luxury', 'dark', 'foil'],
  tags: ['dạ tiệc', 'gala', 'black tie'],
  formats: { print: true, digital: true, story: true, threeD: true },
  exclusive: true,
  popularity: 72,
  price: { digital: 790000, print: { unit: 42000, min: 50 } },
  defaultFinish: ['fin-gold-foil', 'fin-edge-paint'],
  design: design({
    size: SIZES.square,
    colors: { paper: '#0E0E10', ink: '#EADBB8', accent: '#C8A04F' },
    fonts: { display: { family: 'Cormorant Garamond', weight: 400 }, caps: { family: 'Josefin Sans', weight: 300 } },
    palettes: [{ id: 'silver', name: 'Bạch kim', colors: { paper: '#101418', ink: '#E5E8EC', accent: '#AEB6BF' } }],
    fields: [f.guest(), f.text('event', 'Tên sự kiện', 'Đêm Hội Ngộ 2027', 40, true), f.text('org', 'Đơn vị tổ chức', 'Hiệp hội Doanh nhân trẻ', 60, true), f.text('date', 'Ngày & giờ', '19:00 · Thứ bảy 11.12.2027', 60, true), f.text('venue', 'Địa điểm', 'Grand Ballroom, Park Hyatt Saigon', 80, true), f.text('dress', 'Trang phục', 'Trang phục: Black tie', 60)],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('frame', [12, 12, 116, 116], { stroke: 'token:accent', strokeWidth: 0.3 }),
          ornament('fan-tl', 'corner-fan', [6, 6, 26, 26], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil' }),
          ornament('fan-tr', 'corner-fan', [108, 6, 26, 26], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil', rotation: 90 }),
          ornament('fan-br', 'corner-fan', [108, 108, 26, 26], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil', rotation: 180 }),
          ornament('fan-bl', 'corner-fan', [6, 108, 26, 26], { ink: 'token:accent', accent: 'token:accent', fill: 'token:paper', finish: 'gold-foil', rotation: 270 }),
          ornament('steps-top', 'deco-steps', [40, 24, 60, 10], { ink: 'token:accent', accent: 'token:accent' }),
          text('eyebrow', 'Dạ tiệc thường niên', [20, 39, 100, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.48 }),
          text('event', 'Đêm Hội Ngộ 2027', [18, 47, 104, 22], { font: 'display', size: 27, transform: 'uppercase', tracking: 0.08, leading: 1.05, field: 'event', maxLines: 2 }),
          text('org', 'Hiệp hội Doanh nhân trẻ', [20, 71, 100, 5], { font: 'caps', size: 6, transform: 'uppercase', tracking: 0.3, color: 'token:accent', field: 'org' }),
          ornament('steps-bottom', 'deco-steps', [40, 80, 60, 10], { ink: 'token:accent', accent: 'token:accent', rotation: 180 }),
          text('date', '19:00 · Thứ bảy 11.12.2027', [20, 95, 100, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.25, field: 'date' }),
          text('venue', 'Grand Ballroom, Park Hyatt Saigon', [20, 101.5, 100, 5], { font: 'display', size: 9, field: 'venue' }),
          text('dress', 'Trang phục: Black tie', [20, 108, 100, 4.5], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.3, color: 'token:accent', field: 'dress' }),
          text('guest', 'Kính mời {{guest}}', [20, 115, 100, 5], { font: 'display', size: 8.5, editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Dạ tiệc thường niên', headline: ['event'], schedule: [{ date: '19:00', title: 'Thảm đỏ & tiệc khai vị' }, { date: '20:00', title: 'Lễ vinh danh' }, { date: '21:30', title: 'Khiêu vũ' }], details: ['date', 'venue', 'dress'], venueField: 'venue' },
    look: { light: '#EADBB8', dark: '#0E0E10', accent: '#C8A04F', enter: 'iris', ornament: 'orn:deco-steps' },
  },
  experience: envelopeExperience({ paper: '#0E0E10', envelope: '#151518', flap: 'deep-v', seal: { type: 'wax', color: '#C8A04F' }, lighting: 'candlelight', surface: 'velvet', edge: 'gilded', edgeColor: '#C8A04F' }),
};

/* ───────────────────────── christmas ───────────────────────── */

const noel: TemplateSpec = {
  code: 'XMAS-NOEL-01',
  slug: 'noel-canh-thong',
  name: 'Noel — Cành Thông',
  category: 'christmas',
  description: 'Cành thông và bông tuyết ép bạc trên nền xanh rừng sâu, lời chúc viết bằng serif nghiêng.',
  artDirection: 'Ấm áp mùa đông: xanh rừng, kem và một chấm đỏ quả mọng.',
  styleTags: ['seasonal', 'classic', 'foil'],
  tags: ['giáng sinh', 'noel', 'tiệc cuối năm'],
  formats: { print: true, digital: true, story: false, threeD: true },
  popularity: 57,
  price: { digital: 250000, print: { unit: 14000, min: 30 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#1E3B2F', ink: '#F4ECDD', accent: '#C9A45C', berry: '#B23A3A' },
    fonts: { display: { family: 'Cormorant Garamond', weight: 600, style: 'italic' }, caps: { family: 'Montserrat', weight: 500 }, body: { family: 'Montserrat', weight: 300 } },
    palettes: [{ id: 'snow', name: 'Tuyết trắng', colors: { paper: '#F6F3EC', ink: '#1E3B2F', accent: '#B23A3A', berry: '#B23A3A' } }],
    fields: [f.guest(), f.text('greeting', 'Lời chúc', 'Giáng Sinh\nAn Lành', 40), f.text('hosts', 'Chủ tiệc', 'Nhà Minh & Thảo', 60, true), f.text('date', 'Ngày & giờ', '18:30 · Thứ sáu 24.12.2027', 60, true), f.text('venue', 'Địa điểm', 'Tư gia', 80, true), f.address('address', 'Địa chỉ', '7 Trần Phú, Đà Lạt'), f.eventAt('2027-12-24T18:30:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('pine-top', 'pine-branch', [-8, -3, 72, 30], { ink: 'token:accent', accent: 'token:berry', fill: 'token:paper', rotation: 10 }),
          ornament('snow', 'snowflake', [41, 24, 23, 23], { ink: 'token:ink', accent: 'token:ink', finish: 'silver-foil' }),
          text('greeting', 'Giáng Sinh\nAn Lành', [8, 50, 89, 32], { font: 'display', size: 30, leading: 1.02, field: 'greeting' }),
          text('invite', 'Mời bạn đến bữa tiệc đêm Noel', [10, 85, 85, 5], { font: 'caps', size: 6, transform: 'uppercase', tracking: 0.3, color: 'token:accent' }),
          text('hosts', 'Nhà Minh & Thảo', [10, 92, 85, 8], { font: 'display', size: 13, field: 'hosts' }),
          text('guest', 'Thân gửi {{guest}}', [10, 101, 85, 5], { font: 'body', size: 6.5, color: 'token:accent', editable: true }),
          text('date', '18:30 · Thứ sáu 24.12.2027', [10, 109, 85, 5], { font: 'caps', size: 7, transform: 'uppercase', tracking: 0.15, field: 'date' }),
          text('venue', 'Tư gia', [10, 115, 85, 5], { font: 'body', size: 7.5, field: 'venue' }),
          text('address', '7 Trần Phú, Đà Lạt', [10, 120.5, 85, 5], { font: 'body', size: 6, field: 'address' }),
          ornament('pine-bottom', 'pine-branch', [41, 121, 72, 30], { ink: 'token:accent', accent: 'token:berry', fill: 'token:paper', rotation: 190 }),
        ],
      },
    ],
  }),
  experience: envelopeExperience({ paper: '#1E3B2F', envelope: '#B23A3A', seal: { type: 'string-tie', color: '#C9A45C' }, lighting: 'candlelight', surface: 'walnut' }),
};

/* ───────────────────────── new year ───────────────────────── */

const phaoHoa: TemplateSpec = {
  code: 'NY-PHAOHOA-01',
  slug: 'phao-hoa-giao-thua',
  name: 'Pháo Hoa — Giao Thừa',
  category: 'new-year',
  description: 'Pháo hoa nở trên bầu trời nửa đêm, con số năm mới khổng lồ màu vàng hổ phách.',
  artDirection: 'Năng lượng đếm ngược: nền tối chuyển sắc, chữ số đậm, màu neon ấm.',
  styleTags: ['festive', 'bold', 'dark'],
  tags: ['năm mới', 'tất niên', 'pháo hoa', 'giao thừa'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 60,
  price: { digital: 290000, print: { unit: 15000, min: 50 } },
  design: design({
    size: SIZES.fiveBySeven,
    colors: { paper: '#0B0A1A', sky: '#2A1F4F', ink: '#F7F1E3', accent: '#F2C14E', pink: '#E86A92' },
    fonts: { display: { family: 'Bricolage Grotesque', weight: 800 }, body: { family: 'Be Vietnam Pro', weight: 400 }, caps: { family: 'Be Vietnam Pro', weight: 600 } },
    fields: [f.guest(), f.text('year', 'Năm mới', '2028', 4, true), f.text('event', 'Tên buổi tiệc', 'Tiệc tất niên & đón giao thừa', 60, true), f.text('hosts', 'Chủ tiệc', 'Team Atelier', 60), f.text('date', 'Ngày & giờ', '21:00 · Thứ sáu 31.12.2027', 60, true), f.text('venue', 'Địa điểm', 'Sân thượng Toà Lotus', 80, true), f.address('address', 'Địa chỉ', '2 Tôn Thất Thuyết, Cầu Giấy, Hà Nội'), f.eventAt('2027-12-31T21:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: radial([0.5, 0.25], 'token:sky', 'token:paper'),
        layers: [
          ornament('fw-a', 'firework', [6, 8, 62, 62], { ink: 'token:accent', accent: 'token:pink' }),
          ornament('fw-b', 'firework', [62, 30, 54, 54], { ink: 'token:pink', accent: 'token:accent', opacity: 0.85 }),
          ornament('sparkles', 'sparkles', [76, 8, 40, 24], { ink: 'token:accent', accent: 'token:ink', optional: true }),
          text('year', '2028', [3, 74, 121, 38], { font: 'display', size: 96, tracking: -0.04, leading: 0.95, color: 'token:accent', field: 'year' }),
          text('event', 'Tiệc tất niên & đón giao thừa', [10, 114, 107, 7], { font: 'caps', size: 8, transform: 'uppercase', tracking: 0.18, field: 'event' }),
          text('hosts', 'Team Atelier', [10, 123, 107, 7], { font: 'display', size: 11, color: 'token:pink', field: 'hosts' }),
          text('date', '21:00 · Thứ sáu 31.12.2027', [10, 135, 107, 6], { font: 'body', size: 8.5, field: 'date' }),
          text('venue', 'Sân thượng Toà Lotus', [10, 142, 107, 6], { font: 'body', size: 8, field: 'venue' }),
          text('address', '2 Tôn Thất Thuyết, Cầu Giấy, Hà Nội', [10, 148.5, 107, 5], { font: 'body', size: 6.5, field: 'address', opacity: 0.85 }),
          text('guest', 'Hẹn gặp {{guest}} lúc nửa đêm', [10, 158, 107, 6], { font: 'caps', size: 7, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Đếm ngược cùng nhau', headline: ['year'], details: ['date', 'venue', 'address'], venueField: 'venue', closing: 'Chúc mừng năm mới!' },
    look: { light: '#F7F1E3', dark: '#0B0A1A', accent: '#F2C14E', enter: 'zoom-through', ornament: 'orn:firework' },
  },
};

/* ───────────────────────── holiday ───────────────────────── */

const xuanDao: TemplateSpec = {
  code: 'HOL-XUANDAO-01',
  slug: 'xuan-dao-tet',
  name: 'Xuân Đào — Tết',
  category: 'holiday',
  description: 'Cành đào phủ góc trên, đốt trúc bên phải và chữ "Xuân" viết tay đỏ son trên nền giấy dó.',
  artDirection: 'Tranh Tết tối giản: bố cục lệch, căn trái, nhiều khoảng giấy trống như tranh thuỷ mặc.',
  styleTags: ['vietnamese', 'traditional', 'seasonal'],
  tags: ['tết', 'hoa đào', 'tân xuân'],
  formats: { print: true, digital: true, story: false, threeD: false },
  popularity: 68,
  price: { digital: 250000, print: { unit: 13000, min: 50 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#F3E6D0', ink: '#5E1A1A', accent: '#D8473F', gold: '#C9A45C', leaf: '#6E8B5B' },
    fonts: { display: { family: 'Cormorant Garamond', weight: 700 }, script: { family: 'Dancing Script', weight: 700 }, body: { family: 'Be Vietnam Pro', weight: 400 } },
    fields: [f.guest(), f.text('event', 'Tên buổi tiệc', 'Tiệc Tân Xuân Đinh Mùi', 60, true), f.text('hosts', 'Chủ tiệc', 'Gia đình họ Nguyễn', 60, true), f.text('date', 'Ngày & giờ', '10:00 · Mùng 3 Tết (07.02.2027)', 60, true), f.address('address', 'Địa chỉ', '45 Hàng Bè, Hoàn Kiếm, Hà Nội'), f.eventAt('2027-02-07T10:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('blossom', 'peach-blossom', [-10, -4, 90, 52], { ink: 'token:ink', accent: 'token:gold', fill: '#F2A7B5' }),
          ornament('bamboo', 'bamboo', [80, 44, 24, 58.7], { ink: 'token:leaf', accent: 'token:leaf', opacity: 0.85, optional: true }),
          text('xuan', 'Xuân', [8, 50, 70, 28], { font: 'script', size: 56, align: 'left', color: 'token:accent', editable: true }),
          text('event', 'Tiệc Tân Xuân Đinh Mùi', [10, 81, 75, 9], { font: 'display', size: 15, align: 'left', field: 'event' }),
          text('hosts', 'Gia đình họ Nguyễn', [10, 91, 70, 6], { font: 'body', size: 8, align: 'left', field: 'hosts' }),
          rule('rule', 10, 100, 20, 'token:accent', 0.35),
          text('date', '10:00 · Mùng 3 Tết (07.02.2027)', [10, 104, 75, 5], { font: 'body', size: 7.5, align: 'left', field: 'date' }),
          text('address', '45 Hàng Bè, Hoàn Kiếm, Hà Nội', [10, 110.5, 70, 9], { font: 'body', size: 6.5, align: 'left', leading: 1.35, field: 'address', maxLines: 2 }),
          text('guest', 'Kính mời {{guest}}', [10, 122, 70, 5], { font: 'display', size: 9, align: 'left', color: 'token:accent', editable: true }),
          ornament('cloud', 'auspicious-cloud', [44, 124, 58, 23.7], { ink: 'token:gold', accent: 'token:gold', fill: 'token:paper', opacity: 0.7 }),
        ],
      },
    ],
  }),
};

/* ───────────────────────── private party ───────────────────────── */

const banTiec: TemplateSpec = {
  code: 'PARTY-BANTIEC-01',
  slug: 'ban-tiec-thuc-don',
  name: 'Bàn Tiệc — Thực Đơn',
  category: 'private-party',
  description: 'Thiệp kiêm thực đơn cho một bữa tối thân mật: khung kép, hoa văn chia đoạn và món ăn in nghiêng.',
  artDirection: 'Bistro cổ điển: như tờ thực đơn trên bàn ăn, chữ Playfair nghiêng và Lora.',
  styleTags: ['vintage', 'intimate', 'classic'],
  tags: ['tiệc tối', 'thực đơn', 'thân mật'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 49,
  price: { digital: 260000, print: { unit: 16000, min: 20 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#F2EADB', ink: '#3A1F1A', accent: '#8C3B2B' },
    fonts: { display: { family: 'Playfair Display', weight: 700, style: 'italic' }, caps: { family: 'Josefin Sans', weight: 400 }, body: { family: 'Lora', weight: 400, style: 'italic' } },
    fields: [f.guest(), f.text('event', 'Tên buổi tiệc', 'Một Bữa Tối Nhỏ', 40, true), f.long('menu', 'Thực đơn', 'Rượu vang & khai vị phô mai\nBò hầm vang đỏ, bánh mì nướng\nTart táo và kem vani', 300), f.text('hosts', 'Chủ tiệc', 'An & Bảo', 60, true), f.text('date', 'Ngày & giờ', '19:00 · Thứ bảy 13.11.2027', 60, true), f.address('address', 'Địa chỉ', '3 Ngõ Bảo Khánh, Hoàn Kiếm, Hà Nội'), f.text('reply', 'Hồi đáp', 'Vui lòng hồi đáp trước 06.11', 60), f.eventAt('2027-11-13T19:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          rect('frame-outer', [8, 8, 89, 132], { stroke: 'token:ink', strokeWidth: 0.5, radius: 2 }),
          rect('frame-inner', [10, 10, 85, 128], { stroke: 'token:accent', strokeWidth: 0.2, radius: 1.5 }),
          text('invite', 'Mời bạn đến', [14, 17, 77, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.38, color: 'token:accent' }),
          text('event', 'Một Bữa Tối Nhỏ', [14, 24, 77, 22], { font: 'display', size: 23, leading: 1.05, field: 'event', maxLines: 2 }),
          ornament('div-a', 'divider-flourish', [27.5, 49, 50, 5], { ink: 'token:accent', accent: 'token:accent' }),
          text('menu-label', 'Thực đơn', [14, 56, 77, 4], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.35 }),
          text('menu', 'Rượu vang & khai vị phô mai\nBò hầm vang đỏ, bánh mì nướng\nTart táo và kem vani', [14, 61, 77, 22], { font: 'body', size: 8, leading: 1.6, field: 'menu', maxLines: 4 }),
          ornament('div-b', 'divider-flourish', [27.5, 86, 50, 5], { ink: 'token:accent', accent: 'token:accent' }),
          text('hosts', 'An & Bảo', [14, 94, 77, 7], { font: 'display', size: 12, field: 'hosts' }),
          text('date', '19:00 · Thứ bảy 13.11.2027', [14, 103, 77, 5], { font: 'caps', size: 6.5, transform: 'uppercase', tracking: 0.18, field: 'date' }),
          text('address', '3 Ngõ Bảo Khánh, Hoàn Kiếm, Hà Nội', [14, 109.5, 77, 5], { font: 'body', size: 7, field: 'address' }),
          text('reply', 'Vui lòng hồi đáp trước 06.11', [14, 119, 77, 5], { font: 'caps', size: 5.5, transform: 'uppercase', tracking: 0.2, color: 'token:accent', field: 'reply' }),
          text('guest', 'Thân gửi {{guest}}', [14, 126, 77, 5], { font: 'body', size: 7, editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Một bữa tối nhỏ', headline: ['event'], schedule: [{ date: '19:00', title: 'Vang & khai vị' }, { date: '20:00', title: 'Bữa chính' }, { date: '21:30', title: 'Tráng miệng & trò chuyện' }], details: ['date', 'address', 'reply'], venueField: 'address' },
    look: { light: '#F2EADB', dark: '#3A1F1A', accent: '#8C3B2B', enter: 'page-turn', ornament: 'orn:divider-flourish' },
  },
};

/* ───────────────────────── custom ───────────────────────── */

const trangTrang: TemplateSpec = {
  code: 'CUSTOM-TRANG-01',
  slug: 'trang-trang-tu-do',
  name: 'Trang Trắng — Tự Do Sáng Tạo',
  category: 'custom',
  description: 'Một khung nền tinh gọn để bạn tự thêm chữ, ảnh và hoạ tiết từ thư viện: dành cho mọi dịp.',
  artDirection: 'Khung lưới cơ bản với kiểu chữ đã được chọn sẵn; mọi thứ khác do bạn quyết định.',
  styleTags: ['minimal', 'flexible'],
  tags: ['tự thiết kế', 'mọi dịp', 'tối giản'],
  formats: { print: true, digital: true, story: true, threeD: false },
  popularity: 40,
  price: { digital: 190000, print: { unit: 12000, min: 20 } },
  design: design({
    size: SIZES.a6,
    colors: { paper: '#FBFAF7', ink: '#1D1A16', accent: '#7A1F2B' },
    fonts: { display: { family: 'Fraunces', weight: 400 }, body: { family: 'Be Vietnam Pro', weight: 300 } },
    curatedFonts: ['Fraunces', 'Be Vietnam Pro', 'Cormorant Garamond', 'Playfair Display', 'Montserrat', 'Dancing Script', 'Josefin Sans', 'Lora'],
    freeform: true,
    fields: [f.guest(), f.text('date', 'Ngày & giờ', 'Ngày · Giờ', 60, true), f.text('venue', 'Địa điểm', 'Tên địa điểm', 80, true), f.address('address', 'Địa chỉ', 'Số nhà, đường, quận, thành phố'), f.eventAt('2027-01-01T18:00:00+07:00')],
    pages: [
      {
        id: 'front',
        name: 'Mặt trước',
        role: 'front',
        background: solid('token:paper'),
        layers: [
          ornament('sparkles', 'sparkles', [40, 22, 25, 15], { ink: 'token:accent', accent: 'token:ink', optional: true }),
          text('title', 'Tiêu đề\ncủa bạn', [10, 42, 85, 30], { font: 'display', size: 28, leading: 1.05, editable: true }),
          rule('rule', 45, 76, 15),
          text('subtitle', 'Một dòng mô tả ngắn về dịp đặc biệt', [10, 80, 85, 8], { font: 'body', size: 8.5, editable: true }),
          text('date', 'Ngày · Giờ', [10, 104, 85, 5], { font: 'body', size: 8, field: 'date' }),
          text('venue', 'Tên địa điểm', [10, 111, 85, 6], { font: 'display', size: 10, field: 'venue' }),
          text('address', 'Số nhà, đường, quận, thành phố', [10, 118, 85, 5], { font: 'body', size: 6, field: 'address' }),
          text('guest', 'Thân mời {{guest}}', [10, 128, 85, 5], { font: 'body', size: 7, color: 'token:accent', editable: true }),
        ],
      },
    ],
  }),
  story: {
    copy: { eyebrow: 'Thư mời', headline: ['venue'], details: ['date', 'venue', 'address'], venueField: 'venue' },
    look: { light: '#FBFAF7', dark: '#1D1A16', accent: '#7A1F2B', enter: 'fade' },
  },
};

export const TEMPLATE_LIBRARY: TemplateSpec[] = [aurelia, songHy, gatsby, vomNang, rosa, thuTay, bac, thuocPhim, baMuoi, soiree, bongBay, trangNho, vinhDanh, chuongMoi, chiaKhoa, nhipDieu, hongPhat, daTiec, noel, phaoHoa, xuanDao, banTiec, trangTrang];

export const COLLECTION_LIBRARY = [
  { slug: 'a-dong-co-dien', title: 'Á Đông cổ điển', subtitle: 'Đỏ son, vàng kim và những biểu tượng may mắn', story: 'Song Hỷ, hoa đào, đèn lồng và mây lành: những hoạ tiết quen thuộc được vẽ lại bằng nét hiện đại cho những dịp cần sự trang trọng của truyền thống.', items: ['hy-su-song-hy', 'hong-phat-khai-truong', 'xuan-dao-tet'] },
  { slug: 'anh-kim-dem-tiec', title: 'Ánh kim đêm tiệc', subtitle: 'Nền tối, ép kim và một chút Gatsby', story: 'Khi ánh đèn dịu xuống, ép kim trở thành nguồn sáng. Bộ sưu tập dành cho những buổi tối mà trang phục được ghi rõ trên thiệp.', items: ['noir-art-deco', 'hoi-ngo-da-tiec', 'soiree-ly-champagne', 'phao-hoa-giao-thua'] },
  { slug: 'thien-nhien-diu-dang', title: 'Thiên nhiên dịu dàng', subtitle: 'Lá, hoa và ánh sáng buổi sáng', story: 'Hoạ tiết thực vật vẽ tay, giấy cotton và mực màu đất: những thiết kế mang hơi thở của một khu vườn.', items: ['aurelia-vong-la', 'rosa-dinh-uoc', 'noel-canh-thong', 'vom-nang-anh-cuoi'] },
];
