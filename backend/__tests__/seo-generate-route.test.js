const express = require('express');
const request = require('supertest');

jest.mock('../middleware/auth', () => (req, res, next) => next());
jest.mock('../middleware/upload', () => ({
  upload: { single: () => (req, res, next) => next(), array: () => (req, res, next) => next() },
  processImage: (req, res, next) => next(),
}));
jest.mock('../models/Equipment', () => ({
  findById: jest.fn(() => ({
    populate: jest.fn().mockResolvedValue({
      title: 'Heidelberg printing press',
      excerpt: 'Used printing press listing.',
      content: '<p>Heidelberg printing press</p>',
      categories: [{ name: 'Offset Press' }],
      imageAlt: 'Printing press',
    }),
  })),
}));

const postsRouter = require('../routes/equipments');

describe('POST /seo/generate', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/equipments', postsRouter);
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key';
    delete process.env.GEMINI_MODEL;
  });

  afterAll(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
    global.fetch = originalFetch;
  });

  it('sends the new model to Interactions and returns the parsed SEO draft', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'completed',
        steps: [
          { type: 'thought', content: [{ type: 'text', text: 'Drafting factual SEO copy.' }] },
          {
            type: 'model_output',
            content: [{
              type: 'text',
              text: JSON.stringify({
                title: 'Heidelberg printing press | Millennium Trading',
                metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
                description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
                imageAlt: 'Heidelberg printing press',
              }),
            }],
          },
        ],
      }),
    });

    const response = await request(app).post('/api/equipments/123/seo/generate');

    expect(response.status).toBe(200);
    expect(response.body.title).toContain('Heidelberg printing press');
    expect(response.body.title).toContain('Millennium Trading');
    expect(response.body.title.length).toBeGreaterThanOrEqual(50);
    expect(response.body.title.length).toBeLessThanOrEqual(60);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Api-Revision': '2026-05-20' }),
        body: expect.stringContaining('Correct the contact email to info@millennium-trading.com'),
      }),
    );
    const sentBody = global.fetch.mock.calls[0][1].body;
    expect(sentBody).toContain('"model":"gemini-3.5-flash-lite"');
    expect(sentBody).toContain('https://api.whatsapp.com/send/?phone=12489176810');
    expect(sentBody).toContain('https://www.facebook.com/people/Millennium-Trading/100015857493045/');
    expect(sentBody).toContain('https://msng.link/o/?12489176810=vi');
  });

  it('reports incomplete interaction status clearly', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'incomplete', steps: [] }),
    });

    const response = await request(app).post('/api/equipments/123/seo/generate');

    expect(response.status).toBe(502);
    expect(response.body.error).toContain('incomplete');
  });

  it('includes chat history context when generating an SEO draft', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'completed',
        steps: [{
          type: 'model_output',
          content: [{
            type: 'text',
            text: JSON.stringify({
              title: '2012 Heidelberg Press | Millennium Trading',
              metaDescription: 'Find a 2012 Heidelberg printing press, prepared for international buyers. Millennium Trading can help with export details and equipment inquiries. Contact us for details.',
              description: 'The used 2012 Heidelberg printing press is prepared for international buyers. This listing presents verified details about the machine for print businesses evaluating equipment options. Review the available specifications and contact Millennium Trading to discuss your production needs, ask questions, and request further information. Our team can help international buyers understand this listing and provide a direct path to inquire about the press.',
              imageAlt: '2012 Heidelberg printing press',
            }),
          }],
        }],
      }),
    });

    const response = await request(app)
      .post('/api/equipments/123/seo/generate')
      .send({
        chatHistory: [
          { role: 'user', text: 'Year is 2012, emphasize export readiness.' },
          { role: 'assistant', text: 'Got it, I will include the 2012 year and export readiness.' },
        ],
      });

    expect(response.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      expect.objectContaining({
        body: expect.stringContaining('Year is 2012, emphasize export readiness.'),
      }),
    );
  });

  it('supports chatting with AI and rejects empty messages', async () => {
    const emptyRes = await request(app).post('/api/equipments/123/seo/chat').send({ message: '   ' });
    expect(emptyRes.status).toBe(400);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'completed',
        steps: [
          { type: 'thought', content: [{ type: 'text', text: 'Reviewing context.' }] },
          { type: 'model_output', content: [{ type: 'text', text: 'Noted! Click Generate draft when you are ready.' }] },
        ],
      }),
    });

    const response = await request(app)
      .post('/api/equipments/123/seo/chat')
      .send({
        message: 'Focus on international print buyers',
        history: [{ role: 'user', text: 'Year is 2012' }],
      });

    expect(response.status).toBe(200);
    expect(response.body.reply).toBe('Noted! Click Generate draft when you are ready.');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Api-Revision': '2026-05-20' }),
        body: expect.stringContaining('Focus on international print buyers'),
      }),
    );
  });

  it('returns an API error when Gemini rejects the request', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: 'Model is not available.' } }),
    });

    const response = await request(app).post('/api/equipments/123/seo/generate');

    expect(response.status).toBe(502);
    expect(response.body.error).toBe('Model is not available.');
  });

  it('validates canonicalUrl and schemaMarkup on approve', async () => {
    const badCanonical = await request(app)
      .put('/api/equipments/123/seo/approve')
      .send({
        title: 'Heidelberg press',
        metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
        description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
        canonicalUrl: 'javascript:alert(1)',
      });
    expect(badCanonical.status).toBe(400);
    expect(badCanonical.body.error).toContain('Canonical URL');

    const badSchema = await request(app)
      .put('/api/equipments/123/seo/approve')
      .send({
        title: 'Heidelberg press',
        metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
        description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
        schemaMarkup: '{not valid json',
      });
    expect(badSchema.status).toBe(400);
    expect(badSchema.body.error).toContain('valid JSON');
  });

  it('saves focusKeyword, canonicalUrl, robotsIndex, and formatted schemaMarkup on approve', async () => {
    const Equipment = require('../models/Equipment');
    const savedPost = {
      _id: '123',
      title: 'Heidelberg printing press',
      content: '<p>Heidelberg printing press</p>',
      featuredImage: 'https://example.com/press.jpg',
      imageAlt: 'Old alt',
      save: jest.fn().mockResolvedValue(true),
    };
    Equipment.findById.mockResolvedValueOnce(savedPost);

    const response = await request(app)
      .put('/api/equipments/123/seo/approve')
      .send({
        focusKeyword: 'used Heidelberg press',
        title: 'Heidelberg Printing Press | Millennium Trading',
        metaDescription: 'Find used Heidelberg printing press equipment with verified details and support from Millennium Trading. Email info@millennium-trading.com or request a quote.',
        description: 'Millennium Trading supplies used Heidelberg printing equipment for print businesses. Review the available listing information to learn about the machine and its stated features. Buyers can contact the team to discuss requirements and ask for additional details. Get in touch with Millennium Trading to inquire about this printing press and receive assistance with your equipment search.',
        imageAlt: 'Heidelberg printing press',
        canonicalUrl: 'https://www.millennium-trading.com/equipment/heidelberg-press',
        robotsIndex: 'noindex',
        schemaMarkup: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Heidelberg Printing Press' }),
      });

    expect(response.status).toBe(200);
    expect(savedPost.focusKeyword).toBe('used Heidelberg press');
    expect(savedPost.canonicalUrl).toBe('https://www.millennium-trading.com/equipment/heidelberg-press');
    expect(savedPost.robotsIndex).toBe('noindex');
    expect(JSON.parse(savedPost.schemaMarkup)['@type']).toBe('Product');
    expect(savedPost.save).toHaveBeenCalledTimes(1);
  });

  it('retries temporary capacity errors and then gives a retryable response', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: 'Model is experiencing high demand.' } }),
    });

    const response = await request(app).post('/api/equipments/123/seo/generate');

    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(response.status).toBe(502);
    expect(response.body.retryable).toBe(true);
    expect(response.body.error).toContain('Please wait a moment and try again.');
  });
});