import mongoose from 'mongoose';
import Crop from '../models/Crop.js';
import BuyerProfile from '../models/BuyerProfile.js';
import FarmerProfile from '../models/FarmerProfile.js';
import Enquiry from '../models/Enquiry.js';
import User from '../models/User.js';

function sanitizeFarmerEnquiry(e, buyerMap, cropMap) {
  const buyer = buyerMap.get(String(e.buyerProfileId));
  const crop = cropMap.get(String(e.cropId));
  return {
    id: String(e._id),
    farmerId: String(e.farmerId),
    buyerProfileId: String(e.buyerProfileId),
    buyerName: buyer?.businessName || 'Registered Buyer',
    buyerType: buyer?.businessType || 'Buyer',
    buyerLocation: buyer?.businessLocation || 'India',
    cropId: String(e.cropId),
    cropName: e.cropName || crop?.cropName || 'Crop',
    requestedQtyKg: e.requestedQuantityKg,
    proposedPricePerKg: e.proposedPricePerKg,
    message: e.message,
    initiatedBy: e.initiatedBy,
    status: e.status,
    date: e.createdAt ? String(e.createdAt).slice(0, 10) : '',
    completedAt: e.completedAt || null,
  };
}

export async function createFarmerEnquiry(req, res, next) {
  try {
    const { buyerProfileId, cropId, requestedQuantityKg, proposedPricePerKg = null, message = '' } =
      req.body;

    if (
      !mongoose.Types.ObjectId.isValid(buyerProfileId) ||
      !mongoose.Types.ObjectId.isValid(cropId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid buyerProfileId and cropId are required.',
      });
    }

    const qty = Number(requestedQuantityKg);
    if (!qty || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity must be greater than 0 kg.',
      });
    }

    const price =
      proposedPricePerKg !== null && proposedPricePerKg !== '' ? Number(proposedPricePerKg) : null;
    if (price !== null && (Number.isNaN(price) || price < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Proposed price cannot be negative.',
      });
    }

    const [crop, buyer] = await Promise.all([
      Crop.findById(cropId),
      BuyerProfile.findById(buyerProfileId).select(
        '_id userId businessName businessType businessLocation'
      ),
    ]);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop record not found.' });
    }
    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can initiate enquiries only for your own crops.',
      });
    }
    if (!buyer) {
      return res.status(404).json({ success: false, message: 'Buyer profile not found.' });
    }

    const created = await Enquiry.create({
      farmerId: req.user._id,
      buyerProfileId: buyer._id,
      buyerUserId: buyer.userId,
      cropId: crop._id,
      cropName: crop.cropName,
      requestedQuantityKg: qty,
      proposedPricePerKg: price,
      message: String(message || '').trim().slice(0, 600),
      initiatedBy: 'farmer',
      status: 'Pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Enquiry sent to buyer successfully',
      data: sanitizeFarmerEnquiry(
        created.toObject(),
        new Map([[String(buyer._id), buyer]]),
        new Map([[String(crop._id), crop]])
      ),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getFarmerEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ farmerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const buyerIds = Array.from(new Set(enquiries.map((e) => String(e.buyerProfileId))));
    const cropIds = Array.from(new Set(enquiries.map((e) => String(e.cropId))));

    const [buyers, crops] = await Promise.all([
      BuyerProfile.find({ _id: { $in: buyerIds } })
        .select('_id businessName businessType businessLocation')
        .lean(),
      Crop.find({ _id: { $in: cropIds } }).select('_id cropName').lean(),
    ]);

    const buyerMap = new Map(buyers.map((b) => [String(b._id), b]));
    const cropMap = new Map(crops.map((c) => [String(c._id), c]));

    return res.status(200).json({
      success: true,
      message: 'Farmer enquiries retrieved',
      data: enquiries.map((e) => sanitizeFarmerEnquiry(e, buyerMap, cropMap)),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createBuyerEnquiry(req, res, next) {
  try {
    const { cropId, requestedQuantityKg, proposedPricePerKg = null, message = '' } = req.body;
    if (!mongoose.Types.ObjectId.isValid(cropId)) {
      return res.status(400).json({ success: false, message: 'Valid cropId is required.' });
    }

    const qty = Number(requestedQuantityKg);
    if (!qty || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity must be greater than 0 kg.',
      });
    }

    const price =
      proposedPricePerKg !== null && proposedPricePerKg !== '' ? Number(proposedPricePerKg) : null;
    if (price !== null && (Number.isNaN(price) || price < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Proposed price cannot be negative.',
      });
    }

    const [crop, buyer] = await Promise.all([
      Crop.findById(cropId),
      BuyerProfile.findOne({ userId: req.user._id }),
    ]);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop lot not found.' });
    }
    if (!buyer) {
      return res.status(404).json({ success: false, message: 'Buyer profile not found.' });
    }

    const created = await Enquiry.create({
      farmerId: crop.farmerId,
      buyerProfileId: buyer._id,
      buyerUserId: req.user._id,
      cropId: crop._id,
      cropName: crop.cropName,
      requestedQuantityKg: qty,
      proposedPricePerKg: price,
      message: String(message || '').trim().slice(0, 600),
      initiatedBy: 'buyer',
      status: 'Pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Enquiry sent to farmer successfully',
      data: {
        id: String(created._id),
        cropName: created.cropName,
        requestedQtyKg: created.requestedQuantityKg,
        proposedPricePerKg: created.proposedPricePerKg,
        status: created.status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getBuyerEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ buyerUserId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const farmerIds = Array.from(new Set(enquiries.map((e) => String(e.farmerId))));
    const [farmers, profiles] = await Promise.all([
      User.find({ _id: { $in: farmerIds } }).select('_id name').lean(),
      FarmerProfile.find({ userId: { $in: farmerIds } })
        .select('userId farmName farmLocation verificationStatus')
        .lean(),
    ]);

    const farmerMap = new Map(farmers.map((f) => [String(f._id), f]));
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    const items = enquiries.map((e) => {
      const f = farmerMap.get(String(e.farmerId));
      const fp = profileMap.get(String(e.farmerId));
      return {
        id: String(e._id),
        farmerId: String(e.farmerId),
        farmerName: f?.name || 'Farmer',
        farmerLocation: fp?.farmLocation || 'India',
        farmerVerification: fp?.verificationStatus || 'Not Submitted',
        cropId: String(e.cropId),
        cropName: e.cropName,
        requestedQtyKg: e.requestedQuantityKg,
        proposedPricePerKg: e.proposedPricePerKg,
        message: e.message,
        initiatedBy: e.initiatedBy,
        status: e.status,
        date: e.createdAt ? String(e.createdAt).slice(0, 10) : '',
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Buyer enquiries retrieved',
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateEnquiryStatus(req, res, next) {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Accepted', 'Rejected', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid enquiry status.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid enquiry id.' });
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }

    const isFarmerOwner =
      req.user.role === 'farmer' && enquiry.farmerId.toString() === req.user._id.toString();
    const isBuyerOwner =
      req.user.role === 'buyer' && enquiry.buyerUserId.toString() === req.user._id.toString();

    if (!isFarmerOwner && !isBuyerOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to update this enquiry.',
      });
    }

    // Transitioning into Completed updates committed/available crop quantities safely once
    if (status === 'Completed' && enquiry.status !== 'Completed') {
      enquiry.completedAt = new Date();
      const crop = await Crop.findById(enquiry.cropId);
      if (crop) {
        const qtyToCommit = Math.min(
          Math.max(0, Number(crop.availableQuantity) || 0),
          Math.max(0, Number(enquiry.requestedQuantityKg) || 0)
        );
        if (qtyToCommit > 0) {
          crop.committedQuantity = (Number(crop.committedQuantity) || 0) + qtyToCommit;
          crop.availableQuantity = Math.max(0, Number(crop.availableQuantity) - qtyToCommit);
          if (crop.availableQuantity === 0) {
            crop.availabilityStatus = 'Sold Out';
          } else if (crop.committedQuantity > 0 && crop.availabilityStatus === 'Available') {
            crop.availabilityStatus = 'Partially Sold';
          }
          await crop.save();
        }
      }
    }

    enquiry.status = status;
    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: `Enquiry marked as ${status}`,
      data: {
        id: String(enquiry._id),
        status: enquiry.status,
        completedAt: enquiry.completedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}
