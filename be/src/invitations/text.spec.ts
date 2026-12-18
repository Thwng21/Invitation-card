import { accessCode, mapGuestRows, parseCsv, parseGuestToken, slugify } from './text.js';

describe('invitation text helpers', () => {
  it('slugifies Vietnamese names', () => {
    expect(slugify('Nguyễn Văn Đức')).toBe('nguyen-van-duc');
    expect(slugify('  Cô Ba & gia đình!! ')).toBe('co-ba-gia-dinh');
    expect(slugify('***')).toBe('khach');
  });

  it('round-trips guest tokens', () => {
    const code = accessCode();
    expect(code).toMatch(/^[a-z2-9]{10}$/);
    expect(parseGuestToken(`nguyen-van-a-${code}`)).toBe(code);
    expect(parseGuestToken(code)).toBe(code);
    expect(parseGuestToken('nguyen-van-a')).toBeNull();
    expect(parseGuestToken('../../etc')).toBeNull();
  });

  it('parses Excel-style CSV with quotes, semicolons and a BOM', () => {
    const rows = parseCsv('\uFEFFHọ tên;Xưng hô;SĐT;Nhóm\r\n"Trần, Minh";Anh Minh;0912 345 678;Bạn đại học\r\nLê Hoa;"Chị ""Hoa""";;\r\n');
    expect(rows).toEqual([
      ['Họ tên', 'Xưng hô', 'SĐT', 'Nhóm'],
      ['Trần, Minh', 'Anh Minh', '0912 345 678', 'Bạn đại học'],
      ['Lê Hoa', 'Chị "Hoa"', '', ''],
    ]);
    const { guests, errors } = mapGuestRows(rows);
    expect(errors).toEqual([]);
    expect(guests[0]).toMatchObject({ fullName: 'Trần, Minh', salutation: 'Anh Minh', phone: '0912345678', group: 'Bạn đại học', row: 2 });
  });

  it('reports row errors without dropping valid rows', () => {
    const { guests, errors } = mapGuestRows(parseCsv('Name,Email,Companions\nAn,an@example.com,1\n,x@y.z,0\nBình,not-an-email,0\nChi,,99'));
    expect(guests.map((g) => g.fullName)).toEqual(['An']);
    expect(errors.map((e) => e.row)).toEqual([3, 4, 5]);
    expect(mapGuestRows(parseCsv('Foo,Bar\n1,2')).errors[0].message).toContain('Họ tên');
  });
});
