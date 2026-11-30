const express = require('express');
const Post = require('../models/Post');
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

// 1. Get All Published Posts (Home Page / Public API)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', PUBLIC_CACHE);
    const { category, search, ids, page, limit } = req.query;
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

    const [posts, total] = await Promise.all([
      Post.find(query)
        .select('title slug excerpt featuredImage imageAlt categories status publishedAt views averageTimeSpentSeconds')
        .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      Post.countDocuments(query)
    ]);

    res.json({
      posts,
      total,
      page: pageNum,
      pages: Math.ceil(total / pageSize),
      limit: pageSize
    });
  } catch (err) {
    console.error('Fetch public posts error:', err);
    res.status(500).json({ error: 'Failed to fetch public posts.' });
  }
});

// 2. Get Single Published Post by Slug (Single Post Page & SEO Metadata)
router.get('/:slug', async (req, res) => {
  try {
    res.set('Cache-Control', PUBLIC_CACHE);
    const post = await Post.findOne({ slug: req.params.slug, status: 'Published' })
      .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
      .populate('relatedProducts', 'title slug featuredImage imageAlt');

    if (!post) {
      return res.status(404).json({ error: 'Post not found or not published.' });
    }

    res.json(post);
  } catch (err) {
    console.error('Fetch public post error:', err);
    res.status(500).json({ error: 'Failed to fetch post.' });
  }
});

// 3. Silent Analytics Tracker (Track Views & Time Spent) — atomic update
router.post('/:slug/analytics', async (req, res) => {
  try {
    const { timeSpentSeconds } = req.body;
    const additionalTime = Math.min(86400, Math.max(0, Number(timeSpentSeconds) || 0));

    const post = await Post.findOneAndUpdate(
      { slug: req.params.slug, status: 'Published' },
      {
        $inc: { views: 1, totalTimeSpentSeconds: additionalTime },
        $set: { updatedAt: new Date() }
      },
      { new: true, select: 'views totalTimeSpentSeconds averageTimeSpentSeconds slug' }
    );

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    post.averageTimeSpentSeconds = post.views > 0 ? post.totalTimeSpentSeconds / post.views : 0;
    await post.save();

    res.json({ success: true, views: post.views, averageTimeSpentSeconds: post.averageTimeSpentSeconds });
  } catch (err) {
    console.error('Analytics tracking error:', err);
    res.status(500).json({ error: 'Failed to record analytics.' });
  }
});

module.exports = router;
