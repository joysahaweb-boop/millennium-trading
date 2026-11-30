const express = require('express');
const Post = require('../models/Post');
const Category = require('../models/Category');

const router = express.Router();

// 1. Get All Published Posts (Home Page / Public API)
router.get('/', async (req, res) => {
  try {
    const { category, search, ids } = req.query;
    const query = { status: 'Published' };

    if (category) {
      const catDoc = await Category.findOne({ slug: category });
      if (catDoc) {
        const descendants = await Category.find({ parent: catDoc._id }).distinct('_id');
        query.categories = { $in: [catDoc._id, ...descendants] };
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

    const posts = await Post.find(query)
      .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
      .populate('relatedProducts', 'title slug featuredImage imageAlt')
      .sort({ publishedAt: -1, createdAt: -1 });

    res.json(posts);
  } catch (err) {
    console.error('Fetch public posts error:', err);
    res.status(500).json({ error: 'Failed to fetch public posts.' });
  }
});

// 2. Get Single Published Post by Slug (Single Post Page & SEO Metadata)
router.get('/:slug', async (req, res) => {
  try {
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

// 3. Silent Analytics Tracker (Track Views & Time Spent)
router.post('/:slug/analytics', async (req, res) => {
  try {
    const { timeSpentSeconds } = req.body;
    const post = await Post.findOne({ slug: req.params.slug, status: 'Published' });

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const additionalTime = Math.min(86400, Math.max(0, Number(timeSpentSeconds) || 0));
    post.views += 1;
    post.totalTimeSpentSeconds += additionalTime;
    
    if (post.views > 0) {
      post.averageTimeSpentSeconds = post.totalTimeSpentSeconds / post.views;
    }

    await post.save();
    res.json({ success: true, views: post.views, averageTimeSpentSeconds: post.averageTimeSpentSeconds });
  } catch (err) {
    console.error('Analytics tracking error:', err);
    res.status(500).json({ error: 'Failed to record analytics.' });
  }
});

module.exports = router;
