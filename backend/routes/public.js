const express = require('express');
const Equipment = require('../models/Equipment');
const Category = require('../models/Category');

const router = express.Router();
const PUBLIC_CACHE = 'public, max-age=30, s-maxage=60, stale-while-revalidate=120';

async function categoryAndDescendantIds(categoryId) {
  const allCategories = await Category.find().select('_id parent').lean();
  const ids = new Set([String(categoryId)]);
  let frontier = [String(categoryId)];
  while (frontier.length) {
    const children = allCategories
      .filter((item) => item.parent && frontier.includes(String(item.parent)) && !ids.has(String(item._id)))
      .map((item) => String(item._id));
    children.forEach((id) => ids.add(id));
    frontier = children;
  }
  return [...ids];
}

// 1. Get All Published Equipments (Home Page / Public API)
router.get('/', async (req, res) => {
  try {
    const { category, search, ids, page, limit } = req.query;
    res.set('Cache-Control', category ? 'no-store' : PUBLIC_CACHE);
    const query = { status: 'Published' };

    if (category) {
      const catDoc = await Category.findOne({ slug: category });
      if (catDoc) {
        query.categories = { $in: await categoryAndDescendantIds(catDoc._id) };
      } else {
        return res.json([]);
      }
    }

    if (search) {
      const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.title = { $regex: safeSearch, $options: 'i' };
    }
    if (ids) {
      const selectedIds = String(ids).split(',').filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
      query._id = { $in: selectedIds };
    }

    const pageNum = Math.max(1, parseInt(String(page || '1'), 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(String(limit || '20'), 10)));
    const skip = (pageNum - 1) * pageSize;

    const [equipments, total] = await Promise.all([
      Equipment.find(query)
        .select('title slug excerpt featuredImage imageAlt gallery categories status publishedAt views averageTimeSpentSeconds')
        .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      Equipment.countDocuments(query)
    ]);

    res.json({
      equipments,
      total,
      page: pageNum,
      pages: Math.ceil(total / pageSize),
      limit: pageSize
    });
  } catch (err) {
    console.error('Fetch public equipments error:', err);
    res.status(500).json({ error: 'Failed to fetch public equipments.' });
  }
});

// 2. Get Single Published Equipment by Slug (Single Equipment Page & SEO Metadata)
router.get('/:slug', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const equipment = await Equipment.findOne({ slug: req.params.slug, status: 'Published' })
      .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
      .populate('relatedEquipments', 'title slug featuredImage imageAlt');

    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found or not published.' });
    }

    res.json(equipment);
  } catch (err) {
    console.error('Fetch public equipment error:', err);
    res.status(500).json({ error: 'Failed to fetch equipment.' });
  }
});

// 3. Silent Analytics Tracker (Track Views & Time Spent) — atomic update
router.post('/:slug/analytics', async (req, res) => {
  try {
    const { timeSpentSeconds } = req.body;
    const additionalTime = Math.min(86400, Math.max(0, Number(timeSpentSeconds) || 0));

    const equipment = await Equipment.findOneAndUpdate(
      { slug: req.params.slug, status: 'Published' },
      {
        $inc: { views: 1, totalTimeSpentSeconds: additionalTime },
        $set: { updatedAt: new Date() }
      },
      { new: true, select: 'views totalTimeSpentSeconds averageTimeSpentSeconds slug' }
    );

    if (!equipment) {
      return res.status(404).json({ error: 'Equipment not found.' });
    }

    equipment.averageTimeSpentSeconds = equipment.views > 0 ? equipment.totalTimeSpentSeconds / equipment.views : 0;
    await equipment.save();

    res.json({ success: true, views: equipment.views, averageTimeSpentSeconds: equipment.averageTimeSpentSeconds });
  } catch (err) {
    console.error('Analytics tracking error:', err);
    res.status(500).json({ error: 'Failed to record analytics.' });
  }
});

module.exports = router;
