import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import connectDB, { closeDB } from '../config/db.js';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const projectRoot = path.resolve(backendRoot, '..');
dotenv.config({ path: path.join(projectRoot, '.env') });
dotenv.config({ path: path.join(backendRoot, '.env') });

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@itsaathi.in';
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@2026';
    const adminExists = await User.findByEmail(adminEmail);

    if (adminExists) {
      if (adminExists.role !== 'admin' || adminExists.isBlocked || adminExists.status !== 'Active') {
        await User.updateById(adminExists._id, {
          role: 'admin',
          isBlocked: false,
          status: 'Active',
        });
        console.log(`Admin account access restored for: ${adminEmail}`);
      }
      console.log(`Admin user already exists with email: ${adminEmail}`);
      return;
    }

    await User.create({
      name: 'IT SAATHI Admin',
      email: adminEmail,
      password: adminPassword,
      phone: process.env.ADMIN_PHONE || '8006033345',
      role: 'admin',
      forcePasswordChange: true,
    });

    console.log(`Admin user seeded successfully: ${adminEmail}`);
  } catch (error) {
    console.error(`Admin seeding failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
};

seedAdmin();
