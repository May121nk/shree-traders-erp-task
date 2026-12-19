const mongoose = require('mongoose');
const { PRODUCT_UNITS, GST_RATES } = require('../constants/erp');

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 160,
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: {
        values: PRODUCT_UNITS,
        message: 'Unit must be one of Pcs, Kg, or Box',
      },
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    gstRate: {
      type: Number,
      required: [true, 'GST rate is required'],
      enum: {
        values: GST_RATES,
        message: 'GST rate must be 0, 5, 12, 18, or 28',
      },
    },
    openingStock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Opening stock cannot be negative'],
    },
    currentStock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Current stock cannot be negative'],
    },
    reorderLevel: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Reorder level cannot be negative'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

productSchema.index({ name: 1 });
productSchema.index({ currentStock: 1, reorderLevel: 1 });

module.exports = mongoose.model('Product', productSchema);
