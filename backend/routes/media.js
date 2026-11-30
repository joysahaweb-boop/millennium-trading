const express = require('express');
const cloudinary = require('cloudinary').v2;
const auth = require('../middleware/auth');
const { mediaUpload } = require('../middleware/upload');
const MediaAsset = require('../models/MediaAsset');

const router = express.Router();
const configured = Boolean(process.env.CLOUDINARY_URL || (
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
));
if (configured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

router.use(auth);

router.get('/', async (req, res) => {
  try {
    if (configured) {
      try {
        const cloudinaryAssets = await cloudinary.search
          .expression('folder:millennium-blog/media-library')
          .sort_by('created_at', 'desc')
          .max_results(100)
          .execute();
        if (cloudinaryAssets.resources?.length) {
          await MediaAsset.bulkWrite(cloudinaryAssets.resources.map((resource) => ({
            updateOne: {
              filter: { publicId: resource.public_id },
              update: { $set: {
                publicId: resource.public_id,
                secureUrl: resource.secure_url,
                resourceType: resource.resource_type,
                format: resource.format,
                originalFilename: resource.filename || resource.public_id.split('/').pop(),
                width: resource.width,
                height: resource.height,
                bytes: resource.bytes,
              } },
              upsert: true,
            },
          })), { ordered: false });
        }
      } catch (syncError) {
        console.error('Cloudinary media sync failed; returning MongoDB library cache:', syncError.message);
      }
    }
    const filter = {};
    const search = String(req.query.search || '').trim();
    if (search) filter.originalFilename = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const assets = await MediaAsset.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json(assets);
  } catch (error) {
    res.status(500).json({ error: 'Could not load media library.' });
  }
});

router.post('/upload', mediaUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' });
  if (!configured) return res.status(503).json({ error: 'Cloudinary is not configured on the server.' });
  let uploaded;
  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        folder: 'millennium-blog/media-library',
        resource_type: 'image',
        use_filename: true,
        unique_filename: true,
        filename_override: req.file.originalname,
      }, (error, response) => (error ? reject(error) : resolve(response)));
      stream.end(req.file.buffer);
    });
    uploaded = result;
    const asset = await MediaAsset.findOneAndUpdate(
      { publicId: result.public_id },
      { $set: {
        publicId: result.public_id,
        secureUrl: result.secure_url,
        resourceType: result.resource_type,
        format: result.format,
        originalFilename: req.file.originalname,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
      } },
      { new: true, upsert: true, runValidators: true },
    );
    res.status(201).json(asset);
  } catch (error) {
    if (uploaded?.public_id) {
      await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: uploaded.resource_type }).catch(() => {});
    }
    const safeMessage = String(error.message || 'Unknown Cloudinary error').slice(0, 400);
    console.error('Media upload failed:', safeMessage, error.http_code ? `(HTTP ${error.http_code})` : '');
    res.status(502).json({
      error: `Cloudinary upload failed: ${safeMessage}`,
      providerCode: Number(error.http_code) || undefined,
    });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const altText = String(req.body.altText || '').trim().slice(0, 500);
    const asset = await MediaAsset.findByIdAndUpdate(req.params.id, { $set: { altText } }, { new: true });
    if (!asset) return res.status(404).json({ error: 'Media item not found.' });
    res.json(asset);
  } catch (error) {
    res.status(400).json({ error: 'Could not update media metadata.' });
  }
});

router.delete('/:id', async (req, res) => {
  if (!configured) return res.status(503).json({ error: 'Cloudinary is not configured on the server.' });
  try {
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Media item not found.' });
    const result = await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.resourceType || 'image', invalidate: true });
    if (result.result !== 'ok' && result.result !== 'not found') {
      return res.status(502).json({ error: 'Cloudinary did not confirm deletion; the library record was kept.' });
    }
    await MediaAsset.deleteOne({ _id: asset._id });
    res.json({ message: 'Media permanently deleted.', id: asset._id });
  } catch (error) {
    console.error('Media deletion failed:', error.message);
    res.status(500).json({ error: 'Could not delete this media item.' });
  }
});

module.exports = router;