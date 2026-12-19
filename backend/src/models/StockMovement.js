const mongoose = require('mongoose');
const { MOVEMENT_TYPE } = require('../constants/erp');

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(MOVEMENT_TYPE),
      required: true,
      index: true,
    },
    quantityIn: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    quantityOut: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    reference: {
      type: String,
      required: true,
      trim: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesOrder',
      default: null,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

stockMovementSchema.index({ product: 1, createdAt: 1 });
stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ reference: 1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
