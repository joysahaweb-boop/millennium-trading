const { analyzeSEO, generateSEOFields } = require('../utils/seoAnalyzer');

describe('SEO field generation and scoring', () => {
  it('generates title-aligned metadata and counts custom meta titles in SEO health', () => {
    const equipment = {
      title: 'Heidelberg KORA',
      content: '<p>Heidelberg KORA</p><p>Maximum paper size details.</p>',
      featuredImage: 'https://res.cloudinary.com/example/image.jpg',
      imageAlt: 'Heidelberg KORA',
    };
    const fields = generateSEOFields({ ...equipment, focusKeyword: equipment.title });
    const result = analyzeSEO({ ...equipment, ...fields });

    expect(fields.focusKeyword).toBe(equipment.title);
    expect(fields.metaTitle).toBe(equipment.title);
    expect(fields.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(fields.metaDescription.length).toBeLessThanOrEqual(160);
    expect(result.seoScore).toBe('Good');
  });
});