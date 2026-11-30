const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const SiteSettings = require('../models/SiteSettings');
const { decryptSecret } = require('../utils/secretEncryption');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 login attempts per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' }
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many password reset requests. Please try again later.' }
});

async function sendPasswordResetEmail(admin, token) {
  const settings = await SiteSettings.findOne({ key: 'global' }).select('+smtpPasswordEncrypted').lean();
  if (!settings?.smtpHost || !settings?.smtpUsername || !settings?.smtpPasswordEncrypted) {
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpEncryption === 'ssl',
    requireTLS: settings.smtpEncryption === 'tls',
    auth: { user: settings.smtpUsername, pass: decryptSecret(settings.smtpPasswordEncrypted) }
  });
  const frontendUrl = String(process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');
  const resetUrl = `${frontendUrl}/admin-millennium-trading/login?resetToken=${encodeURIComponent(token)}`;
  await transporter.sendMail({
    from: { address: settings.smtpFromEmail || settings.smtpUsername, name: settings.smtpFromName || 'Millennium Trading' },
    to: admin.email,
    subject: 'Reset your Millennium Trading admin password',
    text: `A password reset was requested for your admin account. Use this one-time link within 30 minutes:\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`
  });
  return true;
}

// Admin Login
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password.' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Server configuration error: JWT_SECRET is not set.' });
    }
    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      admin: { id: admin._id, email: admin.email }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

router.post('/forgot-password', passwordResetLimiter, async (req, res) => {
  const genericResponse = { message: 'If an account exists for that email, password reset instructions will be sent.' };
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    const admin = await Admin.findOne({ email });
    if (!admin) return res.json(genericResponse);

    const token = crypto.randomBytes(32).toString('hex');
    admin.passwordResetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    admin.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await admin.save();
    const sent = await sendPasswordResetEmail(admin, token);
    if (!sent) {
      admin.passwordResetTokenHash = undefined;
      admin.passwordResetExpiresAt = undefined;
      await admin.save();
      return res.status(503).json({ error: 'Password reset email is unavailable. Configure SMTP in the admin system or contact the site owner.' });
    }
    return res.json(genericResponse);
  } catch (error) {
    console.error('Password reset request failed:', error.message);
    return res.status(503).json({ error: 'Could not send reset email. Please try again later or contact the site owner.' });
  }
});

router.post('/reset-password', passwordResetLimiter, async (req, res) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (!token || password.length < 12) {
      return res.status(400).json({ error: 'A valid reset link and a password of at least 12 characters are required.' });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const admin = await Admin.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() }
    }).select('+passwordResetTokenHash +passwordResetExpiresAt');
    if (!admin) return res.status(400).json({ error: 'This password reset link is invalid or expired. Request a new one.' });

    admin.password = await bcrypt.hash(password, 10);
    admin.passwordResetTokenHash = undefined;
    admin.passwordResetExpiresAt = undefined;
    await admin.save();
    return res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (error) {
    console.error('Password reset failed:', error.message);
    return res.status(500).json({ error: 'Could not reset password. Please try again.' });
  }
});

// Get Current Logged-in Admin Info
router.get('/me', auth, async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select('-password');
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found.' });
    }
    res.json(admin);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// List All Admins
router.get('/users', auth, async (req, res) => {
  try {
    const admins = await Admin.find().select('-password').sort({ createdAt: -1 });
    res.json(admins);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admins.' });
  }
});

// Assign New Admin (super_admin only)
router.post('/users', auth, async (req, res) => {
  try {
    if (req.admin.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only a super admin can create new admin accounts.' });
    }
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ error: 'An admin with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = await Admin.create({
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'admin'
    });

    res.status(201).json({
      message: 'Admin created successfully',
      admin: { id: newAdmin._id, email: newAdmin.email, role: newAdmin.role, createdAt: newAdmin.createdAt }
    });
  } catch (err) {
    console.error('Create admin error:', err);
    res.status(500).json({ error: 'Failed to create admin.' });
  }
});

// Remove Admin (super_admin only)
router.delete('/users/:id', auth, async (req, res) => {
  try {
    if (req.admin.role !== 'super_admin') {
      return res.status(403).json({ error: 'Only a super admin can remove admin accounts.' });
    }
    const adminIdToRemove = req.params.id;

    // Prevent deleting self
    if (adminIdToRemove === req.admin.id) {
      return res.status(400).json({ error: 'You cannot delete your own currently logged-in account.' });
    }

    // Prevent deleting last remaining admin
    const totalAdmins = await Admin.countDocuments();
    if (totalAdmins <= 1) {
      return res.status(400).json({ error: 'Cannot delete the last remaining admin account.' });
    }

    const deleted = await Admin.findByIdAndDelete(adminIdToRemove);
    if (!deleted) {
      return res.status(404).json({ error: 'Admin not found.' });
    }

    res.json({ message: 'Admin removed successfully.' });
  } catch (err) {
    console.error('Delete admin error:', err);
    res.status(500).json({ error: 'Failed to remove admin.' });
  }
});

module.exports = router;
