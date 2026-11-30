const mongoose = require('mongoose');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const email = process.env.INITIAL_ADMIN_EMAIL || 'admin@millennium.com';
  const existing = await Admin.findOne({ email });
  if (existing) throw new Error('Admin account already exists; refusing to overwrite it.');

  const temporaryPassword = `Mt-${crypto.randomBytes(18).toString('base64url')}!`;
  const password = await bcrypt.hash(temporaryPassword, 12);
  const admin = await Admin.create({ email, password, role: 'super_admin' });
  process.stdout.write(`${JSON.stringify({ email: admin.email, role: admin.role, temporaryPassword })}\n`);
}

main()
  .catch((error) => {
    console.error(`Initial admin setup failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());