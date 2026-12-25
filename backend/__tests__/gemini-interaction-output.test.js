const { extractInteractionText, parseSeoDraftJson, normalizeSeoDraft } = require('../routes/equipments');

describe('Gemini Interactions text output extraction', () => {
  it('reads the final model_output step and ignores thought steps', () => {
    expect(extractInteractionText({
      status: 'completed',
      steps: [
        { type: 'thought', content: [{ type: 'text', text: 'Thinking about SEO...' }] },
        { type: 'model_output', content: [{ type: 'text', text: '{"title":' }, { type: 'text', text: '"Example"}' }] },
      ],
    })).toBe('{"title":"Example"}');
  });

  it('reads the documented output_text response', () => {
    expect(extractInteractionText({ output_text: '{"title":"Example"}' })).toBe('{"title":"Example"}');
  });

  it('reads text parts from output content arrays', () => {
    expect(extractInteractionText({ outputs: [{ type: 'text', content: [{ type: 'text', text: '{"title":' }, { type: 'text', text: '"Example"}' }] }] }))
      .toBe('{"title":"Example"}');
  });

  it('reads output text wrappers and returns empty for no text', () => {
    expect(extractInteractionText({ outputs: [{ output_text: '{"title":"Example"}' }] })).toBe('{"title":"Example"}');
    expect(extractInteractionText({ outputs: [{ type: 'function_call', name: 'noop' }] })).toBe('');
  });

  it('parses fenced JSON and tolerates missing optional imageAlt', () => {
    const draft = parseSeoDraftJson(JSON.stringify({
      focusKeyword: 'Heildelberg press',
      title: 'Heildelberg Press Machine for Sale',
      metaDescription: 'Discover this Heildelberg press machine, inspected and available from Millennium Trading. Email info@Millennium-Trading.co or request a quote for details.',
      description: 'Millenium Trading supply a wide range of Heildelberg printing press spare parts for professional print operations. Buyers can discuss available components and request information about their requirements. The team can help identify relevant parts based on the details provided. Contact Millennium Trading by email to ask about suitable components and availability for your printing equipment.',
    }));
    expect(draft).not.toBeNull();
    expect(draft.focusKeyword).toBe('Heidelberg press');
    expect(draft.title).toContain('Heidelberg');
    expect(draft.title).toContain('Millennium Trading');
    expect(draft.title.length).toBeGreaterThanOrEqual(50);
    expect(draft.title.length).toBeLessThanOrEqual(60);
    expect(draft.metaDescription).toContain('info@millennium-trading.com');
    expect(draft.metaDescription).toContain('request a quote');
    expect(draft.metaDescription.length).toBeGreaterThanOrEqual(145);
    expect(draft.metaDescription.length).toBeLessThanOrEqual(158);
    expect(draft.metaDescription).not.toContain('Millennium-Trading.co');
    expect(draft.description).toContain('Millennium Trading supplies');
    expect(draft.description).not.toContain('Millenium');
    expect(draft.description).not.toContain('Heildelberg');
    expect(draft.imageAlt).toBe('');
    expect(draft.canonicalUrl).toBe('');
    expect(draft.robotsIndex).toBe('index');
    expect(draft.schemaMarkup).toBe('');
  });

  it('never keeps a meta title identical to the focus keyword', () => {
    const draft = normalizeSeoDraft({
      focusKeyword: 'Heidelberg printing press',
      title: 'Heidelberg printing press',
      metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
      description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
    });
    expect(draft).not.toBeNull();
    expect(draft.title.toLowerCase()).not.toBe(draft.focusKeyword.toLowerCase());
  });

  it('rejects descriptions outside the requested 45-80 word range', () => {
    const draft = normalizeSeoDraft({
      focusKeyword: 'Heidelberg press',
      title: 'Heidelberg Press Equipment | Millennium Trading',
      metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
      description: 'A short description.',
    });
    expect(draft).toBeNull();
  });

  it('keeps complete 145-158 char meta descriptions and repairs slightly short 35-44 word excerpts cleanly', () => {
    const draft = normalizeSeoDraft({
      focusKeyword: 'Heidelberg Speedmaster',
      title: 'Heidelberg Speedmaster Offset Press | Millennium Trading',
      metaDescription: 'Explore this used Heidelberg Speedmaster offset press from Millennium Trading. Contact info@millennium-trading.com for specifications or a quote.',
      description: 'Millennium Trading supplies used Heidelberg Speedmaster offset printing equipment for commercial print businesses. Review the available listing details to evaluate press capabilities, configuration options, and export readiness for your production workflow.',
    });
    expect(draft).not.toBeNull();
    expect(draft.metaDescription).toBe('Explore this used Heidelberg Speedmaster offset press from Millennium Trading. Contact info@millennium-trading.com for specifications or a quote.');
    const words = draft.description.split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(45);
    expect(words.length).toBeLessThanOrEqual(80);
    expect(draft.description).toContain('info@millennium-trading.com');
  });

  it('repairs 30-44 word excerpts that already mention the email and 55-char meta prefixes', () => {
    const draft = normalizeSeoDraft({
      focusKeyword: 'Komori Lithrone press',
      title: 'Komori Lithrone Offset Press | Millennium Trading',
      metaDescription: 'Used Komori Lithrone offset printing press listed at Millennium Trading.',
      description: 'Millennium Trading supplies used Komori Lithrone offset printing equipment for commercial print shops. Review the listing details to evaluate press configuration and contact info@millennium-trading.com for availability and pricing details.',
    });
    expect(draft).not.toBeNull();
    expect(draft.metaDescription.length).toBeGreaterThanOrEqual(145);
    expect(draft.metaDescription.length).toBeLessThanOrEqual(158);
    const words = draft.description.split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(45);
    expect(words.length).toBeLessThanOrEqual(80);
  });

  it('rejects a short meta description instead of fabricating SEO copy to fill the character limit', () => {
    const draft = normalizeSeoDraft({
      focusKeyword: 'Heidelberg press',
      title: 'Used Heidelberg Printing Press | Millennium Trading',
      metaDescription: 'Available Heidelberg press. Email info@millennium-trading.com or request a quote.',
      description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
    });
    expect(draft).toBeNull();
  });
});