const express = require('express');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();

// Get All Categories (with post counts)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find().populate('parent', 'name slug').sort({ name: 1 });
    const Post = require('../models/Post');
    
    const result = await Promise.all(categories.map(async (cat) => {
      const [postCount, children] = await Promise.all([
        Post.countDocuments({ categories: cat._id }),
        Category.countDocuments({ parent: cat._id })
      ]);
      return {
        ...cat.toObject(),
        postCount,
        childrenCount: children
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
    const { name, slug: requestedSlug, description, parent } = req.body;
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

    if (parent && !(await Category.exists({ _id: parent }))) return res.status(400).json({ error: 'Selected parent category does not exist.' });
    const category = await Category.create({ name, slug, description: description || '', parent: parent || null });
    res.status(201).json(category);
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

// Update Category (Protected)
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, slug: requestedSlug, description, parent } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const slug = (requestedSlug || name).toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-');

    if (parent && (String(parent) === String(req.params.id) || await Category.exists({ _id: parent, parent: req.params.id }))) {
      return res.status(400).json({ error: 'A category cannot be its own parent or a child of its own subcategory.' });
    }
    if (parent && !(await Category.exists({ _id: parent }))) return res.status(400).json({ error: 'Selected parent category does not exist.' });
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, slug, description: description || '', parent: parent || null },
      { new: true }
    ).populate('parent', 'name slug');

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
    if (await Category.exists({ parent: req.params.id })) return res.status(400).json({ error: 'Move or delete this category’s subcategories before deleting it.' });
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
