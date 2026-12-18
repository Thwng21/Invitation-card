import { DUMMY_HASH, hashPassword, verifyPassword } from './password.js';

describe('password hashing', () => {
  it('verifies the right password and rejects others', async () => {
    const hash = await hashPassword('thiepmoi2027');
    expect(hash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword('thiepmoi2027', hash)).toBe(true);
    expect(await verifyPassword('thiepmoi2028', hash)).toBe(false);
  });

  it('uses a random salt per hash', async () => {
    expect(await hashPassword('same-pass-1')).not.toBe(await hashPassword('same-pass-1'));
  });

  it('normalises Unicode so composed and decomposed Vietnamese match', async () => {
    const composed = 'mậtkhẩu1';
    const decomposed = composed.normalize('NFD');
    const hash = await hashPassword(composed);
    expect(await verifyPassword(decomposed, hash)).toBe(true);
  });

  it('rejects malformed hashes and the dummy hash', async () => {
    expect(await verifyPassword('x', 'bcrypt$whatever')).toBe(false);
    expect(await verifyPassword('anything', DUMMY_HASH)).toBe(false);
  });
});
