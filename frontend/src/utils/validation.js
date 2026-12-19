import { GSTIN_REGEX, getStateCode } from '../constants/indianStates';

export function validateCustomerForm(form) {
  const errors = {};

  if (!form.name || form.name.trim().length < 2) {
    errors.name = 'Customer name must be at least 2 characters';
  }
  if (!form.phone || !/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
    errors.phone = 'Enter a valid phone number (10-15 digits)';
  }
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address';
  }
  if (!form.billingAddress || form.billingAddress.trim().length < 5) {
    errors.billingAddress = 'Billing address must be at least 5 characters';
  }
  if (!form.state || !getStateCode(form.state)) {
    errors.state = 'Please select a valid state';
  }

  const gstin = (form.gstin || '').trim().toUpperCase();
  if (gstin.length !== 15) {
    errors.gstin = 'GSTIN must be exactly 15 characters';
  } else if (!GSTIN_REGEX.test(gstin)) {
    errors.gstin = 'Invalid GSTIN format (e.g. 23AABCS1429B1Z5)';
  } else {
    const expectedCode = getStateCode(form.state);
    if (expectedCode && gstin.slice(0, 2) !== expectedCode) {
      errors.gstin = `First 2 digits (${gstin.slice(0, 2)}) must match ${form.state} (${expectedCode})`;
    }
  }

  return errors;
}

export function validateProductForm(form, isEdit = false) {
  const errors = {};
  const sku = (form.sku || '').trim().toUpperCase();

  if (!sku || sku.length < 2 || !/^[A-Z0-9\-_/]+$/.test(sku)) {
    errors.sku = 'Use 2-40 characters (letters, digits, -, _, /)';
  }
  if (!form.name || form.name.trim().length < 2) {
    errors.name = 'Product name must be at least 2 characters';
  }
  if (!['Pcs', 'Kg', 'Box'].includes(form.unit)) {
    errors.unit = 'Select a valid unit';
  }
  if (form.sellingPrice === '' || Number.isNaN(Number(form.sellingPrice)) || Number(form.sellingPrice) < 0) {
    errors.sellingPrice = 'Enter a non-negative price';
  }
  if (![0, 5, 12, 18, 28].includes(Number(form.gstRate))) {
    errors.gstRate = 'Select a valid GST slab';
  }
  if (!isEdit && (form.openingStock === '' || Number.isNaN(Number(form.openingStock)) || Number(form.openingStock) < 0)) {
    errors.openingStock = 'Opening stock cannot be negative';
  }
  if (form.reorderLevel === '' || Number.isNaN(Number(form.reorderLevel)) || Number(form.reorderLevel) < 0) {
    errors.reorderLevel = 'Reorder level cannot be negative';
  }

  return errors;
}
