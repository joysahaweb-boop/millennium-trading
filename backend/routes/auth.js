const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');

const router = express.Router();

// Admin Login
router.post('/login', async (req, res) => {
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

    const token = jwt.sign(
      { id: admin._id, email: admin.email },
      process.env.JWT_SECRET || 'millennium_super_secret_jwt_key_998877!',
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

// Assign New Admin
router.post('/users', auth, async (req, res) => {
  try {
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
      password: hashedPassword
    });

    res.status(201).json({
      message: 'Admin created successfully',
      admin: { id: newAdmin._id, email: newAdmin.email, createdAt: newAdmin.createdAt }
    });
  } catch (err) {
    console.error('Create admin error:', err);
    res.status(500).json({ error: 'Failed to create admin.' });
  }
});

// Remove Admin
router.delete('/users/:id', auth, async (req, res) => {
  try {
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
