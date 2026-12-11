import mongoose from 'mongoose';

const verificationSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    verificationStatus: {
      type: String,
      enum: ['Not Submitted', 'Pending', 'Verified', 'Not Verified'],
      default: 'Not Submitted',
    },
    documentType: {
      type: String,
      trim: true,
      default: 'Optional Kisan Card / Farm Record',
    },
    privateDocumentPath: {
      type: String,
      select: false,
      default: '',
    },
    submittedAt: {
      type: Date,
    },
    reviewedAt: {
      type: Date,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    adminNotes: {
      type: String,
      trim: true,
      select: false,
      default: '',
    },
  },
  { timestamps: true }
);

const Verification = mongoose.model('Verification', verificationSchema);
export default Verification;

