import mongoose from 'mongoose';

const cropSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Leafy Greens'],
      default: 'Vegetables',
    },
    harvestDate: {
      type: Date,
      required: [true, 'Harvest date is required'],
    },
    harvestedQuantity: {
      type: Number,
      required: [true, 'Harvested quantity is required'],
      min: [0, 'Harvested quantity cannot be negative'],
    },
    availableQuantity: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Available quantity cannot be negative'],
    },
    committedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Committed quantity cannot be negative'],
    },
    unit: {
      type: String,
      enum: ['kg', 'quintal', 'tonne'],
      default: 'kg',
    },
    expectedSellingPrice: {
      type: Number,
      required: [true, 'Expected selling price is required'],
      min: [0, 'Expected selling price cannot be negative'],
    },
    estimatedProductionCost: {
      type: Number,
      min: [0, 'Estimated production cost cannot be negative'],
      default: null,
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'Partially Sold', 'Surplus Risk', 'Sold Out'],
      default: 'Available',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

cropSchema.pre('validate', function validateQuantities(next) {
  const harvested = Number(this.harvestedQuantity) || 0;
  const available = Number(this.availableQuantity) || 0;
  const committed = Number(this.committedQuantity) || 0;

  if (available + committed > harvested) {
    this.invalidate(
      'availableQuantity',
      'Available quantity plus committed quantity cannot exceed harvested quantity'
    );
  }
  next();
});

cropSchema.index({ farmerId: 1, availabilityStatus: 1, harvestDate: -1 });
cropSchema.index({ availabilityStatus: 1, availableQuantity: -1 });

const Crop = mongoose.model('Crop', cropSchema);
export default Crop;

