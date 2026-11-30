import { optimizeCloudinaryUrl } from '../src/lib/cloudinaryUrl';

describe('Cloudinary delivery URLs', () => {
  it('adds automatic format, quality and bounded width transformations', () => {
    expect(optimizeCloudinaryUrl('https://res.cloudinary.com/demo/image/upload/v123/folder/item.jpg', 600))
      .toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_600/v123/folder/item.jpg');
  });

  it('leaves non-Cloudinary URLs unchanged and is idempotent', () => {
    expect(optimizeCloudinaryUrl('https://example.com/photo.jpg')).toBe('https://example.com/photo.jpg');
    const transformed = 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_500/v123/item.jpg';
    expect(optimizeCloudinaryUrl(transformed, 900)).toBe(transformed);
  });

  it('caps requested image widths', () => {
    expect(optimizeCloudinaryUrl('https://res.cloudinary.com/demo/image/upload/v1/item.jpg', 9000))
      .toContain('c_limit,w_2400/');
  });
});