const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const orderItemInputSchema = z.object({
  product: z.string().regex(objectIdRegex, 'Invalid product ID'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a number' })
    .gt(0, 'Quantity must be greater than zero')
    .max(1000000, 'Quantity is too large'),
  rate: z.coerce
    .number({ invalid_type_error: 'Rate must be a number' })
    .min(0, 'Rate cannot be negative')
    .max(100000000, 'Rate is too large'),
});

const createOrderSchema = z.object({
  customer: z.string().regex(objectIdRegex, 'Please select a valid customer'),
  orderDate: z.coerce.date().optional(),
  items: z
    .array(orderItemInputSchema)
    .min(1, 'Add at least one line item to the order'),
  notes: z.string().trim().max(500).optional().default(''),
});

const updateOrderSchema = z.object({
  customer: z.string().regex(objectIdRegex, 'Please select a valid customer').optional(),
  orderDate: z.coerce.date().optional(),
  items: z
    .array(orderItemInputSchema)
    .min(1, 'Order must contain at least one line item')
    .optional(),
  notes: z.string().trim().max(500).optional(),
});

const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional().default(''),
});

module.exports = {
  createOrderSchema,
  updateOrderSchema,
  cancelOrderSchema,
};
