const mongoose = require('mongoose');

const contactInquirySchema = new mongoose.Schema({
  formType: { type: String, enum: ['contact', 'sell'], default: 'contact', index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: '', trim: true },
  company: { type: String, default: '', trim: true },
  country: { type: String, default: '', trim: true },
  equipment: { type: String, default: '', trim: true },
  message: { type: String, default: '', trim: true },
  status: { type: String, enum: ['New', 'Read', 'Closed'], default: 'New', index: true },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('ContactInquiry', contactInquirySchema);