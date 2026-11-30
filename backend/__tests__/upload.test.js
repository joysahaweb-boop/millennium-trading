const { upload } = require('../middleware/upload');

describe('Upload middleware', () => {
  it('should reject SVG files', () => {
    const file = {
      originalname: 'malicious.svg',
      mimetype: 'image/svg+xml'
    };

    upload.fileFilter(null, file, (err, accepted) => {
      expect(err).toBeDefined();
      expect(err.message).toContain('valid image file');
    });
  });

  it('should accept JPG files', () => {
    const file = {
      originalname: 'photo.jpg',
      mimetype: 'image/jpeg'
    };

    upload.fileFilter(null, file, (err, accepted) => {
      expect(err).toBeNull();
      expect(accepted).toBe(true);
    });
  });
});