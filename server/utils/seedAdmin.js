// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME in server/.env
// Run once:  npm run seed:admin
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const { ROLES } = require('../constants/roles');
const { PASSWORD_REGEX, PASSWORD_MESSAGE } = require('../validators/auth.validator');

(async () => {
  try {
    validateEnv();
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    const fullName = (process.env.ADMIN_NAME || '').trim();
    if (!email || !password || !fullName) throw new Error('Set ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME in server/.env');
    if (!PASSWORD_REGEX.test(password)) throw new Error(`ADMIN_PASSWORD is weak. ${PASSWORD_MESSAGE}`);

    await connectDB();
    const exists = await User.findOne({ email });
    if (exists) throw new Error('A user with this email already exists');

    const passwordHash = await User.hashPassword(password);
    await User.create({ role: ROLES.ADMIN, email, fullName, passwordHash });
    console.log(`Admin created: ${email}`);
    console.log('Now remove ADMIN_PASSWORD from server/.env.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
