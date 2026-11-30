const auth = require('../middleware/auth');

describe('Auth middleware', () => {
  it('should return 500 when JWT_SECRET is missing', () => {
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    const req = { headers: { authorization: 'Bearer faketoken' } };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const next = jest.fn();

    auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Server configuration error: JWT_SECRET is not set.' });
    expect(next).not.toHaveBeenCalled();

    if (originalSecret) process.env.JWT_SECRET = originalSecret;
  });

  it('should return 401 when no token provided', () => {
    process.env.JWT_SECRET = 'testsecret123456789012345678901234567890';

    const req = { headers: {} };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const next = jest.fn();

    auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access denied. No token provided.' });
    expect(next).not.toHaveBeenCalled();
  });
});