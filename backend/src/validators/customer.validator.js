const { z } = require('zod');
const { GSTIN_REGEX, VALID_STATE_CODES, getStateCode } = require('../constants/indianStates');

const baseCustomerFields = {
  name: z
    .string()
    .trim()
    .min(2, 'Customer name must be at least 2 characters')
    .max(150, 'Customer name is too long'),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, 'Enter a valid phone number (10-15 digits)'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  billingAddress: z
    .string()
    .trim()
    .min(5, 'Billing address must be at least 5 characters')
    .max(400, 'Billing address is too long'),
  state: z
    .string()
    .trim()
    .refine((val) => Boolean(getStateCode(val)), 'Please select a valid Indian state'),
  gstin: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => val.length === 15, 'GSTIN must be exactly 15 characters')
    .refine((val) => VALID_STATE_CODES.has(val.slice(0, 2)), 'First 2 digits of GSTIN must be a valid Indian state code')
    .refine((val) => GSTIN_REGEX.test(val), 'Invalid GSTIN format (e.g. 23AABCS1429B1Z5)'),
};

function checkGstinMatchesState(data, ctx) {
  if (data.state && data.gstin) {
    const expectedCode = getStateCode(data.state);
    const gstinStateCode = data.gstin.slice(0, 2);
    if (expectedCode && expectedCode !== gstinStateCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gstin'],
        message: `GSTIN state code (${gstinStateCode}) does not match ${data.state} (${expectedCode})`,
      });
    }
  }
}

const createCustomerSchema = z.object(baseCustomerFields).superRefine(checkGstinMatchesState);

const updateCustomerSchema = z
  .object(baseCustomerFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update')
  .superRefine(checkGstinMatchesState);

module.exports = {
  createCustomerSchema,
  updateCustomerSchema,
};
