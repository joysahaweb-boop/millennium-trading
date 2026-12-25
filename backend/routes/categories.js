const express = require('express');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();

// Get All Categories (with equipment counts) — aggregated to avoid query fan-out
router.get('/', async (req, res) => {
  try {
    const Equipment = require('../models/Equipment');

    const [postCounts, childCounts] = await Promise.all([
      Equipment.aggregate([
        { $unwind: '$categories' },
        { $group: { _id: '$categories', count: { $sum: 1 } } }
      ]),
      Category.aggregate([
        { $group: { _id: '$parent', count: { $sum: 1 } } }
      ])
    ]);

    const postCountMap = {};
    postCounts.forEach((pc) => { postCountMap[String(pc._id)] = pc.count; });

    const childCountMap = {};
    childCounts.forEach((cc) => {
      const key = cc._id ? String(cc._id) : null;
      if (key) {
        childCountMap[key] = cc.count;
      }
    });

    const categories = await Category.find().populate('parent', 'name slug').sort({ name: 1 });

    const result = categories.map((cat) => {
      const obj = cat.toObject();
      return {
        ...obj,
        postCount: postCountMap[String(obj._id)] || 0,
        childrenCount: childCountMap[String(obj._id)] || 0
      };
    });

    res.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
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

    if (parent && !(await Category.exists({ _id: parent }))) {
      return res.status(400).json({ error: 'Selected parent category does not exist.' });
    }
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

    if (parent && String(parent) === String(req.params.id)) {
      return res.status(400).json({ error: 'A category cannot be its own parent.' });
    }
    if (parent && !(await Category.exists({ _id: parent }))) {
      return res.status(400).json({ error: 'Selected parent category does not exist.' });
    }
    // Prevent ancestor cycles: the proposed parent must not be a descendant of this category
    if (parent) {
      let current = parent;
      let depth = 0;
      while (current && depth < 50) {
        if (String(current) === String(req.params.id)) {
          return res.status(400).json({ error: 'Circular category hierarchy is not allowed.' });
        }
        const cat = await Category.findById(current).select('parent').lean();
        if (!cat) {
          break;
        }
        current = cat.parent;
        depth++;
      }
    }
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
    const Equipment = require('../models/Equipment');
    if (await Category.exists({ parent: req.params.id })) {
      return res.status(400).json({ error: 'Move or delete this category’s subcategories before deleting it.' });
    }
    if (await Equipment.exists({ categories: req.params.id })) {
      return res.status(400).json({ error: 'Remove this category from equipments before deleting it.' });
    }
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
