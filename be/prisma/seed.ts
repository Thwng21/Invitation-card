/**
 * Reference data required for the platform to work: the 16 invitation
 * categories, the print catalogue and payment provider rows.
 *
 * Idempotent (upserts by unique code/slug): safe to run on every deploy.
 * Prices are starting values in VND; admins adjust them in the dashboard.
 *
 *   npx prisma db seed
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, PrintOptionKind, PaymentProvider } from '../src/generated/prisma/client.js';
import { seedTemplateLibrary } from '../src/templates/library/seed-library.js';

const url = process.env['DIRECT_URL'] ?? process.env['DATABASE_URL'];
if (!url) throw new Error('DIRECT_URL or DATABASE_URL must be set');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

type CategorySeed = {
  slug: string;
  name: string;
  nameEn: string;
  tagline: string;
  identity: { palette: string[]; display: string; body: string; motion: string };
  outline: string[];
};

/** Each category gets its own marketplace identity and default story outline. */
const categories: CategorySeed[] = [
  { slug: 'wedding', name: 'Thiệp cưới', nameEn: 'Wedding', tagline: 'Một lời mời cho ngày trọn vẹn nhất',
    identity: { palette: ['#F4EFE6', '#2E3A2F', '#B08D57'], display: 'Cormorant Garamond', body: 'Be Vietnam Pro', motion: 'slow-romantic' },
    outline: ['opening', 'envelope', 'couple', 'story', 'gallery', 'details', 'location', 'gift', 'rsvp'] },
  { slug: 'engagement', name: 'Thiệp đính hôn', nameEn: 'Engagement', tagline: 'Lời hứa đầu tiên, được viết thành thiệp',
    identity: { palette: ['#F6ECE9', '#5A2E36', '#C99A8B'], display: 'Playfair Display', body: 'Be Vietnam Pro', motion: 'soft-reveal' },
    outline: ['opening', 'couple', 'story', 'details', 'location', 'rsvp'] },
  { slug: 'anniversary', name: 'Thiệp kỷ niệm', nameEn: 'Anniversary', tagline: 'Những năm tháng đáng được kể lại',
    identity: { palette: ['#EFE8DD', '#3B2F2A', '#A67C52'], display: 'Fraunces', body: 'Be Vietnam Pro', motion: 'nostalgic-film' },
    outline: ['opening', 'timeline', 'gallery', 'details', 'rsvp'] },
  { slug: 'birthday', name: 'Thiệp sinh nhật', nameEn: 'Birthday', tagline: 'Thêm một tuổi, thêm một bữa tiệc',
    identity: { palette: ['#FFF4E0', '#1F1B4D', '#FF6B4A'], display: 'Bricolage Grotesque', body: 'Be Vietnam Pro', motion: 'playful-bounce' },
    outline: ['opening', 'introduction', 'gallery', 'details', 'location', 'rsvp'] },
  { slug: 'first-birthday', name: 'Thiệp thôi nôi', nameEn: 'First Birthday', tagline: 'Tròn một năm yêu thương',
    identity: { palette: ['#FDF6EC', '#3E4A61', '#F2B5A0'], display: 'Fredoka', body: 'Be Vietnam Pro', motion: 'gentle-float' },
    outline: ['opening', 'introduction', 'timeline', 'gallery', 'details', 'rsvp'] },
  { slug: 'baby-shower', name: 'Thiệp baby shower', nameEn: 'Baby Shower', tagline: 'Chào đón một sinh linh bé nhỏ',
    identity: { palette: ['#F3F7F4', '#2F4858', '#A8CBB7'], display: 'DM Serif Display', body: 'Be Vietnam Pro', motion: 'gentle-float' },
    outline: ['opening', 'introduction', 'details', 'location', 'rsvp'] },
  { slug: 'graduation', name: 'Thiệp tốt nghiệp', nameEn: 'Graduation', tagline: 'Khép lại một chặng, mở ra một hành trình',
    identity: { palette: ['#0E1726', '#F2EEE3', '#D9A441'], display: 'Fraunces', body: 'Inter', motion: 'cinematic-rise' },
    outline: ['opening', 'introduction', 'story', 'gallery', 'details', 'location', 'rsvp'] },
  { slug: 'housewarming', name: 'Thiệp tân gia', nameEn: 'Housewarming', tagline: 'Cửa đã mở, mời bạn ghé chơi',
    identity: { palette: ['#F2EADF', '#33403A', '#C86B3C'], display: 'Young Serif', body: 'Be Vietnam Pro', motion: 'warm-slide' },
    outline: ['opening', 'introduction', 'gallery', 'details', 'location', 'rsvp'] },
  { slug: 'corporate-event', name: 'Thiệp sự kiện doanh nghiệp', nameEn: 'Corporate Event', tagline: 'Chỉn chu như chính thương hiệu của bạn',
    identity: { palette: ['#F5F5F2', '#111418', '#2F5BFF'], display: 'Instrument Serif', body: 'Inter', motion: 'precise-grid' },
    outline: ['opening', 'introduction', 'schedule', 'details', 'location', 'rsvp'] },
  { slug: 'grand-opening', name: 'Thiệp khai trương', nameEn: 'Grand Opening', tagline: 'Khởi đầu hồng phát, mời bạn chung vui',
    identity: { palette: ['#7A0F1C', '#F6E7C8', '#D4A537'], display: 'Playfair Display', body: 'Be Vietnam Pro', motion: 'ribbon-reveal' },
    outline: ['opening', 'introduction', 'details', 'countdown', 'location', 'rsvp'] },
  { slug: 'gala', name: 'Thiệp dạ tiệc', nameEn: 'Gala', tagline: 'Một đêm lộng lẫy, một danh sách khách mời chọn lọc',
    identity: { palette: ['#0B0B0D', '#E9E2D0', '#C6A15B'], display: 'Bodoni Moda', body: 'Inter', motion: 'spotlight' },
    outline: ['opening', 'envelope', 'introduction', 'schedule', 'details', 'location', 'rsvp'] },
  { slug: 'christmas', name: 'Thiệp Giáng sinh', nameEn: 'Christmas', tagline: 'Ấm áp như ánh nến đêm đông',
    identity: { palette: ['#183A2E', '#F4EDE1', '#B3302B'], display: 'Gloock', body: 'Be Vietnam Pro', motion: 'snowfall' },
    outline: ['opening', 'introduction', 'details', 'location', 'rsvp'] },
  { slug: 'new-year', name: 'Thiệp năm mới', nameEn: 'New Year', tagline: 'Đếm ngược cùng nhau',
    identity: { palette: ['#0D0A1F', '#F7F1E3', '#E8B84A'], display: 'Syne', body: 'Inter', motion: 'countdown-burst' },
    outline: ['opening', 'countdown', 'details', 'location', 'rsvp'] },
  { slug: 'holiday', name: 'Thiệp lễ hội', nameEn: 'Holiday', tagline: 'Mỗi dịp lễ, một câu chuyện',
    identity: { palette: ['#FBF3E4', '#5B1E2D', '#E0A526'], display: 'Lora', body: 'Be Vietnam Pro', motion: 'lantern-glow' },
    outline: ['opening', 'introduction', 'details', 'location', 'rsvp'] },
  { slug: 'private-party', name: 'Thiệp tiệc riêng tư', nameEn: 'Private Party', tagline: 'Chỉ dành cho những người thân quen',
    identity: { palette: ['#1A1423', '#F2E9E4', '#E56B6F'], display: 'Unbounded', body: 'Inter', motion: 'neon-pulse' },
    outline: ['opening', 'introduction', 'details', 'location', 'rsvp'] },
  { slug: 'custom', name: 'Thiệp theo yêu cầu', nameEn: 'Custom', tagline: 'Câu chuyện của bạn, thiết kế riêng cho bạn',
    identity: { palette: ['#F7F5F0', '#1C1C1C', '#8C7B6B'], display: 'Cormorant Garamond', body: 'Be Vietnam Pro', motion: 'editorial' },
    outline: ['opening', 'introduction', 'details', 'rsvp'] },
];

type PrintSeed = {
  kind: PrintOptionKind;
  code: string;
  name: string;
  description?: string;
  attributes: Record<string, unknown>;
  unitSurcharge?: number;
  setupFee?: number;
  leadTimeDays?: number;
};

const printOptions: PrintSeed[] = [
  // Paper stocks — attributes also feed the 3D paper material
  { kind: 'PAPER', code: 'paper-smooth-matte', name: 'Giấy mỹ thuật trơn mờ', attributes: { gsm: 300, texture: 'smooth', color: '#F7F5F0', roughness: 0.8 } },
  { kind: 'PAPER', code: 'paper-cotton', name: 'Giấy cotton 100%', description: 'Mềm, dày, lý tưởng cho in letterpress', attributes: { gsm: 600, texture: 'cotton', color: '#F4EFE6', roughness: 0.95 }, unitSurcharge: 9000 },
  { kind: 'PAPER', code: 'paper-linen', name: 'Giấy vân linen', attributes: { gsm: 280, texture: 'linen', color: '#F2EEE6', roughness: 0.9 }, unitSurcharge: 3000 },
  { kind: 'PAPER', code: 'paper-pearl', name: 'Giấy ánh nhũ', attributes: { gsm: 300, texture: 'pearl', color: '#F3EFEA', roughness: 0.45, sheen: 0.6 }, unitSurcharge: 4000 },
  { kind: 'PAPER', code: 'paper-kraft', name: 'Giấy kraft', attributes: { gsm: 350, texture: 'kraft', color: '#B9946A', roughness: 0.92 }, unitSurcharge: 1500 },
  { kind: 'PAPER', code: 'paper-handmade', name: 'Giấy dó thủ công', description: 'Giấy dó Việt Nam, mép xơ tự nhiên', attributes: { gsm: 250, texture: 'handmade', color: '#EFE6D2', roughness: 0.97, edge: 'deckled' }, unitSurcharge: 12000, leadTimeDays: 3 },
  // Thickness
  { kind: 'THICKNESS', code: 'thick-single', name: 'Một lớp', attributes: { layers: 1, thicknessMm: 0.4 } },
  { kind: 'THICKNESS', code: 'thick-duplex', name: 'Bồi 2 lớp', attributes: { layers: 2, thicknessMm: 0.9 }, unitSurcharge: 4000 },
  { kind: 'THICKNESS', code: 'thick-triplex', name: 'Bồi 3 lớp, lõi màu', attributes: { layers: 3, thicknessMm: 1.4, coreColor: true }, unitSurcharge: 8000, leadTimeDays: 2 },
  // Sizes (mm)
  { kind: 'SIZE', code: 'size-a6', name: 'A6 (105 × 148 mm)', attributes: { widthMm: 105, heightMm: 148, fold: 'none' } },
  { kind: 'SIZE', code: 'size-5x7', name: '5×7 in (127 × 178 mm)', attributes: { widthMm: 127, heightMm: 178, fold: 'none' }, unitSurcharge: 1500 },
  { kind: 'SIZE', code: 'size-square', name: 'Vuông 140 × 140 mm', attributes: { widthMm: 140, heightMm: 140, fold: 'none' }, unitSurcharge: 1500 },
  { kind: 'SIZE', code: 'size-a5-folded', name: 'A5 gấp đôi', attributes: { widthMm: 148, heightMm: 210, fold: 'half-vertical' }, unitSurcharge: 4000 },
  { kind: 'SIZE', code: 'size-gatefold', name: 'Gấp cửa sổ (gate-fold)', attributes: { widthMm: 210, heightMm: 148, fold: 'gate-fold' }, unitSurcharge: 6000 },
  // Print methods
  { kind: 'PRINT_METHOD', code: 'method-digital', name: 'In kỹ thuật số', description: 'Phù hợp số lượng nhỏ, màu sắc phong phú', attributes: { minQty: 10 } },
  { kind: 'PRINT_METHOD', code: 'method-offset', name: 'In offset', attributes: { minQty: 200 }, setupFee: 400000, leadTimeDays: 2 },
  { kind: 'PRINT_METHOD', code: 'method-letterpress', name: 'In letterpress', description: 'Chữ in lõm, cảm giác thủ công', attributes: { minQty: 50, maxColors: 2 }, unitSurcharge: 15000, setupFee: 600000, leadTimeDays: 5 },
  { kind: 'PRINT_METHOD', code: 'method-risograph', name: 'In risograph', attributes: { minQty: 30, maxColors: 3 }, unitSurcharge: 5000, setupFee: 250000, leadTimeDays: 3 },
  // Envelopes
  { kind: 'ENVELOPE', code: 'env-none', name: 'Không phong bì', attributes: {} },
  { kind: 'ENVELOPE', code: 'env-classic', name: 'Phong bì giấy mỹ thuật', attributes: { flap: 'pointed', color: '#EDE6DA' }, unitSurcharge: 3000 },
  { kind: 'ENVELOPE', code: 'env-lined', name: 'Phong bì có lót họa tiết', attributes: { flap: 'pointed', lined: true }, unitSurcharge: 7000, leadTimeDays: 1 },
  { kind: 'ENVELOPE', code: 'env-vellum', name: 'Bao giấy can (vellum)', attributes: { translucent: true }, unitSurcharge: 5000 },
  // Finishing
  { kind: 'FINISHING', code: 'fin-gold-foil', name: 'Ép kim vàng', attributes: { finish: 'gold-foil' }, unitSurcharge: 6000, setupFee: 350000, leadTimeDays: 2 },
  { kind: 'FINISHING', code: 'fin-rose-foil', name: 'Ép kim hồng', attributes: { finish: 'rose-foil' }, unitSurcharge: 6000, setupFee: 350000, leadTimeDays: 2 },
  { kind: 'FINISHING', code: 'fin-emboss', name: 'Dập nổi', attributes: { finish: 'emboss' }, unitSurcharge: 5000, setupFee: 400000, leadTimeDays: 2 },
  { kind: 'FINISHING', code: 'fin-wax-seal', name: 'Sáp niêm phong', attributes: { seal: 'wax' }, unitSurcharge: 8000, leadTimeDays: 1 },
  { kind: 'FINISHING', code: 'fin-deckled', name: 'Xé mép thủ công', attributes: { edge: 'deckled' }, unitSurcharge: 4000, leadTimeDays: 1 },
  { kind: 'FINISHING', code: 'fin-round-corners', name: 'Bo góc', attributes: { edge: 'rounded' }, unitSurcharge: 1000 },
  { kind: 'FINISHING', code: 'fin-edge-paint', name: 'Sơn cạnh', attributes: { edge: 'gilded' }, unitSurcharge: 7000, leadTimeDays: 2 },
];

const paymentProviders: { provider: PaymentProvider; displayName: string }[] = [
  { provider: 'VNPAY', displayName: 'VNPay' },
  { provider: 'MOMO', displayName: 'Ví MoMo' },
  { provider: 'BANK_TRANSFER', displayName: 'Chuyển khoản ngân hàng' },
];

async function main() {
  for (const [i, c] of categories.entries()) {
    const data = {
      name: c.name,
      nameEn: c.nameEn,
      tagline: c.tagline,
      identity: c.identity,
      defaultStoryOutline: c.outline,
      sortOrder: i,
    };
    await prisma.category.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
  }

  for (const [i, o] of printOptions.entries()) {
    const data = {
      kind: o.kind,
      name: o.name,
      description: o.description ?? null,
      attributes: o.attributes as object,
      unitSurcharge: o.unitSurcharge ?? 0,
      setupFee: o.setupFee ?? 0,
      leadTimeDays: o.leadTimeDays ?? 0,
      sortOrder: i,
    };
    await prisma.printOption.upsert({ where: { code: o.code }, create: { code: o.code, ...data }, update: data });
  }

  // Payment providers start disabled; enabling needs credentials in admin.
  for (const p of paymentProviders) {
    await prisma.paymentProviderConfig.upsert({
      where: { provider: p.provider },
      create: { provider: p.provider, displayName: p.displayName, settings: {} },
      update: { displayName: p.displayName },
    });
  }

  console.log(`Seeded ${categories.length} categories, ${printOptions.length} print options, ${paymentProviders.length} payment providers.`);

  const library = await seedTemplateLibrary(prisma);
  console.log(`Template library: ${library.total} templates (${library.created} new, ${library.versioned} new versions), ${library.collections} collections.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
