const express = require('express');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const { upload, processImage } = require('../middleware/upload');
const { analyzeSEO } = require('../utils/seoAnalyzer');

const router = express.Router();

router.post('/upload', auth, upload.single('featuredImage'), processImage, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose an image.' });
  res.status(201).json({ url: req.file.path, filename: req.file.filename });
});

async function generateUniqueSlug(title, excludeId = null) {
  let baseSlug = title.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
  if (!baseSlug) baseSlug = 'post';
  let slug = baseSlug;
  let counter = 1;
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
    const { search, category, status } = req.query;
    const query = {};
    if (search) query.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (category) query.categories = category;
    if (status) query.status = status;

    const posts = await Post.find(query).populate('categories', 'name slug').sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch posts.' });
  }
});

// 2. Get Single Post by ID (Admin view)
router.get('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('categories', 'name slug');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch post.' });
  }
});

// 3. Create Post
router.post('/', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, slug: requestedSlug, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });

    const slug = requestedSlug ? await generateUniqueSlug(requestedSlug) : await generateUniqueSlug(title);
    const featuredImageUrl = req.file ? req.file.path : (req.body.featuredImage || '');
    let parsedCategories = [];
    if (categories) {
      try { parsedCategories = typeof categories === 'string' ? JSON.parse(categories) : categories; }
      catch (e) { parsedCategories = Array.isArray(categories) ? categories : [categories]; }
    }

    const seoResult = analyzeSEO({ title, content, focusKeyword, metaTitle, metaDescription, featuredImage: featuredImageUrl, imageAlt });

    const newPost = await Post.create({
      title, slug, content,
      excerpt: excerpt || content.replace(/<[^>]*>/g, '').substring(0, 150) + '...',
      featuredImage: featuredImageUrl,
      imageAlt: imageAlt || '',
      categories: parsedCategories,
      status: status || 'Draft',
      focusKeyword: focusKeyword || '',
      metaTitle: metaTitle || title,
      metaDescription: metaDescription || excerpt || '',
      seoScore: seoResult.seoScore,
      seoSuggestions: seoResult.seoSuggestions,
      publishedAt: status === 'Published' ? new Date() : null
    });

    const populated = await Post.findById(newPost._id).populate('categories', 'name slug');
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// 4. Update Post
router.put('/:id', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const titleChanged = Boolean(title && title !== post.title);
    if (titleChanged) post.title = title;
    if (req.body.slug && req.body.slug !== post.slug) post.slug = await generateUniqueSlug(req.body.slug, post._id);
    else if (titleChanged) post.slug = await generateUniqueSlug(title, post._id);
    if (content !== undefined) post.content = content;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (imageAlt !== undefined) post.imageAlt = imageAlt;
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

    if (focusKeyword !== undefined) post.focusKeyword = focusKeyword;
    if (metaTitle !== undefined) post.metaTitle = metaTitle;
    if (metaDescription !== undefined) post.metaDescription = metaDescription;

    const seoResult = analyzeSEO({
      title: post.title, content: post.content, focusKeyword: post.focusKeyword,
      metaTitle: post.metaTitle, metaDescription: post.metaDescription,
      featuredImage: post.featuredImage, imageAlt: post.imageAlt
    });
    post.seoScore = seoResult.seoScore;
    post.seoSuggestions = seoResult.seoSuggestions;

    await post.save();
    const updated = await Post.findById(post._id).populate('categories', 'name slug');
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
