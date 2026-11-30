const mongoose = require('mongoose');

const mediaAssetSchema = new mongoose.Schema({
  publicId: { type: String, required: true, unique: true, index: true },
  secureUrl: { type: String, required: true },
  resourceType: { type: String, default: 'image' },
  format: { type: String, default: '' },
  originalFilename: { type: String, default: '' },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
  bytes: { type: Number, default: 0 },
  altText: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('MediaAsset', mediaAssetSchema);