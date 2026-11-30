const request = require('supertest');
const express = require('express');
const mediaRouter = require('../routes/media');

jest.mock('../middleware/auth', () => (req, res, next) => {
  if (req.headers.authorization === 'Bearer test-token') return next();
  return res.status(401).json({ error: 'Access denied.' });
});

jest.mock('../models/MediaAsset', () => ({
  find: jest.fn(() => ({ sort: jest.fn(() => ({ limit: jest.fn(() => ({ lean: jest.fn().mockResolvedValue([]) })) })) })),
}));

describe('Media library API', () => {
  const app = express();
  app.use('/api/media', mediaRouter);

  it('requires admin authentication for media list', async () => {
    const response = await request(app).get('/api/media');
    expect(response.status).toBe(401);
  });

  it('returns an empty array when the authenticated library has no assets', async () => {
    const response = await request(app).get('/api/media').set('Authorization', 'Bearer test-token');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});