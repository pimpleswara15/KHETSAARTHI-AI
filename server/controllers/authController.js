import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import Verification from '../models/Verification.js';

function signJwt(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('JWT_SECRET is not configured on the server.');
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign({ id: user._id.toString(), role: user.role }, secret, {
    expiresIn: '7d',
  });
}

async function fetchRoleProfile(user) {
  if (user.role === 'farmer') {
    return FarmerProfile.findOne({ userId: user._id });
  }
  if (user.role === 'buyer') {
    return BuyerProfile.findOne({ userId: user._id });
  }
  return null;
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      mobile,
      password,
      confirmPassword,
      role,
      preferredLanguage = 'en',
      // Farmer fields
      farmLocation,
      farmName,
      farmSize,
      // Buyer fields
      businessName,
      businessType,
      businessLocation,
      interestedCrops,
      requiredQuantity,
    } = req.body;

    if (!name || !email || !mobile || !password || !confirmPassword || !role) {
      return res.status(400).json({
        success: false,
        message: 'All required registration fields must be provided.',
      });
    }

    if (role === 'admin' || !['farmer', 'buyer'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Public registration is allowed only for farmer or buyer roles.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and confirm password do not match.',
      });
    }

    const cleanMobile = String(mobile).replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number must be a valid 10-digit number.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    if (role === 'farmer' && !farmLocation?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Farm location is required for farmer registration.',
      });
    }

    if (role === 'buyer') {
      if (!businessName?.trim() || !businessLocation?.trim() || !businessType) {
        return res.status(400).json({
          success: false,
          message: 'Business name, business type, and business location are required for buyers.',
        });
      }
      if (!['Grocery Shop', 'Wholesale Buyer'].includes(businessType)) {
        return res.status(400).json({
          success: false,
          message: 'Buyer type must be Grocery Shop or Wholesale Buyer.',
        });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      mobile: cleanMobile,
      passwordHash,
      role,
      preferredLanguage: ['en', 'mr', 'hi'].includes(preferredLanguage) ? preferredLanguage : 'en',
    });

    let profile = null;
    try {
      if (role === 'farmer') {
        profile = await FarmerProfile.create({
          userId: user._id,
          farmLocation: farmLocation.trim(),
          farmName: farmName?.trim() || `${name.trim().split(' ')[0]}'s Farm`,
          farmSize: Number(farmSize) || 0,
          verificationStatus: 'Not Submitted',
        });

        await Verification.create({
          farmerId: user._id,
          verificationStatus: 'Not Submitted',
        });
      } else {
        profile = await BuyerProfile.create({
          userId: user._id,
          businessName: businessName.trim(),
          businessType,
          businessLocation: businessLocation.trim(),
          interestedCrops: Array.isArray(interestedCrops) ? interestedCrops : [],
          requiredQuantity: Number(requiredQuantity) || 0,
        });
      }
    } catch (profileErr) {
      await User.findByIdAndDelete(user._id);
      throw profileErr;
    }

    const token = signJwt(user);

    return res.status(201).json({
      success: true,
      message: `${role === 'farmer' ? 'Farmer' : 'Buyer'} registered successfully`,
      data: {
        token,
        user: user.toJSON(),
        profile,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (role && ['farmer', 'buyer', 'admin'].includes(role) && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as a ${user.role}. Please switch role to sign in.`,
      });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'This account is currently suspended.',
      });
    }

    const profile = await fetchRoleProfile(user);
    const token = signJwt(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: user.toJSON(),
        profile,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const profile = await fetchRoleProfile(req.user);
    return res.status(200).json({
      success: true,
      message: 'User profile retrieved',
      data: {
        user: req.user.toJSON(),
        profile,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const { name, mobile, preferredLanguage, farmLocation, farmName, farmSize } = req.body;
    const updates = {};

    if (name?.trim()) updates.name = name.trim();
    if (mobile) {
      const cleanMobile = String(mobile).replace(/\D/g, '');
      if (!/^\d{10}$/.test(cleanMobile)) {
        return res.status(400).json({
          success: false,
          message: 'Mobile number must be 10 digits.',
        });
      }
      updates.mobile = cleanMobile;
    }
    if (preferredLanguage && ['en', 'mr', 'hi'].includes(preferredLanguage)) {
      updates.preferredLanguage = preferredLanguage;
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    let profile = null;
    if (req.user.role === 'farmer') {
      const fpUpdates = {};
      if (farmLocation?.trim()) fpUpdates.farmLocation = farmLocation.trim();
      if (farmName?.trim()) fpUpdates.farmName = farmName.trim();
      if (farmSize !== undefined) fpUpdates.farmSize = Math.max(0, Number(farmSize) || 0);
      profile = await FarmerProfile.findOneAndUpdate(
        { userId: req.user._id },
        fpUpdates,
        { new: true, runValidators: true }
      );
    } else if (req.user.role === 'buyer') {
      profile = await BuyerProfile.findOne({ userId: req.user._id });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser.toJSON(),
        profile,
      },
    });
  } catch (err) {
    return next(err);
  }
}

