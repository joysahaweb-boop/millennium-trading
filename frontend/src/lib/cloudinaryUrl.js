const CLOUDINARY_IMAGE_URL = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(.*)$/i;

export function optimizeCloudinaryUrl(url, width = 1200) {
  if (typeof url !== 'string') return '';
  const match = url.match(CLOUDINARY_IMAGE_URL);
  if (!match) return url;

  const [, assetPath] = match;
  const firstSegment = assetPath.split('/')[0];
  if (/^(?:f_auto|q_auto|c_limit|w_\d|dpr_auto)(?:,|$)/.test(firstSegment)) return url;

  const safeWidth = Math.min(2400, Math.max(160, Math.round(Number(width) || 1200)));
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${safeWidth}/`);
}