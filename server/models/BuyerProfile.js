import mongoose from 'mongoose';

const buyerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    businessType: {
      type: String,
      enum: ['Grocery Shop', 'Wholesale Buyer'],
      required: [true, 'Buyer type must be Grocery Shop or Wholesale Buyer'],
    },
    businessLocation: {
      type: String,
      required: [true, 'Business location is required'],
      trim: true,
    },
    interestedCrops: {
      type: [String],
      default: [],
    },
    requiredQuantity: {
      type: Number,
      min: [0, 'Required quantity cannot be negative'],
      default: 0,
    },
  },
  { timestamps: true }
);

buyerProfileSchema.index({ interestedCrops: 1, businessLocation: 1 });

const BuyerProfile = mongoose.model('BuyerProfile', buyerProfileSchema);
export default BuyerProfile;

