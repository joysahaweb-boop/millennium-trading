function cloudinaryPublicIdFromUrl(value) {
  if (typeof value !== 'string') return '';
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(value).pathname);
  } catch {
    return '';
  }

  const uploadMarker = '/image/upload/';
  const uploadIndex = pathname.indexOf(uploadMarker);
  if (uploadIndex < 0) return '';
  let deliveryPath = pathname.slice(uploadIndex + uploadMarker.length);
  // A version segment marks the beginning of the public ID, regardless of
  // which transformations Cloudinary placed before it.
  const versionMatch = deliveryPath.match(/(?:^|\/)v\d+\/(.*)$/i);
  if (versionMatch) deliveryPath = versionMatch[1];
  else {
    // URLs without a version still commonly have one or more transformation
    // segments. Remove known transform components while preserving folders.
    const segments = deliveryPath.split('/');
    while (segments.length > 1 && /^(?:f_|q_|c_|w_|h_|dpr_|e_|g_|ar_|r_|fl_|l_|b_)[^/]*(?:,.*)?$/i.test(segments[0])) {
      segments.shift();
    }
    deliveryPath = segments.join('/');
  }
  return deliveryPath.replace(/\.[^/.]+$/, '').replace(/^\/+|\/+$/g, '');
}

function cloudinaryUrlReferencesPublicId(url, publicId, exactUrl) {
  if (typeof url !== 'string' || typeof publicId !== 'string' || !publicId) return false;
  if (url === exactUrl) return true;
  return cloudinaryPublicIdFromUrl(url) === publicId.replace(/\.[^/.]+$/, '');
}

module.exports = { cloudinaryPublicIdFromUrl, cloudinaryUrlReferencesPublicId };