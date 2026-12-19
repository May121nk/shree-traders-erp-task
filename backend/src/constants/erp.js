const ROLES = Object.freeze({
  ADMIN: 'admin',
  SALES: 'sales',
});

const PRODUCT_UNITS = Object.freeze(['Pcs', 'Kg', 'Box']);

const GST_RATES = Object.freeze([0, 5, 12, 18, 28]);

const ORDER_STATUS = Object.freeze({
  DRAFT: 'draft',
  CONFIRMED: 'confirmed',
  INVOICED: 'invoiced',
  CANCELLED: 'cancelled',
});

const MOVEMENT_TYPE = Object.freeze({
  OPENING: 'opening',
  SALE: 'sale',
  REVERSAL: 'reversal',
});

const TAX_TYPE = Object.freeze({
  INTRA_STATE: 'INTRA_STATE',
  INTER_STATE: 'INTER_STATE',
});

module.exports = {
  ROLES,
  PRODUCT_UNITS,
  GST_RATES,
  ORDER_STATUS,
  MOVEMENT_TYPE,
  TAX_TYPE,
};
