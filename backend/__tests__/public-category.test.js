const request = require('supertest');
const express = require('express');
const publicRouter = require('../routes/public');

jest.mock('../models/Category', () => ({
  findOne: jest.fn(),
  find: jest.fn(() => ({ select: jest.fn().mockResolvedValue([]) })),
}));

jest.mock('../models/Equipment', () => ({
  find: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue([{ _id: 'p1', title: 'Imported equipment' }]),
  })),
  countDocuments: jest.fn().mockResolvedValue(1),
}));

const Category = require('../models/Category');
const Equipment = require('../models/Equipment');

describe('Public category equipment filtering', () => {
  const app = express();
  app.use('/api/public', publicRouter);

  beforeEach(() => jest.clearAllMocks());

  it('returns equipments for the selected category and nested descendants', async () => {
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
    expect(response.body.equipments).toHaveLength(1);
    expect(Equipment.find).toHaveBeenCalledWith(expect.objectContaining({ categories: { $in: ['root-category', 'child', 'grandchild'] } }));
  });
});