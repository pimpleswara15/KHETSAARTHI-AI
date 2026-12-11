import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyerProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BuyerProfile',
      required: true,
      index: true,
    },
    buyerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: true,
    },
    cropName: {
      type: String,
      required: true,
      trim: true,
    },
    requestedQuantityKg: {
      type: Number,
      required: true,
      min: [1, 'Requested quantity must be at least 1 kg'],
    },
    proposedPricePerKg: {
      type: Number,
      min: [0, 'Proposed price cannot be negative'],
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    initiatedBy: {
      type: String,
      enum: ['farmer', 'buyer'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

enquirySchema.index({ farmerId: 1, createdAt: -1 });
enquirySchema.index({ buyerUserId: 1, createdAt: -1 });
enquirySchema.index({ cropId: 1, status: 1 });

const Enquiry = mongoose.model('Enquiry', enquirySchema);
export default Enquiry;
