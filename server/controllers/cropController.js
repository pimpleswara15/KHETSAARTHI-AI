import Crop from '../models/Crop.js';
import FarmerProfile from '../models/FarmerProfile.js';

export async function createCrop(req, res, next) {
  try {
    const {
      cropName,
      category,
      harvestDate,
      harvestedQuantity,
      availableQuantity,
      committedQuantity = 0,
      unit = 'kg',
      expectedSellingPrice,
      estimatedProductionCost = null,
      availabilityStatus = 'Available',
      description = '',
    } = req.body;

    if (
      !cropName ||
      !harvestDate ||
      harvestedQuantity === undefined ||
      availableQuantity === undefined ||
      expectedSellingPrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Crop name, harvest date, quantities, and expected selling price are required.',
      });
    }

    const crop = await Crop.create({
      farmerId: req.user._id,
      cropName: cropName.trim(),
      category,
      harvestDate,
      harvestedQuantity: Number(harvestedQuantity),
      availableQuantity: Number(availableQuantity),
      committedQuantity: Number(committedQuantity) || 0,
      unit,
      expectedSellingPrice: Number(expectedSellingPrice),
      estimatedProductionCost:
        estimatedProductionCost !== null &&
        estimatedProductionCost !== undefined &&
        estimatedProductionCost !== ''
          ? Number(estimatedProductionCost)
          : null,
      availabilityStatus,
      description,
    });

    await FarmerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $addToSet: { crops: crop._id } }
    );

    return res.status(201).json({
      success: true,
      message: 'Crop created successfully',
      data: crop,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyCrops(req, res, next) {
  try {
    const crops = await Crop.find({ farmerId: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      message: 'Farmer crops fetched successfully',
      data: crops,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCropById(req, res, next) {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop record not found.',
      });
    }

    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have access to this crop record.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Crop fetched successfully',
      data: crop,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCrop(req, res, next) {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop record not found.',
      });
    }

    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can modify only your own crop records.',
      });
    }

    const allowedFields = [
      'cropName',
      'category',
      'harvestDate',
      'harvestedQuantity',
      'availableQuantity',
      'committedQuantity',
      'unit',
      'expectedSellingPrice',
      'estimatedProductionCost',
      'availabilityStatus',
      'description',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        crop[field] = req.body[field];
      }
    });

    await crop.save();

    return res.status(200).json({
      success: true,
      message: 'Crop updated successfully',
      data: crop,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCrop(req, res, next) {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop record not found.',
      });
    }

    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can delete only your own crop records.',
      });
    }

    await Crop.findByIdAndDelete(crop._id);
    await FarmerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $pull: { crops: crop._id } }
    );

    return res.status(200).json({
      success: true,
      message: 'Crop deleted successfully',
      data: { id: crop._id },
    });
  } catch (err) {
    return next(err);
  }
}

