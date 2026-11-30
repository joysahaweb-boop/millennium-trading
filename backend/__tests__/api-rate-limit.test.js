const request = require('supertest');
const express = require('express');
const rateLimit = require('express-rate-limit');

describe('API request limiting', () => {
  const app = express();
  const limiter = rateLimit({
    windowMs: 60_000,
    max: 2,
    skip: (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);
  app.get('/api/content', (req, res) => res.json({ ok: true }));
  app.post('/api/write', (req, res) => res.json({ ok: true }));

  it('does not rate-limit read-only public content requests', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => request(app).get('/api/content')));
    expect(responses.every((response) => response.status === 200)).toBe(true);
  });

  it('continues to rate-limit API writes', async () => {
    expect((await request(app).post('/api/write')).status).toBe(200);
    expect((await request(app).post('/api/write')).status).toBe(200);
    expect((await request(app).post('/api/write')).status).toBe(429);
  });
});