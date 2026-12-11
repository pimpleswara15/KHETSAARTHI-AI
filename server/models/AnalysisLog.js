import mongoose from 'mongoose';

const analysisLogSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    module: {
      type: String,
      required: true,
      enum: [
        'demand-radar',
        'surplus-rescue',
        'price-simulator',
        'what-if-lab',
        'buyer-matching',
        'harvest-clock',
        'negotiation-coach',
        'profit-leaks',
        'impact-meter',
        'copilot',
      ],
    },
    cropId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      default: null,
    },
    cropName: {
      type: String,
      trim: true,
      default: '',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    estimatedImpact: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    mode: {
      type: String,
      enum: ['deterministic', 'external_llm'],
      default: 'deterministic',
    },
  },
  { timestamps: true }
);

analysisLogSchema.index({ farmerId: 1, createdAt: -1 });

const AnalysisLog = mongoose.model('AnalysisLog', analysisLogSchema);
export default AnalysisLog;
