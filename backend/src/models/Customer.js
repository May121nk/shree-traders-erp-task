const mongoose = require('mongoose');
const { GSTIN_REGEX, getStateCode } = require('../constants/indianStates');

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: 150,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 20,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    billingAddress: {
      type: String,
      required: [true, 'Billing address is required'],
      trim: true,
      maxlength: 400,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    stateCode: {
      type: String,
      required: true,
      trim: true,
    },
    gstin: {
      type: String,
      required: [true, 'GSTIN is required'],
      uppercase: true,
      trim: true,
      validate: {
        validator(value) {
          return GSTIN_REGEX.test(value);
        },
        message: 'Invalid GSTIN format (expected 15-character GSTIN)',
      },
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

customerSchema.pre('validate', function syncStateCode(next) {
  if (this.state) {
    const code = getStateCode(this.state);
    if (code) {
      this.stateCode = code;
    }
  }
  next();
});

customerSchema.index({ name: 1 });
customerSchema.index({ phone: 1 });
customerSchema.index({ gstin: 1 }, { unique: true });
customerSchema.index({ stateCode: 1 });

module.exports = mongoose.model('Customer', customerSchema);
