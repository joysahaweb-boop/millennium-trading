const express = require('express');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const { upload, processImage } = require('../middleware/upload');
const { analyzeSEO, generateSEOFields } = require('../utils/seoAnalyzer');

const router = express.Router();

router.post('/upload', auth, upload.single('featuredImage'), processImage, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose an image.' });
  res.status(201).json({ url: req.file.path, filename: req.file.filename });
});

router.get('/product-options', auth, async (req, res) => {
  try {
    const products = await Post.find({ _id: { $ne: req.query.exclude } })
      .select('title slug featuredImage imageAlt status')
      .sort({ title: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product options.' });
  }
});

router.post('/gallery-upload', auth, upload.array('galleryImages', 30), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'Please choose one or more images.' });
  try {
    const sharp = require('sharp');
    const path = require('path');
    const uploadDir = path.join(__dirname, '../uploads');
    const urls = await Promise.all(req.files.map(async (file) => {
      const filename = `img-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      await sharp(file.buffer).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(uploadDir, filename));
      return `/uploads/${filename}`;
    }));
    res.status(201).json({ urls });
  } catch (err) {
    console.error('Gallery image processing error:', err);
    res.status(500).json({ error: 'Failed to process gallery images.' });
  }
});

async function generateUniqueSlug(title, excludeId = null) {
  let baseSlug = title.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
  if (!baseSlug) baseSlug = 'post';
  let slug = baseSlug;
  let counter = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Post.findOne(query);
    if (!existing) break;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  return slug;
}

// 1. Get All Posts (Admin view)
router.get('/', auth, async (req, res) => {
  try {
    const { search, category, status, sort: sortField, direction } = req.query;
    const query = {};
    if (search) query.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (category) query.categories = category;
    if (status) query.status = status;

    const sort = sortField === 'name'
      ? { title: direction === 'asc' ? 1 : -1 }
      : { createdAt: direction === 'asc' ? 1 : -1 };
    const posts = await Post.find(query)
      .select('title slug excerpt featuredImage imageAlt categories status publishedAt createdAt views averageTimeSpentSeconds seoScore seoSuggestions')
      .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
      .sort(sort)
      .lean();
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch posts.' });
  }
});

// 2. Get Single Post by ID (Admin view)
router.get('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedProducts', 'title slug featuredImage imageAlt');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch post.' });
  }
});

router.get('/:id/preview', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate({ path: 'categories', select: 'name slug parent' }).lean();
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.set('Cache-Control', 'private, no-store');
    res.json(post);
  } catch (error) {
    res.status(400).json({ error: 'Could not load this post preview.' });
  }
});

// 3. Create Post
router.post('/', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, slug: requestedSlug, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription, gallery, youtubeUrl, relatedProducts } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });

    const slug = requestedSlug ? await generateUniqueSlug(requestedSlug) : await generateUniqueSlug(title);
    const featuredImageUrl = req.file ? req.file.path : (req.body.featuredImage || '');
    let parsedCategories = [];
    if (categories) {
      try { parsedCategories = typeof categories === 'string' ? JSON.parse(categories) : categories; }
      catch (e) { parsedCategories = Array.isArray(categories) ? categories : [categories]; }
    }

    const excerptValue = excerpt || content.replace(/<[^>]*>/g, '').substring(0, 150) + '...';
    const seoFields = generateSEOFields({ title, content, excerpt: excerptValue, focusKeyword, metaTitle, metaDescription });
    const seoResult = analyzeSEO({ title, content, ...seoFields, featuredImage: featuredImageUrl, imageAlt });

    const newPost = await Post.create({
      title, slug, content,
      excerpt: excerptValue,
      featuredImage: featuredImageUrl,
      imageAlt: imageAlt || '',
      gallery: Array.isArray(gallery) ? gallery : [],
      youtubeUrl: youtubeUrl || '',
      relatedProducts: Array.isArray(relatedProducts) ? relatedProducts.slice(0, 4) : [],
      categories: parsedCategories,
      status: status || 'Draft',
      ...seoFields,
      seoScore: seoResult.seoScore,
      seoSuggestions: seoResult.seoSuggestions,
      publishedAt: status === 'Published' ? new Date() : null
    });

    const populated = await Post.findById(newPost._id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedProducts', 'title slug featuredImage imageAlt');
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// 4. Update Post
router.put('/:id', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription, gallery, youtubeUrl, relatedProducts } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const titleChanged = Boolean(title && title !== post.title);
    if (titleChanged) post.title = title;
    if (req.body.slug && req.body.slug !== post.slug) post.slug = await generateUniqueSlug(req.body.slug, post._id);
    else if (titleChanged) post.slug = await generateUniqueSlug(title, post._id);
    if (content !== undefined) post.content = content;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (imageAlt !== undefined) post.imageAlt = imageAlt;
    if (gallery !== undefined) post.gallery = Array.isArray(gallery) ? gallery : [];
    if (youtubeUrl !== undefined) post.youtubeUrl = youtubeUrl;
    if (relatedProducts !== undefined) post.relatedProducts = Array.isArray(relatedProducts) ? relatedProducts.slice(0, 4) : [];
    if (req.file) post.featuredImage = req.file.path;
    else if (typeof req.body.featuredImage === 'string') post.featuredImage = req.body.featuredImage.trim();

    if (categories !== undefined) {
      try { post.categories = typeof categories === 'string' ? JSON.parse(categories) : categories; }
      catch (e) { post.categories = Array.isArray(categories) ? categories : [categories]; }
    }

    if (status && status !== post.status) {
      post.status = status;
      if (status === 'Published' && !post.publishedAt) post.publishedAt = new Date();
    }

    const seoFields = generateSEOFields({
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      focusKeyword: focusKeyword !== undefined ? focusKeyword : post.focusKeyword,
      metaTitle: metaTitle !== undefined ? metaTitle : post.metaTitle,
      metaDescription: metaDescription !== undefined ? metaDescription : post.metaDescription
    });
    post.focusKeyword = seoFields.focusKeyword;
    post.metaTitle = seoFields.metaTitle;
    post.metaDescription = seoFields.metaDescription;

    const seoResult = analyzeSEO({
      title: post.title, content: post.content, ...seoFields,
      featuredImage: post.featuredImage, imageAlt: post.imageAlt
    });
    post.seoScore = seoResult.seoScore;
    post.seoSuggestions = seoResult.seoSuggestions;

    await post.save();
    const updated = await Post.findById(post._id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedProducts', 'title slug featuredImage imageAlt');
    res.json(updated);
  } catch (err) {
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Failed to update post.' });
  }
});

// 5. Delete Post
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.json({ message: 'Post deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});

module.exports = router;
