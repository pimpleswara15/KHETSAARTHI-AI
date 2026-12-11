import bcrypt from 'bcryptjs';
import { loadEnvironment } from '../config/loadEnv.js';
import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import Crop from '../models/Crop.js';
import Verification from '../models/Verification.js';
import mongoose from 'mongoose';

loadEnvironment();

async function seedDevelopmentDemoData() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run demo seeder in production mode.');
    process.exit(1);
  }

  await connectDatabase();

  const demoPassword = process.env.DEMO_SEED_PASSWORD || 'DemoPass123';
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  // 1. Fictional Demo Farmer
  let farmer = await User.findOne({ email: 'ramesh.demo@khetsaarthi.test' });
  if (!farmer) {
    farmer = await User.create({
      name: 'Ramesh Deshmukh (Demo)',
      email: 'ramesh.demo@khetsaarthi.test',
      mobile: '9823041290',
      passwordHash,
      role: 'farmer',
      preferredLanguage: 'en',
    });

    await FarmerProfile.create({
      userId: farmer._id,
      farmLocation: 'Nashik, Maharashtra',
      farmName: 'Sahyadri Demo Plot',
      farmSize: 6.5,
      verificationStatus: 'Pending',
    });

    await Verification.create({
      farmerId: farmer._id,
      verificationStatus: 'Pending',
      documentType: 'Demo Optional Farm Record (Fictional)',
      submittedAt: new Date(),
    });

    const sampleCrops = await Crop.insertMany([
      {
        farmerId: farmer._id,
        cropName: 'Tomato',
        category: 'Vegetables',
        harvestDate: new Date('2026-12-06'),
        harvestedQuantity: 1400,
        committedQuantity: 350,
        availableQuantity: 1050,
        unit: 'kg',
        expectedSellingPrice: 24,
        availabilityStatus: 'Surplus Risk',
        description: 'Fictional Phase 2 demo harvest lot',
      },
      {
        farmerId: farmer._id,
        cropName: 'Onion',
        category: 'Vegetables',
        harvestDate: new Date('2026-11-28'),
        harvestedQuantity: 2200,
        committedQuantity: 800,
        availableQuantity: 1400,
        unit: 'kg',
        expectedSellingPrice: 30,
        availabilityStatus: 'Available',
        description: 'Fictional Phase 2 demo cured onion lot',
      },
    ]);

    await FarmerProfile.findOneAndUpdate(
      { userId: farmer._id },
      { crops: sampleCrops.map((c) => c._id) }
    );
  }

  // 2. Fictional Demo Buyer
  let buyer = await User.findOne({ email: 'annapurna.demo@khetsaarthi.test' });
  if (!buyer) {
    buyer = await User.create({
      name: 'Suresh Kulkarni (Demo)',
      email: 'annapurna.demo@khetsaarthi.test',
      mobile: '9765088210',
      passwordHash,
      role: 'buyer',
      preferredLanguage: 'en',
    });

    await BuyerProfile.create({
      userId: buyer._id,
      businessName: 'Annapurna Fresh Mart (Demo)',
      businessType: 'Grocery Shop',
      businessLocation: 'Pune, Maharashtra',
      interestedCrops: ['Tomato', 'Onion', 'Spinach'],
      requiredQuantity: 850,
    });
  }

  // 3. Fictional Demo Admin (for admin verification testing only; never public registerable)
  let admin = await User.findOne({ email: 'admin.demo@khetsaarthi.test' });
  if (!admin) {
    admin = await User.create({
      name: 'Platform Reviewer (Demo)',
      email: 'admin.demo@khetsaarthi.test',
      mobile: '9000011111',
      passwordHash,
      role: 'admin',
      preferredLanguage: 'en',
    });
  }

  console.log('[Seed] Fictional Phase 2 demo accounts & crops verified/seeded.');
  await mongoose.disconnect();
}

seedDevelopmentDemoData().catch((err) => {
  console.error('[Seed Error]', err.message);
  process.exit(1);
});

