const express = require('express');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();

// Get All Categories (with post counts)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    const Post = require('../models/Post');
    
    const result = await Promise.all(categories.map(async (cat) => {
      const postCount = await Post.countDocuments({ categories: cat._id });
      return {
        ...cat.toObject(),
        postCount
      };
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories.' });
  }
});

// Create Category (Protected)
router.post('/', auth, async (req, res) => {
  try {
    const { name, slug: requestedSlug, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const slug = (requestedSlug || name).toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-');

    const existing = await Category.findOne({ slug });
    if (existing) {
      return res.status(400).json({ error: 'A category with this slug already exists.' });
    }

    const category = await Category.create({ name, slug, description: description || '' });
    res.status(201).json(category);
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

// Update Category (Protected)
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, slug: requestedSlug, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const slug = (requestedSlug || name).toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-');

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, slug, description: description || '' },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    res.json(category);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

// Delete Category (Protected)
router.delete('/:id', auth, async (req, res) => {
  try {
    const Post = require('../models/Post');
    if (await Post.exists({ categories: req.params.id })) return res.status(400).json({ error: 'Remove this category from posts before deleting it.' });
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

module.exports = router;
