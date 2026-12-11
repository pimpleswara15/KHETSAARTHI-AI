import mongoose from 'mongoose';

const farmerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    farmLocation: {
      type: String,
      required: [true, 'Farm location is required'],
      trim: true,
    },
    farmName: {
      type: String,
      trim: true,
      default: 'My Farm Plot',
    },
    farmSize: {
      type: Number,
      min: [0, 'Farm size cannot be negative'],
      default: 0,
    },
    crops: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Crop',
      },
    ],
    verificationStatus: {
      type: String,
      enum: ['Not Submitted', 'Pending', 'Verified', 'Not Verified'],
      default: 'Not Submitted',
    },
    profileImage: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

const FarmerProfile = mongoose.model('FarmerProfile', farmerProfileSchema);
export default FarmerProfile;

