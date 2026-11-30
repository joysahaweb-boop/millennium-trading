const express = require('express');
const nodemailer = require('nodemailer');
const auth = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const ContactInquiry = require('../models/ContactInquiry');
const SiteSettings = require('../models/SiteSettings');
const { decryptSecret } = require('../utils/secretEncryption');

const router = express.Router();

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many form submissions. Please try again later.' },
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sendNotification(inquiry) {
  const settings = await SiteSettings.findOne({ key: 'global' }).select('+smtpPasswordEncrypted');
  if (!settings?.smtpHost || !settings?.smtpUsername || !settings?.smtpPasswordEncrypted) {
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpEncryption === 'ssl',
    requireTLS: settings.smtpEncryption === 'tls',
    auth: { user: settings.smtpUsername, pass: decryptSecret(settings.smtpPasswordEncrypted) },
  });
  const label = inquiry.formType === 'sell' ? 'Sell Form' : 'Contact Form';
  await transporter.sendMail({
    from: { address: settings.smtpFromEmail || settings.smtpUsername, name: settings.smtpFromName || 'Millennium Trading' },
    to: settings.smtpRecipientEmail || 'info@millennium-trading.com',
    replyTo: inquiry.email,
    subject: `New ${label} submission — ${inquiry.name}`,
    text: [
      `New ${label} submission`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      `Phone: ${inquiry.phone || '-'}`,
      inquiry.company ? `Company: ${inquiry.company}` : '',
      inquiry.country ? `Country: ${inquiry.country}` : '',
      inquiry.equipment ? `Equipment: ${inquiry.equipment}` : '',
      '',
      inquiry.message || '',
    ].filter((line) => line !== undefined).join('\n'),
  });
  return true;
}

function validate(body, formType = 'contact') {
  const name = String(body.name || '').trim().slice(0, 200);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
  const phone = String(body.phone || '').trim().slice(0, 60);
  const company = String(body.company || '').trim().slice(0, 200);
  const country = String(body.country || '').trim().slice(0, 100);
  const equipment = String(body.equipment || '').trim().slice(0, 300);
  const message = String(body.message || '').trim().slice(0, 5000);
  const errors = [];
  if (!name) {
    errors.push('name');
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.push('email');
  }
  if (!message) {
    errors.push('message');
  }
  return { values: { formType, name, email, phone, company, country, equipment, message }, errors };
}

async function handleInquiry(req, res, formType) {
  try {
    const { values, errors } = validate(req.body, formType);
    if (errors.length) {
      return res.status(400).json({ error: 'Please complete all required fields.', fields: errors });
    }
    const inquiry = await ContactInquiry.create(values);
    let emailed = false;
    try {
      emailed = await sendNotification(inquiry);
    } catch (mailError) {
      console.error('Contact email notification failed:', mailError.message);
    }
    res.status(201).json({ message: 'Thank you — your submission has been received.', emailed });
  } catch (error) {
    console.error('Create inquiry error:', error);
    res.status(500).json({ error: 'Could not send your message. Please try again.' });
  }
}

router.post('/', submissionLimiter, (req, res) => handleInquiry(req, res, 'contact'));
router.post('/sell', submissionLimiter, (req, res) => handleInquiry(req, res, 'sell'));

router.get('/', auth, async (req, res) => {
  try {
    const filter = {};
    if (req.query.type === 'sell' || req.query.type === 'contact') {
      filter.formType = req.query.type;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }
    const inquiries = await ContactInquiry.find(filter).sort({ createdAt: -1 }).limit(500);
    res.json(inquiries);
  } catch (error) {
    console.error('List inquiries error:', error);
    res.status(500).json({ error: 'Could not load form submissions.' });
  }
});

router.patch('/:id', auth, async (req, res) => {
  try {
    const status = String(req.body.status || '');
    if (!['New', 'Read', 'Closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const inquiry = await ContactInquiry.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true });
    if (!inquiry) return res.status(404).json({ error: 'Submission not found.' });
    res.json(inquiry);
  } catch (error) {
    res.status(500).json({ error: 'Could not update the submission.' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const inquiry = await ContactInquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Submission not found.' });
    res.json({ message: 'Submission deleted.' });
  } catch (error) {
    res.status(500).json({ error: 'Could not delete the submission.' });
  }
});

module.exports = router;