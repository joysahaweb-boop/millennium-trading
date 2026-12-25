const request = require('supertest');
const express = require('express');
const mediaRouter = require('../routes/media');
const { cloudinaryPublicIdFromUrl, cloudinaryUrlReferencesPublicId } = require('../utils/cloudinaryPublicId');

jest.mock('../middleware/auth', () => (req, res, next) => {
  if (req.headers.authorization === 'Bearer test-token') return next();
  return res.status(401).json({ error: 'Access denied.' });
});

jest.mock('../models/MediaAsset', () => ({
  find: jest.fn(() => ({ sort: jest.fn(() => ({ skip: jest.fn(() => ({ limit: jest.fn(() => ({ lean: jest.fn().mockResolvedValue([]) })) })) })) })),
  countDocuments: jest.fn().mockResolvedValue(0),
}));

jest.mock('../models/Equipment', () => ({
  find: jest.fn(() => ({ select: jest.fn(() => ({ lean: jest.fn().mockResolvedValue([]) })) })),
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
    expect(response.body).toEqual({ items: [], total: 0, page: 1, pages: 0 });
  });

  it.each([
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v123/millennium-blog/media-library/photo.jpg',
    'https://res.cloudinary.com/demo/image/upload/c_crop,g_auto,w_1000/v1700000000/millennium-blog/media-library/photo.webp',
    'https://res.cloudinary.com/demo/image/upload/millennium-blog/media-library/photo.jpg',
  ])('matches Cloudinary media IDs from gallery URL %s', (url) => {
    expect(cloudinaryPublicIdFromUrl(url)).toBe('millennium-blog/media-library/photo');
    expect(cloudinaryUrlReferencesPublicId(url, 'millennium-blog/media-library/photo', '')).toBe(true);
  });

  it('does not match a different ID with a similar prefix', () => {
    expect(cloudinaryUrlReferencesPublicId('https://res.cloudinary.com/demo/image/upload/v123/folder/photo-other.jpg', 'folder/photo', '')).toBe(false);
  });
});