const { createCustomerSchema } = require('../validators/customer.validator');

describe('customer GSTIN validation', () => {
  const baseCustomer = {
    name: 'Test Retailers',
    phone: '9826012345',
    email: 'test@example.com',
    billingAddress: '12 Main Road, Indore, MP',
    state: 'Madhya Pradesh',
    gstin: '23AADCN4512K1Z8',
  };

  test('accepts a valid 15-character GSTIN matching the state code', () => {
    const result = createCustomerSchema.safeParse(baseCustomer);
    expect(result.success).toBe(true);
  });

  test('rejects GSTIN whose first two digits do not match the selected state', () => {
    const result = createCustomerSchema.safeParse({
      ...baseCustomer,
      state: 'Maharashtra',
      gstin: '23AADCN4512K1Z8',
    });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toMatch(/does not match Maharashtra/i);
  });

  test('rejects GSTIN with wrong length or invalid format', () => {
    const shortGstin = createCustomerSchema.safeParse({
      ...baseCustomer,
      gstin: '23AADCN4512',
    });
    expect(shortGstin.success).toBe(false);

    const invalidPan = createCustomerSchema.safeParse({
      ...baseCustomer,
      gstin: '2312345678901Z8',
    });
    expect(invalidPan.success).toBe(false);
  });
});
