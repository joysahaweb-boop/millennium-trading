const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  content: { type: String, required: true },
  excerpt: { type: String, default: '' },
  featuredImage: { type: String, default: '' },
  imageAlt: { type: String, default: '' },
  gallery: [{ type: String }],
  youtubeUrl: { type: String, default: '' },
  // relatedEquipments from ACF are external equipment IDs, not references to other Equipments
  // Store as array of objects with id/title/slug for external equipment references
  relatedEquipments: [{ type: mongoose.Schema.Types.Mixed }],
  categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  status: { type: String, enum: ['Draft', 'Published', 'publish', 'draft'], default: 'Draft' },
  
  // SEO fields
  focusKeyword: { type: String, default: '' },
  metaTitle: { type: String, default: '' },
  metaDescription: { type: String, default: '' },
  canonicalUrl: { type: String, default: '' },
  robotsIndex: { type: String, enum: ['index', 'noindex'], default: 'index' },
  schemaMarkup: { type: String, default: '' },
  seoScore: { type: String, enum: ['Good', 'Needs Improvement', 'Poor'], default: 'Poor' },
  seoSuggestions: [{ type: String }],

  // Analytics fields
  views: { type: Number, default: 0 },
  totalTimeSpentSeconds: { type: Number, default: 0 },
  averageTimeSpentSeconds: { type: Number, default: 0 },

  publishedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Support the common public feed/category queries and admin status filters.
equipmentSchema.index({ status: 1, publishedAt: -1, createdAt: -1 });
equipmentSchema.index({ categories: 1, status: 1, publishedAt: -1, createdAt: -1 });

// Update the updatedAt timestamp on save
equipmentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.status === 'Published' && !this.publishedAt) {
    this.publishedAt = Date.now();
  }
  next();
});

module.exports = mongoose.model('Equipment', equipmentSchema, 'posts');
