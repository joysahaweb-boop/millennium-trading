const express = require('express');
const Equipment = require('../models/Equipment');
const auth = require('../middleware/auth');
const { upload, processImage } = require('../middleware/upload');
const { analyzeSEO, generateSEOFields } = require('../utils/seoAnalyzer');

const router = express.Router();

const SITE_ORIGIN = (process.env.SITE_URL || 'https://www.millennium-trading.com').replace(/\/$/, '');
const BRAND_PRESET_CONTEXT = {
  websiteName: 'Millennium Trading (millennium-trading)',
  websiteUrl: SITE_ORIGIN,
  email: 'info@millennium-trading.com',
  whatsapp: 'https://api.whatsapp.com/send/?phone=12489176810',
  facebook: 'https://www.facebook.com/people/Millennium-Trading/100015857493045/',
  viber: 'https://msng.link/o/?12489176810=vi',
};

function normalizeCanonicalUrl(rawValue) {
  if (typeof rawValue !== 'string') return '';
  const trimmed = rawValue.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // Invalid URL
  }
  return null;
}

function normalizeSchemaMarkup(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') return '';
  if (typeof rawValue === 'object') {
    return correctSeoTypos(JSON.stringify(rawValue, null, 2)).slice(0, 10000);
  }
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  const unfenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    const parsed = JSON.parse(unfenced);
    if (!parsed || typeof parsed !== 'object') return null;
    return correctSeoTypos(JSON.stringify(parsed, null, 2)).slice(0, 10000);
  } catch {
    return null;
  }
}

function normalizeRobotsIndex(rawValue) {
  return rawValue === 'noindex' ? 'noindex' : 'index';
}

function correctSeoTypos(value) {
  return String(value || '')
    .replace(/info\s*@\s*millennium[\s-]*trading\s*\.\s*co(?:m)?\b/gi, 'info@millennium-trading.com')
    .replace(/\bMillenium\b/gi, 'Millennium')
    .replace(/\bHeildelberg\b/gi, 'Heidelberg')
    .replace(/\bHeidelburg\b/gi, 'Heidelberg')
    .replace(/\bMuller\s*Martini\b/gi, 'Muller Martini')
    .replace(/\bMuller\s+Martini\b/gi, 'Muller Martini')
    .replace(/\bMillennium\s+Trading\s+supply\b/gi, 'Millennium Trading supplies')
    .replace(/\bMillennium\s+Trading\s+provide\b/gi, 'Millennium Trading provides')
    .replace(/\s+/g, ' ')
    .trim();
}

function trimAtWordBoundary(value, maxLength) {
  const text = String(value || '').trim();
  if (text.length <= maxLength) return text;
  const prefix = text.slice(0, maxLength + 1);
  const lastSpace = prefix.lastIndexOf(' ');
  const trimmed = (lastSpace > 0 ? prefix.slice(0, lastSpace) : text.slice(0, maxLength)).trim();
  return trimmed.replace(/[\s,;:–—-]+$/, '').trim();
}

function wordCount(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean).length;
}

function normalizeMetaTitle(rawTitle, focusKeyword) {
  const brandSuffix = ' | Millennium Trading';
  const keyword = correctSeoTypos(focusKeyword);
  const supplied = correctSeoTypos(rawTitle).trim();
  let base = supplied.replace(/\s*\|\s*Millennium\s+Trading\s*$/i, '').trim();
  if (!base || base.toLowerCase() === keyword.toLowerCase()) base = `${keyword || 'Used Printing Equipment'} for Sale`;
  const maxBaseLength = 60 - brandSuffix.length;
  base = trimAtWordBoundary(base, maxBaseLength);
  const descriptors = [' Used Printing Equipment', ' for Sale and Export'];
  for (const descriptor of descriptors) {
    if (base.length + brandSuffix.length >= 50) break;
    base = trimAtWordBoundary(`${base}${descriptor}`, maxBaseLength);
  }
  const title = `${base}${brandSuffix}`;
  return title.length >= 50 && title.length <= 60 && title.toLowerCase() !== keyword.toLowerCase() ? title : null;
}

function normalizeMetaDescription(rawDescription) {
  const cleaned = correctSeoTypos(rawDescription);
  if (
    cleaned.length >= 145 &&
    cleaned.length <= 158 &&
    /[.!?]$/.test(cleaned) &&
    /info@millennium-trading\.com/i.test(cleaned)
  ) {
    return cleaned;
  }
  const description = cleaned
    .replace(/\s*(?:(?:please\s+)?(?:email|contact)\s+(?:us\s+(?:at\s+)?|millennium\s+trading\s+(?:at|by\s+email(?:\s+at)?)\s+)?)?info@millennium-trading\.com\b.*$/i, '')
    .replace(/[\s.!?]+$/, '')
    .trim();
  if (description.length < 40) return null;
  const ctas = [
    'Email info@millennium-trading.com or request a quote.',
    'Email info@millennium-trading.com for details or a quote.',
    'Contact Millennium Trading at info@millennium-trading.com for a quote.',
    'Email info@millennium-trading.com for machine availability and a quote.',
    'Contact Millennium Trading at info@millennium-trading.com for specs, availability, or a quote.',
    'Email Millennium Trading at info@millennium-trading.com for machine availability, details, or a quote.',
  ];
  for (const cta of ctas) {
    const minPrefixLength = 145 - cta.length - 2;
    const maxPrefixLength = 158 - cta.length - 2;
    if (description.length < minPrefixLength) continue;
    const prefix = trimAtWordBoundary(description, maxPrefixLength).replace(/[\s.!?,;:–—-]+$/, '').trim();
    if (prefix.length < minPrefixLength) continue;
    const result = `${prefix}. ${cta}`;
    if (result.length >= 145 && result.length <= 158) return result;
  }
  return null;
}

function normalizeEquipmentDescription(rawDescription) {
  let text = correctSeoTypos(rawDescription).replace(/\s+/g, ' ').trim();
  let words = text.split(/\s+/).filter(Boolean);
  if (words.length < 15) return null;
  if (words.length < 45) {
    const addendum = /info@millennium-trading\.com/i.test(text)
      ? 'Share your production requirements with our team to receive machine availability, technical details, and export shipping options.'
      : 'Contact Millennium Trading at info@millennium-trading.com to ask about equipment availability, shipping options, and a quote.';
    text = `${text.replace(/[\s.!?]+$/, '')}. ${addendum}`;
    words = text.split(/\s+/).filter(Boolean);
  }
  let normalized = text;
  if (words.length > 80) {
    const capped = words.slice(0, 80);
    let sentenceEnd = -1;
    for (let index = 79; index >= 44; index -= 1) {
      if (/[.!?]$/.test(capped[index])) {
        sentenceEnd = index;
        break;
      }
    }
    const selected = sentenceEnd !== -1 ? capped.slice(0, sentenceEnd + 1) : capped;
    normalized = selected.join(' ').replace(/[\s,;:–—-]+$/, '').trim();
    if (!/[.!?]$/.test(normalized)) normalized = `${normalized}.`;
  }
  return wordCount(normalized) >= 45 && wordCount(normalized) <= 80 ? normalized : null;
}

function normalizeSeoDraft(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const requiredFields = ['title', 'metaDescription', 'description'];
  if (requiredFields.some((field) => typeof value[field] !== 'string' || !value[field].trim())) return null;
  const canonical = normalizeCanonicalUrl(value.canonicalUrl);
  const schema = normalizeSchemaMarkup(value.schemaMarkup);
  const focusKeyword = typeof value.focusKeyword === 'string' ? correctSeoTypos(value.focusKeyword).slice(0, 120) : '';
  const title = normalizeMetaTitle(value.title, focusKeyword);
  const metaDescription = normalizeMetaDescription(value.metaDescription);
  const description = normalizeEquipmentDescription(value.description);
  if (!title || title.length < 50 || title.length > 60) return null;
  if (!metaDescription || metaDescription.length < 145 || metaDescription.length > 158) return null;
  if (!description || wordCount(description) < 45 || wordCount(description) > 80) return null;
  if (focusKeyword && title.toLowerCase() === focusKeyword.toLowerCase()) return null;
  return {
    title,
    metaDescription,
    description,
    imageAlt: typeof value.imageAlt === 'string' ? correctSeoTypos(value.imageAlt).slice(0, 250) : '',
    focusKeyword,
    canonicalUrl: canonical === null ? '' : canonical,
    robotsIndex: normalizeRobotsIndex(value.robotsIndex),
    schemaMarkup: schema === null ? '' : schema,
  };
}

function extractTextBlocks(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.flatMap((part) => {
    if (typeof part === 'string') return [part];
    if (!part || typeof part !== 'object' || part.type === 'thought') return [];
    if (part.type === 'text' && typeof part.text === 'string') return [part.text];
    if (!part.type && typeof part.text === 'string') return [part.text];
    if (typeof part.output_text === 'string') return [part.output_text];
    return [];
  }).join('');
}

function parseSeoDraftJson(rawText) {
  if (typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const start = fenced.indexOf('{');
  const end = fenced.lastIndexOf('}');
  const candidates = [trimmed, fenced];
  if (start !== -1 && end > start) candidates.push(fenced.slice(start, end + 1));
  for (const candidate of candidates) {
    try {
      const normalized = normalizeSeoDraft(JSON.parse(candidate));
      if (normalized) return normalized;
    } catch {
      // Try the next candidate representation.
    }
  }
  return null;
}

function extractInteractionText(interaction) {
  // Official Interactions REST API returns `steps` with `type: 'model_output'`.
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const step = steps[index];
    if (step?.type === 'thought') continue;
    if (step?.type === 'model_output') {
      const stepText = extractTextBlocks(step.content).trim();
      if (stepText) return stepText;
    }
  }
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const outputs = Array.isArray(interaction?.outputs) ? interaction.outputs : [];
  for (let index = outputs.length - 1; index >= 0; index -= 1) {
    const output = outputs[index];
    if (output?.type === 'thought' || output?.type === 'function_call') continue;
    if (typeof output === 'string' && output.trim()) return output.trim();
    if (typeof output?.text === 'string' && output.text.trim()) return output.text.trim();
    if (typeof output?.output_text === 'string' && output.output_text.trim()) return output.output_text.trim();
    const contentText = extractTextBlocks(output?.content).trim();
    if (contentText) return contentText;
  }
  return '';
}

function buildPostSeoFacts(equipment) {
  return {
    title: equipment.title,
    slug: equipment.slug,
    defaultCanonicalUrl: `${SITE_ORIGIN}/${equipment.slug}`,
    featuredImage: equipment.featuredImage || '',
    excerpt: equipment.excerpt,
    content: String(equipment.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 9000),
    categories: (equipment.categories || []).map((category) => category.name),
    imageAlt: equipment.imageAlt,
    focusKeyword: equipment.focusKeyword,
    metaTitle: equipment.metaTitle,
    metaDescription: equipment.metaDescription,
    canonicalUrl: equipment.canonicalUrl || '',
    robotsIndex: equipment.robotsIndex || 'index',
  };
}

function normalizeChatHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((entry) => entry && (entry.role === 'user' || entry.role === 'assistant') && typeof entry.text === 'string' && entry.text.trim())
    .slice(-20)
    .map((entry) => ({
      role: entry.role,
      text: entry.text.trim().slice(0, 2000),
    }));
}

function formatChatTranscript(history) {
  return history.map((entry) => `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.text}`).join('\n');
}

async function sendGeminiFailure(response, res, fallbackMessage) {
  const error = await response.json().catch(() => ({}));
  const status = response.status === 429 ? 429 : 502;
  const providerMessage = error.error?.message;
  const retryable = [429, 500, 502, 503, 504].includes(response.status);
  const message = retryable
    ? `Gemini is temporarily busy after retrying. Please wait a moment and try again.${providerMessage ? ` Provider: ${providerMessage}` : ''}`
    : providerMessage || fallbackMessage;
  return res.status(status).json({ error: message, retryable });
}

async function fetchGeminiWithRetry(url, options) {
  const retryDelays = [500, 1500];
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    const response = await fetch(url, options);
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === retryDelays.length) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
  }
  throw new Error('Gemini request retry loop ended unexpectedly.');
}

router.get('/seo/needs-review', auth, async (req, res) => {
  try {
    const equipments = await Equipment.find({ $or: [{ metaTitle: '' }, { metaDescription: '' }, { imageAlt: '' }] })
      .select('title slug excerpt imageAlt metaTitle metaDescription status')
      .sort({ updatedAt: -1 }).limit(100).lean();
    res.json(equipments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch equipments needing SEO.' });
  }
});

router.post('/:id/seo/generate', auth, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI SEO is not configured. Add GEMINI_API_KEY on the backend.' });
  try {
    const equipment = await Equipment.findById(req.params.id).populate('categories', 'name');
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    const facts = buildPostSeoFacts(equipment);
    const chatHistory = normalizeChatHistory(req.body?.chatHistory);
    const conversationSection = chatHistory.length
      ? `\n\nAdditional context and instructions from conversation with the admin (use these preferences and facts faithfully without inventing anything else):\n${formatChatTranscript(chatHistory)}`
      : '';
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model,
        input: `You are the SEO copywriter for millennium-trading.com. Return only the requested JSON object. Use only verified brand context, listing facts, or details explicitly provided by the admin; never invent year, specs, condition, location, price, guarantees, or availability. Correct source-data typos before writing. Exact spelling is mandatory: Millennium Trading (never Millenium), Heidelberg (never Heildelberg/Heidelburg), Roland, Muller Martini, Komori, and KBA. Correct the contact email to info@millennium-trading.com (never .co). Use grammatical English, including "Millennium Trading supplies" and "Millennium Trading provides".\n\nSEO requirements:\n- focusKeyword: concise primary search phrase; do not use the exact keyword alone as the metaTitle.\n- metaTitle: natural and distinct from focusKeyword, 50-60 characters; append " | Millennium Trading" or relevant verified value/brand context.\n- metaDescription: 145-158 characters, one complete sentence followed by the complete CTA "Email info@millennium-trading.com or request a quote." Do not cut off words or the email.\n- description/excerpt: rewrite the source naturally (do not copy the old excerpt verbatim), English, 45-80 words; make it crisp and scannable, include machine/parts brand and only available key specs, then a clean inquiry CTA using the corrected email.\n- imageAlt: concise and factual, with corrected spelling.\n- canonicalUrl: use defaultCanonicalUrl unless the admin requested another valid URL.\n- robotsIndex: "index" or "noindex"; default "index" unless the admin requests "noindex".\n- schemaMarkup: JSON string containing valid schema.org Product JSON-LD with only verified fields; omit offers/price unless explicitly supplied.\nBrand Context: ${JSON.stringify(BRAND_PRESET_CONTEXT)}\nListing Facts: ${JSON.stringify(facts)}${conversationSection}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              focusKeyword: { type: 'string' },
              title: { type: 'string' },
              metaDescription: { type: 'string' },
              description: { type: 'string' },
              imageAlt: { type: 'string' },
              canonicalUrl: { type: 'string' },
              robotsIndex: { type: 'string', enum: ['index', 'noindex'] },
              schemaMarkup: { type: 'string' },
            },
            required: ['focusKeyword', 'title', 'metaDescription', 'description', 'imageAlt', 'canonicalUrl', 'robotsIndex', 'schemaMarkup'],
          },
        },
        store: false,
        generation_config: { temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      return sendGeminiFailure(response, res, 'Gemini could not generate an SEO draft.');
    }
    const result = await response.json();
    if (['failed', 'cancelled', 'incomplete'].includes(result?.status)) {
      const detail = result.error?.message || `status: ${result.status}`;
      return res.status(502).json({ error: `Gemini did not complete the SEO draft (${detail}). Please try again.` });
    }
    const text = extractInteractionText(result);
    const draft = parseSeoDraftJson(text);
    if (!draft) {
      console.error('Invalid Gemini SEO draft response shape:', {
        status: result?.status,
        keys: result && typeof result === 'object' ? Object.keys(result) : [],
        stepTypes: Array.isArray(result?.steps) ? result.steps.map((step) => step?.type) : undefined,
        outputTypes: Array.isArray(result?.outputs) ? result.outputs.map((output) => output?.type) : undefined,
        textLength: text.length,
      });
      return res.status(502).json({ error: 'AI returned an invalid SEO draft. Please try again.' });
    }
    res.json(draft);
  } catch (error) {
    res.status(500).json({ error: 'Could not generate an SEO draft. Please try again.' });
  }
});

router.post('/:id/seo/chat', auth, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI SEO is not configured. Add GEMINI_API_KEY on the backend.' });
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
  if (!message) return res.status(400).json({ error: 'Please enter a message for the AI.' });
  try {
    const equipment = await Equipment.findById(req.params.id).populate('categories', 'name');
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    const facts = buildPostSeoFacts(equipment);
    const history = normalizeChatHistory(req.body?.history);
    const transcript = formatChatTranscript([...history, { role: 'user', text: message }]);
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model,
        input: `You are a helpful SEO assistant for Millennium Trading, a used printing equipment exporter. The admin is discussing the listing below and may share extra verified facts, target keywords, tone, audience, or instructions to use when generating the SEO draft. Reply concisely and practically (in the same language the admin writes in if they write Bangla or English). Never invent specs, year, condition, location, or prices. When appropriate, summarize what context you will apply and let them know they can click "Generate draft" when ready.\n\nBrand Context: ${JSON.stringify(BRAND_PRESET_CONTEXT)}\nListing facts: ${JSON.stringify(facts)}\n\nConversation:\n${transcript}\nAssistant:`,
        store: false,
        generation_config: { temperature: 0.3 },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      return sendGeminiFailure(response, res, 'Gemini could not reply right now.');
    }
    const result = await response.json();
    if (['failed', 'cancelled', 'incomplete'].includes(result?.status)) {
      const detail = result.error?.message || `status: ${result.status}`;
      return res.status(502).json({ error: `Gemini did not finish replying (${detail}). Please try again.` });
    }
    const reply = extractInteractionText(result);
    if (!reply) return res.status(502).json({ error: 'AI returned an empty reply. Please try again.' });
    res.json({ reply });
  } catch (error) {
    res.status(500).json({ error: 'Could not reach the AI chat right now. Please try again.' });
  }
});

router.put('/:id/seo/approve', auth, async (req, res) => {
  const canonicalUrl = normalizeCanonicalUrl(req.body?.canonicalUrl);
  if (canonicalUrl === null) {
    return res.status(400).json({ error: 'Canonical URL must be empty, a relative path starting with /, or a valid http(s) URL.' });
  }
  const schemaMarkup = normalizeSchemaMarkup(req.body?.schemaMarkup);
  if (schemaMarkup === null) {
    return res.status(400).json({ error: 'Schema (structured data) must be valid JSON.' });
  }
  const draft = normalizeSeoDraft(req.body);
  if (!draft || !draft.title || !draft.metaDescription || !draft.description) {
    return res.status(400).json({ error: 'A complete SEO draft is required. Titles must be 50-60 characters, meta descriptions 145-158 characters, and descriptions 45-80 words.' });
  }
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    equipment.focusKeyword = draft.focusKeyword;
    equipment.metaTitle = draft.title;
    equipment.metaDescription = draft.metaDescription;
    equipment.excerpt = draft.description;
    equipment.canonicalUrl = canonicalUrl;
    equipment.robotsIndex = draft.robotsIndex;
    equipment.schemaMarkup = schemaMarkup;
    if (draft.imageAlt) equipment.imageAlt = draft.imageAlt;
    const seoResult = analyzeSEO({ title: equipment.title, content: equipment.content, focusKeyword: equipment.focusKeyword, metaTitle: equipment.metaTitle, metaDescription: equipment.metaDescription, featuredImage: equipment.featuredImage, imageAlt: equipment.imageAlt });
    equipment.seoScore = seoResult.seoScore;
    equipment.seoSuggestions = seoResult.seoSuggestions;
    await equipment.save();
    res.json({
      saved: true,
      equipment: {
        _id: equipment._id,
        title: equipment.title,
        focusKeyword: equipment.focusKeyword,
        metaTitle: equipment.metaTitle,
        metaDescription: equipment.metaDescription,
        excerpt: equipment.excerpt,
        imageAlt: equipment.imageAlt,
        canonicalUrl: equipment.canonicalUrl,
        robotsIndex: equipment.robotsIndex,
        schemaMarkup: equipment.schemaMarkup,
        seoScore: equipment.seoScore,
        seoSuggestions: equipment.seoSuggestions,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save the approved SEO draft.' });
  }
});

router.post('/upload', auth, upload.single('featuredImage'), processImage, (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please choose an image.' });
  res.status(201).json({ url: req.file.path, filename: req.file.filename });
});

router.get('/equipment-options', auth, async (req, res) => {
  try {
    const equipments = await Equipment.find({ _id: { $ne: req.query.exclude } })
      .select('title slug featuredImage imageAlt status')
      .sort({ title: 1 });
    res.json(equipments);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch equipment options.' });
  }
});

router.post('/gallery-upload', auth, upload.array('galleryImages', 30), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'Please choose one or more images.' });
  try {
    const sharp = require('sharp');
    const path = require('path');
    const uploadDir = path.join(__dirname, '../uploads');
    const urls = await Promise.all(req.files.map(async (file) => {
      const filename = `img-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      await sharp(file.buffer).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(uploadDir, filename));
      return `/uploads/${filename}`;
    }));
    res.status(201).json({ urls });
  } catch (err) {
    console.error('Gallery image processing error:', err);
    res.status(500).json({ error: 'Failed to process gallery images.' });
  }
});

async function generateUniqueSlug(title, excludeId = null) {
  let baseSlug = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!baseSlug) baseSlug = 'equipment';
  let slug = baseSlug;
  let counter = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await Equipment.findOne(query);
    if (!existing) break;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  return slug;
}

// 1. Get All Equipments (Admin view)
router.get('/', auth, async (req, res) => {
  try {
    const { search, category, status, sort: sortField, direction } = req.query;
    const query = {};
    if (search) query.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (category) query.categories = category;
    if (status) query.status = status;

    const sort = sortField === 'name'
      ? { title: direction === 'asc' ? 1 : -1 }
      : { createdAt: direction === 'asc' ? 1 : -1 };
    const equipments = await Equipment.find(query)
      .select('title slug excerpt featuredImage imageAlt categories status publishedAt createdAt views averageTimeSpentSeconds focusKeyword metaTitle metaDescription canonicalUrl robotsIndex schemaMarkup seoScore seoSuggestions')
      .populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } })
      .sort(sort)
      .lean();
    res.json(equipments);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch equipments.' });
  }
});

// 2. Get Single Equipment by ID (Admin view)
router.get('/:id', auth, async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedEquipments', 'title slug featuredImage imageAlt');
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    res.json(equipment);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch equipment.' });
  }
});

router.get('/:id/preview', auth, async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id).populate({ path: 'categories', select: 'name slug parent' }).lean();
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    res.set('Cache-Control', 'private, no-store');
    res.json(equipment);
  } catch (error) {
    res.status(400).json({ error: 'Could not load this equipment preview.' });
  }
});

// 3. Create Equipment
router.post('/', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, slug: requestedSlug, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription, gallery, youtubeUrl, relatedEquipments } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });

    const slug = requestedSlug ? await generateUniqueSlug(requestedSlug) : await generateUniqueSlug(title);
    const featuredImageUrl = req.file ? req.file.path : (req.body.featuredImage || '');
    let parsedCategories = [];
    if (categories) {
      try { parsedCategories = typeof categories === 'string' ? JSON.parse(categories) : categories; }
      catch (e) { parsedCategories = Array.isArray(categories) ? categories : [categories]; }
    }

    const excerptValue = excerpt || content.replace(/<[^>]*>/g, '').substring(0, 150) + '...';
    const seoFields = generateSEOFields({ title, content, excerpt: excerptValue, focusKeyword, metaTitle, metaDescription });
    const seoResult = analyzeSEO({ title, content, ...seoFields, featuredImage: featuredImageUrl, imageAlt });

    const newPost = await Equipment.create({
      title, slug, content,
      excerpt: excerptValue,
      featuredImage: featuredImageUrl,
      imageAlt: imageAlt || '',
      gallery: Array.isArray(gallery) ? gallery : [],
      youtubeUrl: youtubeUrl || '',
      relatedEquipments: Array.isArray(relatedEquipments) ? relatedEquipments.slice(0, 4) : [],
      categories: parsedCategories,
      status: status || 'Draft',
      ...seoFields,
      seoScore: seoResult.seoScore,
      seoSuggestions: seoResult.seoSuggestions,
      publishedAt: status === 'Published' ? new Date() : null
    });

    const populated = await Equipment.findById(newPost._id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedEquipments', 'title slug featuredImage imageAlt');
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create equipment error:', err);
    res.status(500).json({ error: 'Failed to create equipment.' });
  }
});

// 4. Update Equipment
router.put('/:id', auth, upload.single('featuredImage'), processImage, async (req, res) => {
  try {
    const { title, content, excerpt, imageAlt, categories, status, focusKeyword, metaTitle, metaDescription, gallery, youtubeUrl, relatedEquipments } = req.body;
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });

    const titleChanged = Boolean(title && title !== equipment.title);
    if (titleChanged) equipment.title = title;
    if (req.body.slug && req.body.slug !== equipment.slug) equipment.slug = await generateUniqueSlug(req.body.slug, equipment._id);
    else if (titleChanged) equipment.slug = await generateUniqueSlug(title, equipment._id);
    if (content !== undefined) equipment.content = content;
    if (excerpt !== undefined) equipment.excerpt = excerpt;
    if (imageAlt !== undefined) equipment.imageAlt = imageAlt;
    if (gallery !== undefined) equipment.gallery = Array.isArray(gallery) ? gallery : [];
    if (youtubeUrl !== undefined) equipment.youtubeUrl = youtubeUrl;
    if (relatedEquipments !== undefined) equipment.relatedEquipments = Array.isArray(relatedEquipments) ? relatedEquipments.slice(0, 4) : [];
    if (req.file) equipment.featuredImage = req.file.path;
    else if (typeof req.body.featuredImage === 'string') equipment.featuredImage = req.body.featuredImage.trim();

    if (categories !== undefined) {
      try { equipment.categories = typeof categories === 'string' ? JSON.parse(categories) : categories; }
      catch (e) { equipment.categories = Array.isArray(categories) ? categories : [categories]; }
    }

    if (status && status !== equipment.status) {
      equipment.status = status;
      if (status === 'Published' && !equipment.publishedAt) equipment.publishedAt = new Date();
    }

    const seoFields = generateSEOFields({
      title: equipment.title,
      content: equipment.content,
      excerpt: equipment.excerpt,
      focusKeyword: focusKeyword !== undefined ? focusKeyword : equipment.focusKeyword,
      metaTitle: metaTitle !== undefined ? metaTitle : equipment.metaTitle,
      metaDescription: metaDescription !== undefined ? metaDescription : equipment.metaDescription
    });
    equipment.focusKeyword = seoFields.focusKeyword;
    equipment.metaTitle = seoFields.metaTitle;
    equipment.metaDescription = seoFields.metaDescription;

    const seoResult = analyzeSEO({
      title: equipment.title, content: equipment.content, ...seoFields,
      featuredImage: equipment.featuredImage, imageAlt: equipment.imageAlt
    });
    equipment.seoScore = seoResult.seoScore;
    equipment.seoSuggestions = seoResult.seoSuggestions;

    await equipment.save();
    const updated = await Equipment.findById(equipment._id).populate({ path: 'categories', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } }).populate('relatedEquipments', 'title slug featuredImage imageAlt');
    res.json(updated);
  } catch (err) {
    console.error('Update equipment error:', err);
    res.status(500).json({ error: 'Failed to update equipment.' });
  }
});

// 5. Delete Equipment
router.delete('/:id', auth, async (req, res) => {
  try {
    const equipment = await Equipment.findByIdAndDelete(req.params.id);
    if (!equipment) return res.status(404).json({ error: 'Equipment not found.' });
    res.json({ message: 'Equipment deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete equipment.' });
  }
});

module.exports = router;
module.exports.extractInteractionText = extractInteractionText;
module.exports.parseSeoDraftJson = parseSeoDraftJson;
module.exports.normalizeSeoDraft = normalizeSeoDraft;
