import Verification from '../models/Verification.js';
import FarmerProfile from '../models/FarmerProfile.js';

export async function getMyVerificationStatus(req, res, next) {
  try {
    let record = await Verification.findOne({ farmerId: req.user._id }).select(
      '+privateDocumentPath'
    );

    if (!record) {
      record = await Verification.create({
        farmerId: req.user._id,
        verificationStatus: 'Not Submitted',
      });
    }

    // Never return raw privateDocumentPath or adminNotes to the frontend
    return res.status(200).json({
      success: true,
      message: 'Verification status retrieved',
      data: {
        verificationStatus: record.verificationStatus,
        documentType: record.documentType,
        hasSubmittedDocument: Boolean(record.privateDocumentPath),
        submittedAt: record.submittedAt || null,
        reviewedAt: record.reviewedAt || null,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitOptionalVerification(req, res, next) {
  try {
    const { documentType = 'Optional Kisan Card / Farm Record' } = req.body;
    const storedPath = req.file ? req.file.filename : '';

    const record = await Verification.findOneAndUpdate(
      { farmerId: req.user._id },
      {
        verificationStatus: 'Pending',
        documentType: String(documentType).trim() || 'Optional Kisan Card / Farm Record',
        ...(storedPath ? { privateDocumentPath: storedPath } : {}),
        submittedAt: new Date(),
      },
      { upsert: true, new: true, runValidators: true }
    );

    await FarmerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { verificationStatus: 'Pending' }
    );

    return res.status(200).json({
      success: true,
      message: 'Optional verification submitted for review',
      data: {
        verificationStatus: record.verificationStatus,
        documentType: record.documentType,
        hasSubmittedDocument: Boolean(storedPath),
        submittedAt: record.submittedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminVerificationRequests(req, res, next) {
  try {
    const statusFilter = req.query.status;
    const query = statusFilter ? { verificationStatus: statusFilter } : {};

    const submissions = await Verification.find(query)
      .select('+adminNotes +privateDocumentPath')
      .populate('farmerId', 'name email preferredLanguage')
      .sort({ updatedAt: -1 });

    const profiles = await FarmerProfile.find({
      userId: { $in: submissions.map((s) => s.farmerId?._id).filter(Boolean) },
    }).lean();

    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    const formatted = submissions.map((s) => {
      const fp = s.farmerId ? profileMap.get(s.farmerId._id.toString()) : null;
      return {
        id: s._id,
        farmerId: s.farmerId?._id,
        farmerName: s.farmerId?.name || 'Farmer',
        farmName: fp?.farmName || 'Farm',
        farmLocation: fp?.farmLocation || 'N/A',
        verificationStatus: s.verificationStatus,
        documentType: s.documentType,
        hasPrivateDocumentOnFile: Boolean(s.privateDocumentPath),
        submittedAt: s.submittedAt || null,
        reviewedAt: s.reviewedAt || null,
        adminNotes: s.adminNotes || '',
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Verification requests fetched',
      data: formatted,
    });
  } catch (err) {
    return next(err);
  }
}

export async function reviewVerificationRequest(req, res, next) {
  try {
    const { status, adminNotes = '' } = req.body;
    if (!['Verified', 'Not Verified'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Review status must be Verified or Not Verified.',
      });
    }

    const record = await Verification.findById(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Verification request not found.',
      });
    }

    record.verificationStatus = status;
    record.reviewedAt = new Date();
    record.reviewedBy = req.user._id;
    record.adminNotes = String(adminNotes).trim();
    await record.save();

    await FarmerProfile.findOneAndUpdate(
      { userId: record.farmerId },
      { verificationStatus: status }
    );

    return res.status(200).json({
      success: true,
      message: `Verification marked as ${status}`,
      data: {
        id: record._id,
        farmerId: record.farmerId,
        verificationStatus: record.verificationStatus,
        reviewedAt: record.reviewedAt,
        adminNotes: record.adminNotes,
      },
    });
  } catch (err) {
    return next(err);
  }
}

