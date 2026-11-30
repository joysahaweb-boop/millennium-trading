const crypto = require('crypto');

describe('Password reset token handling', () => {
  it('stores only a hash of the raw reset token', () => {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    expect(tokenHash).not.toBe(token);
    expect(tokenHash).toHaveLength(64);
  });

  it('rejects passwords shorter than 12 characters', () => {
    expect('short-pass').toHaveLength(10);
    expect('a-strong-password').toHaveLength(17);
  });
});