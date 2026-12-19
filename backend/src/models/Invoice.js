const mongoose = require('mongoose');
const { TAX_TYPE } = require('../constants/erp');

const invoiceItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true },
    productName: { type: String, required: true },
    unit: { type: String, required: true },
    quantity: { type: Number, required: true },
    rate: { type: Number, required: true },
    gstRate: { type: Number, required: true },
    taxableAmount: { type: Number, required: true },
    cgstRate: { type: Number, default: 0 },
    cgstAmount: { type: Number, default: 0 },
    sgstRate: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstRate: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const taxSummaryRowSchema = new mongoose.Schema(
  {
    gstRate: { type: Number, required: true },
    taxableAmount: { type: Number, required: true },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesOrder',
      required: true,
      unique: true,
    },
    orderNumber: {
      type: String,
      required: true,
    },
    invoiceDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    sellerSnapshot: {
      name: { type: String, required: true },
      address: { type: String, required: true },
      state: { type: String, required: true },
      stateCode: { type: String, required: true },
      gstin: { type: String, required: true },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    buyerSnapshot: {
      name: { type: String, required: true },
      billingAddress: { type: String, required: true },
      state: { type: String, required: true },
      stateCode: { type: String, required: true },
      gstin: { type: String, required: true },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    items: {
      type: [invoiceItemSchema],
      required: true,
    },
    taxType: {
      type: String,
      enum: Object.values(TAX_TYPE),
      required: true,
    },
    taxSummary: {
      type: [taxSummaryRowSchema],
      default: [],
    },
    subtotal: { type: Number, required: true },
    cgstTotal: { type: Number, required: true, default: 0 },
    sgstTotal: { type: Number, required: true, default: 0 },
    igstTotal: { type: Number, required: true, default: 0 },
    taxTotal: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    amountInWords: { type: String, required: true },
    issuedBy: {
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

invoiceSchema.index({ invoiceDate: -1 });
invoiceSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
