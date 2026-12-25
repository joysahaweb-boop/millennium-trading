import { cleanPostContent } from '../src/app/equipment/[slug]/SingleEquipmentContent';

jest.mock('sanitize-html', () => jest.fn((html, options) => {
  expect(options.allowedTags).not.toContain('script');
  expect(options.allowedSchemes).not.toContain('javascript');
  const clean = String(html).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/href="javascript:[^"]*"/gi, '');
  return clean.replace(/<a\b([^>]*)>/gi, (tag, attributes) => {
    const transformed = options.transformTags.a('a', { href: attributes.match(/href="([^"]*)"/)?.[1] || '' });
    return `<a href="${transformed.attribs.href}" rel="${transformed.attribs.rel}">`;
  });
}));

describe('WordPress equipment HTML sanitizer', () => {
  it('keeps normal formatting and removes scripts and unsafe link schemes', () => {
    const safe = cleanPostContent('<h2>Machine</h2><p><strong>Good</strong> <a href="javascript:alert(1)">details</a></p><script>alert(1)</script>');
    expect(safe).toContain('<h2>Machine</h2>');
    expect(safe).toContain('<strong>Good</strong>');
    expect(safe).not.toContain('<script');
    expect(safe).not.toContain('javascript:');
    expect(safe).toContain('rel="nofollow noopener noreferrer"');
  });
});