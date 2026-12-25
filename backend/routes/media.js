const express = require('express');
const cloudinary = require('cloudinary').v2;
const auth = require('../middleware/auth');
const { mediaUpload } = require('../middleware/upload');
const MediaAsset = require('../models/MediaAsset');
const Equipment = require('../models/Equipment');
const { cloudinaryUrlReferencesPublicId } = require('../utils/cloudinaryPublicId');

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

// Cloudinary is the source of truth, but searching it on every library open is
// slow. Keep normal reads on the local cache and allow an explicit sync when needed.
router.get('/', async (req, res) => {
  try {
    if (configured && req.query.sync === 'true') {
      try {
        const cloudinaryAssets = await cloudinary.search
          .expression('folder:millennium-blog/media-library')
          .sort_by('created_at', 'desc')
          .max_results(500)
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
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 60));
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const attachmentFilter = req.query.attachment;
    const postImages = await Equipment.find({ $or: [{ featuredImage: { $nin: ['', null] } }, { gallery: { $exists: true, $ne: [] } }] }).select('featuredImage gallery').lean();
    const referencedUrls = [...new Set(postImages.flatMap((equipment) => [equipment.featuredImage, ...(equipment.gallery || [])]).filter((url) => typeof url === 'string' && url))];
    const libraryAssets = await MediaAsset.find({}).select('_id publicId secureUrl').lean();
    const matchingIds = libraryAssets.filter((asset) => referencedUrls.some((url) => cloudinaryUrlReferencesPublicId(url, asset.publicId, asset.secureUrl))).map((asset) => asset._id);
    if (attachmentFilter === 'attached' || attachmentFilter === 'unattached') {
      filter._id = attachmentFilter === 'attached' ? { $in: matchingIds } : { $nin: matchingIds };
    }
    const sortKey = String(req.query.sort || 'date');
    const direction = req.query.direction === 'asc' ? 1 : -1;
    const sort = sortKey === 'name' ? { originalFilename: direction, _id: 1 } : { createdAt: direction, _id: 1 };
    const [assets, total] = await Promise.all([
      MediaAsset.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      MediaAsset.countDocuments(filter),
    ]);
    const enriched = assets.map((asset) => {
      const attached = matchingIds ? matchingIds.some((id) => String(id) === String(asset._id)) : undefined;
      return { ...asset, ...(attached === undefined ? {} : { attached, attachedPostCount: attached ? 1 : 0 }) };
    });
    res.json({ items: enriched, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: 'Could not load media library.' });
  }
});

async function bulkDeleteMedia(req, res) {
  if (!configured) return res.status(503).json({ error: 'Cloudinary is not configured on the server.' });
  const ids = [...new Set(Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [])].slice(0, 100);
  if (!ids.length) return res.status(400).json({ error: 'Select at least one media item to delete.' });
  try {
    const assets = await MediaAsset.find({ _id: { $in: ids } }).lean();
    const results = await Promise.all(assets.map(async (asset) => {
      try {
        const result = await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.resourceType || 'image', type: 'upload', invalidate: true });
        if (result.result !== 'ok' && result.result !== 'not found') throw new Error('Cloudinary did not confirm deletion.');
        await MediaAsset.deleteOne({ _id: asset._id });
        return { id: String(asset._id), ok: true };
      } catch (error) {
        return { id: String(asset._id), ok: false, error: String(error.message || 'Cloudinary deletion failed.').slice(0, 240) };
      }
    }));
    res.json({ results, deleted: results.filter((entry) => entry.ok).length, failed: results.filter((entry) => !entry.ok).length });
  } catch (error) {
    const detail = String(error.message || 'Media database deletion failed.').slice(0, 240);
    res.status(500).json({ error: `Could not delete selected media: ${detail}` });
  }
}

router.post('/bulk-delete', bulkDeleteMedia);

// Support DELETE as well for clients/proxies that restrict JSON POST actions.
router.delete('/bulk-delete', bulkDeleteMedia);

async function deleteMediaAsset(req, res) {
  if (!configured) return res.status(503).json({ error: 'Cloudinary is not configured on the server.' });
  try {
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Media item not found in the media database.' });
    const result = await cloudinary.uploader.destroy(asset.publicId, {
      resource_type: asset.resourceType || 'image',
      type: 'upload',
      invalidate: true,
    });
    if (result.result !== 'ok' && result.result !== 'not found') {
      return res.status(502).json({ error: `Cloudinary did not confirm deletion (${result.result || 'unknown result'}). The library record was kept.` });
    }
    await MediaAsset.deleteOne({ _id: asset._id });
    return res.json({ message: 'Media permanently deleted.', id: String(asset._id) });
  } catch (error) {
    const status = Number(error.http_code) || 502;
    const detail = String(error.message || 'Unknown Cloudinary error').slice(0, 240);
    console.error('Media deletion failed:', detail);
    return res.status(status >= 400 && status < 600 ? status : 502).json({ error: `Could not delete media from Cloudinary: ${detail}` });
  }
}

router.delete('/:id', deleteMediaAsset);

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
    const updates = {};
    if (req.body.altText !== undefined) updates.altText = String(req.body.altText || '').trim().slice(0, 500);
    if (req.body.displayName !== undefined) updates.displayName = String(req.body.displayName || '').trim().slice(0, 200);
    const asset = await MediaAsset.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ error: 'Media item not found.' });
    res.json(asset);
  } catch (error) {
    res.status(400).json({ error: 'Could not update media name or alternative text.' });
  }
});

module.exports = router;