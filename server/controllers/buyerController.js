import Crop from '../models/Crop.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';

export async function getAvailableCropOpportunities(req, res, next) {
  try {
    const crops = await Crop.find({
      availableQuantity: { $gt: 0 },
      availabilityStatus: { $ne: 'Sold Out' },
    })
      .populate('farmerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const farmerIds = Array.from(
      new Set(crops.map((c) => c.farmerId?._id?.toString()).filter(Boolean))
    );

    const profiles = await FarmerProfile.find({ userId: { $in: farmerIds } })
      .select('userId farmName farmLocation verificationStatus')
      .lean();

    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    // Expose ONLY public produce info and optional verification status — never private documents or numbers
    const opportunities = crops.map((c) => {
      const fp = c.farmerId ? profileMap.get(c.farmerId._id.toString()) : null;
      return {
        id: c._id,
        cropName: c.cropName,
        category: c.category,
        harvestDate: c.harvestDate,
        availableQuantity: c.availableQuantity,
        unit: c.unit,
        expectedSellingPrice: c.expectedSellingPrice,
        availabilityStatus: c.availabilityStatus,
        description: c.description,
        farmerName: c.farmerId?.name || 'Farmer',
        farmName: fp?.farmName || 'Registered Farm',
        farmLocation: fp?.farmLocation || 'India',
        farmerVerificationStatus: fp?.verificationStatus || 'Not Submitted',
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Available crop opportunities retrieved',
      data: opportunities,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyBuyerProfile(req, res, next) {
  try {
    const profile = await BuyerProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Buyer profile not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Buyer profile retrieved',
      data: profile,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyBuyerProfile(req, res, next) {
  try {
    const { businessName, businessType, businessLocation, interestedCrops, requiredQuantity } =
      req.body;
    const updates = {};

    if (businessName?.trim()) updates.businessName = businessName.trim();
    if (businessType && ['Grocery Shop', 'Wholesale Buyer'].includes(businessType)) {
      updates.businessType = businessType;
    }
    if (businessLocation?.trim()) updates.businessLocation = businessLocation.trim();
    if (Array.isArray(interestedCrops)) updates.interestedCrops = interestedCrops;
    if (requiredQuantity !== undefined) {
      updates.requiredQuantity = Math.max(0, Number(requiredQuantity) || 0);
    }

    const profile = await BuyerProfile.findOneAndUpdate({ userId: req.user._id }, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Buyer profile updated successfully',
      data: profile,
    });
  } catch (err) {
    return next(err);
  }
}

