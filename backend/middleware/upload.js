const multer = require('multer');
const path = require('path');
const sharp = require('sharp');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Store files in memory temporarily so sharp can process them
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.ico']);
  const extension = path.extname(file.originalname).toLowerCase();
  if (file.mimetype.startsWith('image/') && allowedExtensions.has(extension)) {
    return cb(null, true);
  }
  cb(new Error('Choose a valid image file (JPG, PNG, WEBP, GIF or ICO).'));
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB max upload
  fileFilter: fileFilter
});

const mediaUpload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.ico', '.svg']);
    if (file.mimetype.startsWith('image/') && allowed.has(extension)) return cb(null, true);
    return cb(new Error('Choose a valid image file (JPG, PNG, WEBP, GIF, ICO or SVG).'));
  },
});

// Middleware to process and compress images using sharp
const processImage = async (req, res, next) => {
  if (!req.file) {
    return next();
  }

  try {
    const filename = `img-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
    const filepath = path.join(uploadsDir, filename);

    const isIcon = ['image/x-icon', 'image/vnd.microsoft.icon'].includes(req.file.mimetype) || path.extname(req.file.originalname).toLowerCase() === '.ico';
    if (isIcon) {
      const originalFilename = `img-${Date.now()}-${Math.round(Math.random() * 1e9)}.ico`;
      await fs.promises.writeFile(path.join(uploadsDir, originalFilename), req.file.buffer);
      req.file.filename = originalFilename;
      req.file.path = `/uploads/${originalFilename}`;
      return next();
    }
    if (req.body.imageType === 'favicon') {
      const iconFilename = `img-${Date.now()}-${Math.round(Math.random() * 1e9)}.png`;
      await sharp(req.file.buffer).resize(128, 128, { fit: 'contain', background: '#ffffff' }).png().toFile(path.join(uploadsDir, iconFilename));
      req.file.filename = iconFilename;
      req.file.path = `/uploads/${iconFilename}`;
      return next();
    }
    // Resize max width to 1200px, convert to WebP with 80% quality for optimal compression & speed.
    await sharp(req.file.buffer).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(filepath);

    req.file.filename = filename;
    req.file.path = `/uploads/${filename}`;
    next();
  } catch (err) {
    console.error('Image compression error:', err);
    res.status(500).json({ error: 'Failed to process and compress image.' });
  }
};

module.exports = { upload, mediaUpload, processImage };
