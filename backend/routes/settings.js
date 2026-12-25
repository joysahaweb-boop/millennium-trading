const express = require('express');
const auth = require('../middleware/auth');
const SiteSettings = require('../models/SiteSettings');
const { upload, processImage } = require('../middleware/upload');
const { decryptSecret, encryptSecret } = require('../utils/secretEncryption');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    let settings = await SiteSettings.findOne({ key: 'global' }).lean();
    if (!settings) {
      settings = await SiteSettings.findOneAndUpdate(
        { key: 'global' },
        { $setOnInsert: { key: 'global' } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      ).lean();
    }
    const publicSettings = { ...settings };
    delete publicSettings.smtpPasswordEncrypted;
    publicSettings.stockListTitle = publicSettings.stockListTitle || 'Current Stock List';
    if (typeof publicSettings.sparePartsAllPosts !== 'boolean') publicSettings.sparePartsAllPosts = true;
    publicSettings.sparePartsTitle = publicSettings.sparePartsTitle || 'Spare Parts';
    publicSettings.sparePartsPageSize = Math.min(15, Math.max(1, Number(publicSettings.sparePartsPageSize) || 15));
    const [stockCategories, spareCategories, stockPosts, sparePosts] = await Promise.all([
      require('../models/Category').find({ _id: { $in: settings.stockListCategories || [] } }).select('name slug parent').populate('parent', 'name slug').lean(),
      require('../models/Category').find({ _id: { $in: settings.sparePartsCategories || [] } }).select('name slug parent').populate('parent', 'name slug').lean(),
      require('../models/Equipment').find({ _id: { $in: settings.stockListPosts || [] }, status: 'Published' }).select('title slug featuredImage imageAlt excerpt categories').sort({ publishedAt: -1 }).lean(),
      require('../models/Equipment').find({ _id: { $in: settings.sparePartsPosts || [] }, status: 'Published' }).select('title slug featuredImage imageAlt excerpt categories').sort({ publishedAt: -1 }).lean(),
    ]);
    const stockCategoryOrder = (settings.stockListCategories || []).map((item) => String(item?._id || item));
    const stockCategoriesById = new Map(stockCategories.map((category) => [String(category._id), category]));
    publicSettings.stockListCategories = stockCategoryOrder.map((id) => stockCategoriesById.get(id)).filter(Boolean);
    publicSettings.sparePartsCategories = spareCategories;
    publicSettings.stockListPosts = stockPosts;
    publicSettings.sparePartsPosts = sparePosts;
    res.set(
      'Cache-Control',
      req.headers.authorization
        ? 'private, no-store'
        : 'public, max-age=0, s-maxage=60, stale-while-revalidate=120',
    );
    res.json(publicSettings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
});

router.get('/smtp', auth, async (req, res) => {
  try {
    const settings = await SiteSettings.findOne({ key: 'global' }).select('+smtpPasswordEncrypted').lean();
    res.json({
      configured: Boolean(settings?.smtpHost && settings?.smtpUsername && settings?.smtpPasswordEncrypted),
      smtpHost: settings?.smtpHost || '',
      smtpPort: settings?.smtpPort || 587,
      smtpEncryption: settings?.smtpEncryption || 'tls',
      smtpUsername: settings?.smtpUsername || '',
      smtpPasswordSet: Boolean(settings?.smtpPasswordEncrypted),
      smtpFromEmail: settings?.smtpFromEmail || '',
      smtpFromName: settings?.smtpFromName || 'Millennium Trading',
      smtpRecipientEmail: settings?.smtpRecipientEmail || 'info@millennium-trading.com',
    });
  } catch (error) {
    console.error('Load SMTP settings error:', error);
    res.status(500).json({ error: 'Unable to load SMTP settings.' });
  }
});

router.put('/smtp', auth, async (req, res) => {
  try {
    const smtpHost = String(req.body.smtpHost || '').trim();
    const smtpPort = Number(req.body.smtpPort);
    const smtpEncryption = String(req.body.smtpEncryption || 'tls');
    const smtpUsername = String(req.body.smtpUsername || '').trim();
    const smtpFromEmail = String(req.body.smtpFromEmail || '').trim();
    const smtpFromName = String(req.body.smtpFromName || 'Millennium Trading').trim();
    const smtpRecipientEmail = String(req.body.smtpRecipientEmail || 'info@millennium-trading.com').trim();

    if (!smtpHost || !smtpUsername || !smtpPort || smtpPort < 1 || smtpPort > 65535) {
      return res.status(400).json({ error: 'SMTP host, username and a valid port are required.' });
    }
    if (!['none', 'ssl', 'tls'].includes(smtpEncryption)) {
      return res.status(400).json({ error: 'Choose a valid SMTP encryption setting.' });
    }
    for (const address of [smtpFromEmail, smtpRecipientEmail]) {
      if (address && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
        return res.status(400).json({ error: 'Enter valid From and recipient email addresses.' });
      }
    }

    const existing = await SiteSettings.findOne({ key: 'global' }).select('+smtpPasswordEncrypted');
    const newPassword = String(req.body.smtpPassword || '');
    if (!newPassword && !existing?.smtpPasswordEncrypted) {
      return res.status(400).json({ error: 'Enter the SMTP password or app password.' });
    }
    const smtpPasswordEncrypted = newPassword ? encryptSecret(newPassword) : existing.smtpPasswordEncrypted;

    await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: { smtpHost, smtpPort, smtpEncryption, smtpUsername, smtpPasswordEncrypted, smtpFromEmail, smtpFromName, smtpRecipientEmail }, $setOnInsert: { key: 'global' } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    res.json({ message: 'SMTP settings saved securely.', configured: true, smtpPasswordSet: true });
  } catch (error) {
    console.error('Save SMTP settings error:', error);
    res.status(500).json({ error: 'Unable to save SMTP settings.' });
  }
});

router.post('/smtp/test', auth, async (req, res) => {
  try {
    const settings = await SiteSettings.findOne({ key: 'global' }).select('+smtpPasswordEncrypted').lean();
    if (!settings?.smtpHost || !settings?.smtpUsername || !settings?.smtpPasswordEncrypted) {
      return res.status(400).json({ error: 'Save complete SMTP settings before sending a test email.' });
    }
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort,
      secure: settings.smtpEncryption === 'ssl',
      requireTLS: settings.smtpEncryption === 'tls',
      auth: { user: settings.smtpUsername, pass: decryptSecret(settings.smtpPasswordEncrypted) },
    });
    await transporter.sendMail({
      from: { address: settings.smtpFromEmail || settings.smtpUsername, name: settings.smtpFromName || 'Millennium Trading' },
      to: req.admin.email,
      subject: 'SMTP test — Millennium Trading',
      text: 'Your SMTP connection is working correctly.',
    });
    res.json({ message: `Test email sent to ${req.admin.email}.` });
  } catch (error) {
    console.error('SMTP test error:', error);
    res.status(400).json({ error: `SMTP test failed: ${error.message}` });
  }
});

router.put('/', auth, async (req, res) => {
  try {
    const allowed = ['siteTitle', 'phone', 'email', 'stockListUrl', 'logoUrl', 'faviconUrl', 'whatsappUrl', 'messengerUrl', 'viberUrl', 'copyrightText', 'aboutYoutubeUrl', 'aboutPaymentLogoUrl', 'aboutLogoSlides', 'stockListCategories', 'stockListPosts', 'stockListTitle', 'sparePartsAllPosts', 'sparePartsCategories', 'sparePartsPosts', 'sparePartsTitle', 'sparePartsPageSize', 'homeAboutImageUrl', 'homeAboutImageAlt', 'homeAboutHeading', 'homeAboutSubheading', 'homeAboutParagraph1', 'homeAboutParagraph2', 'homeAboutParagraph3', 'homeAboutParagraph4', 'homeBrowseCategoryIds', 'homeBrowseManufacturerIds'];
    const values = {};
    for (const field of allowed) {
      if (typeof req.body[field] === 'string') values[field] = req.body[field].trim();
      if (field === 'aboutLogoSlides' && Array.isArray(req.body[field])) {
        values[field] = req.body[field]
          .filter((slide) => slide && typeof slide.url === 'string' && slide.url.trim())
          .slice(0, 20)
          .map((slide) => ({ url: slide.url.trim(), alt: String(slide.alt || '').trim().slice(0, 160) }));
      }
      if (['stockListCategories', 'stockListPosts', 'sparePartsCategories', 'sparePartsPosts', 'homeBrowseCategoryIds', 'homeBrowseManufacturerIds'].includes(field) && Array.isArray(req.body[field])) {
        values[field] = [...new Set(req.body[field].map((item) => item && typeof item === 'object' ? item._id : item).map(String).filter((id) => /^[0-9a-fA-F]{24}$/.test(id)))];
      }
      if (field === 'sparePartsAllPosts' && typeof req.body[field] === 'boolean') values[field] = req.body[field];
      if (['stockListTitle', 'sparePartsTitle'].includes(field) && typeof req.body[field] === 'string') values[field] = req.body[field].trim();
      if (field === 'sparePartsPageSize' && Number.isFinite(Number(req.body[field]))) values[field] = Math.min(15, Math.max(1, Math.floor(Number(req.body[field]))));
    }
    const settings = await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: values, $setOnInsert: { key: 'global' } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    res.json(settings);
  } catch (error) {
    console.error('Update site settings error:', error);
    res.status(500).json({ error: 'Failed to save site settings.' });
  }
});

router.post('/upload', auth, upload.single('image'), processImage, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose an image.' });
  res.status(201).json({ url: req.file.path });
});

module.exports = router;