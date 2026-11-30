const request = require('supertest');
const express = require('express');
const publicRouter = require('../routes/public');

jest.mock('../models/Category', () => ({
  findOne: jest.fn(),
  find: jest.fn(() => ({ select: jest.fn().mockResolvedValue([]) })),
}));

jest.mock('../models/Post', () => ({
  find: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue([{ _id: 'p1', title: 'Imported post' }]),
  })),
  countDocuments: jest.fn().mockResolvedValue(1),
}));

const Category = require('../models/Category');
const Post = require('../models/Post');

describe('Public category post filtering', () => {
  const app = express();
  app.use('/api/public', publicRouter);

  beforeEach(() => jest.clearAllMocks());

  it('returns posts for the selected category and nested descendants', async () => {
    Category.findOne.mockResolvedValue({ _id: 'root-category', slug: 'one-color' });
    Category.find.mockReturnValue({
      select: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue([
          { _id: 'root-category', parent: null },
          { _id: 'child', parent: 'root-category' },
          { _id: 'grandchild', parent: 'child' },
        ]),
      })),
    });

    const response = await request(app).get('/api/public?category=one-color');

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(1);
    expect(response.body.posts).toHaveLength(1);
    expect(Post.find).toHaveBeenCalledWith(expect.objectContaining({ categories: { $in: ['root-category', 'child', 'grandchild'] } }));
  });
});