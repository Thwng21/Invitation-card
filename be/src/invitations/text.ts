import { randomBytes } from 'node:crypto';

/** "Nguyễn Văn Đức" → "nguyen-van-duc". */
export function slugify(input: string, max = 60): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, max)
      .replace(/-+$/g, '') || 'khach'
  );
}

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

/** Random capability code for a guest link: 10 chars ≈ 50 bits. */
export function accessCode(length = 10): string {
  return [...randomBytes(length)].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Splits "nguyen-van-a-k3j9x2mp7q" into the code (last segment). */
export function parseGuestToken(token: string): string | null {
  const m = /^(?:[a-z0-9-]{0,80}-)?([a-z2-9]{10})$/.exec(token);
  return m ? m[1] : null;
}

/**
 * Minimal RFC 4180 CSV parser (quotes, escaped quotes, CRLF, BOM) with
 * delimiter auto-detection (comma, semicolon or tab, as Excel exports vary).
 */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const delim = [',', ';', '\t'].map((d) => [d, firstLine.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delim) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/** Header aliases accepted in guest lists (Vietnamese and English, accents optional). */
const HEADER: Record<string, 'fullName' | 'salutation' | 'email' | 'phone' | 'group' | 'maxCompanions' | 'note' | 'tags'> = {
  'ho ten': 'fullName', 'ho va ten': 'fullName', ten: 'fullName', 'ten khach': 'fullName', name: 'fullName', 'full name': 'fullName', 'khach moi': 'fullName',
  'xung ho': 'salutation', 'cach xung ho': 'salutation', 'loi moi': 'salutation', salutation: 'salutation', 'danh xung': 'salutation',
  email: 'email', 'e-mail': 'email', mail: 'email',
  'so dien thoai': 'phone', sdt: 'phone', 'dien thoai': 'phone', phone: 'phone', 'so dt': 'phone',
  nhom: 'group', group: 'group', 'nhom khach': 'group', 'quan he': 'group',
  'nguoi di cung': 'maxCompanions', 'so nguoi di cung': 'maxCompanions', 'di cung': 'maxCompanions', companions: 'maxCompanions', 'plus one': 'maxCompanions',
  'ghi chu': 'note', note: 'note', notes: 'note',
  tag: 'tags', tags: 'tags', 'nhan': 'tags',
};

export type GuestRow = { fullName: string; salutation?: string; email?: string; phone?: string; group?: string; maxCompanions?: number; note?: string; tags?: string[] };

export function mapGuestRows(rows: string[][]): { guests: (GuestRow & { row: number })[]; errors: { row: number; message: string }[] } {
  if (!rows.length) return { guests: [], errors: [{ row: 0, message: 'File trống' }] };
  const norm = (s: string) => slugify(s, 40).replace(/-/g, ' ');
  const head = rows[0].map((h) => HEADER[norm(h)]);
  if (!head.includes('fullName')) return { guests: [], errors: [{ row: 1, message: 'Không tìm thấy cột "Họ tên"' }] };
  const guests: (GuestRow & { row: number })[] = [];
  const errors: { row: number; message: string }[] = [];
  rows.slice(1).forEach((cells, i) => {
    const row = i + 2;
    const g: Partial<GuestRow> = {};
    head.forEach((key, c) => {
      const v = (cells[c] ?? '').trim();
      if (!key || !v) return;
      if (key === 'maxCompanions') g.maxCompanions = Number.parseInt(v, 10);
      else if (key === 'tags') g.tags = v.split(/[,;|]/).map((t) => t.trim()).filter(Boolean).slice(0, 10);
      else g[key] = v;
    });
    if (!g.fullName) return errors.push({ row, message: 'Thiếu họ tên' });
    if (g.fullName.length > 120) return errors.push({ row, message: 'Họ tên quá dài' });
    if (g.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email)) return errors.push({ row, message: `Email không hợp lệ: ${g.email}` });
    if (g.phone) {
      const p = g.phone.replace(/[\s.()-]/g, '').replace(/^\+84/, '0');
      if (!/^0\d{9,10}$/.test(p)) return errors.push({ row, message: `Số điện thoại không hợp lệ: ${g.phone}` });
      g.phone = p;
    }
    if (g.maxCompanions != null && (!Number.isFinite(g.maxCompanions) || g.maxCompanions < 0 || g.maxCompanions > 20)) return errors.push({ row, message: 'Số người đi cùng phải từ 0 đến 20' });
    guests.push({ ...(g as GuestRow), row });
  });
  return { guests, errors };
}
