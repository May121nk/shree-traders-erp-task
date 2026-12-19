const { z } = require('zod');
const { PRODUCT_UNITS, GST_RATES } = require('../constants/erp');

const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, 'SKU must be at least 2 characters')
    .max(40, 'SKU must be at most 40 characters')
    .transform((val) => val.toUpperCase())
    .refine((val) => /^[A-Z0-9\-_/]+$/.test(val), 'SKU can only contain letters, numbers, hyphens, underscores, and slashes'),
  name: z
    .string()
    .trim()
    .min(2, 'Product name must be at least 2 characters')
    .max(160, 'Product name is too long'),
  unit: z.enum(PRODUCT_UNITS, {
    errorMap: () => ({ message: 'Unit must be Pcs, Kg, or Box' }),
  }),
  sellingPrice: z.coerce
    .number({ invalid_type_error: 'Selling price must be a number' })
    .min(0, 'Selling price cannot be negative')
    .max(100000000, 'Selling price is unreasonably high'),
  gstRate: z.coerce
    .number({ invalid_type_error: 'GST rate must be a number' })
    .refine((val) => GST_RATES.includes(val), 'GST rate must be 0, 5, 12, 18, or 28'),
  openingStock: z.coerce
    .number({ invalid_type_error: 'Opening stock must be a number' })
    .min(0, 'Opening stock cannot be negative')
    .default(0),
  reorderLevel: z.coerce
    .number({ invalid_type_error: 'Reorder level must be a number' })
    .min(0, 'Reorder level cannot be negative')
    .default(0),
});

const updateProductSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .transform((val) => val.toUpperCase())
      .refine((val) => /^[A-Z0-9\-_/]+$/.test(val), 'SKU can only contain letters, numbers, hyphens, underscores, and slashes')
      .optional(),
    name: z.string().trim().min(2).max(160).optional(),
    unit: z.enum(PRODUCT_UNITS).optional(),
    sellingPrice: z.coerce.number().min(0).max(100000000).optional(),
    gstRate: z.coerce
      .number()
      .refine((val) => GST_RATES.includes(val), 'GST rate must be 0, 5, 12, 18, or 28')
      .optional(),
    reorderLevel: z.coerce.number().min(0).optional(),
    currentStock: z.any().optional(),
    openingStock: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.currentStock !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currentStock'],
        message: 'Current stock cannot be edited directly; it updates through orders',
      });
    }
    if (data.openingStock !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['openingStock'],
        message: 'Opening stock cannot be modified after product creation',
      });
    }
  });

module.exports = {
  createProductSchema,
  updateProductSchema,
};
