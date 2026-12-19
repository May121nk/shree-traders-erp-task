const Customer = require('../models/Customer');
const SalesOrder = require('../models/SalesOrder');
const { getStateCode } = require('../constants/indianStates');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

async function listCustomers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 200 });
  const filter = {};

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { phone: { $regex: safe, $options: 'i' } },
      { gstin: { $regex: safe, $options: 'i' } },
    ];
  }

  if (query.state && query.state.trim()) {
    filter.state = query.state.trim();
  }

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Customer.countDocuments(filter),
  ]);

  return {
    customers,
    pagination: buildPaginationMeta({ page, limit, total }),
  };
}

async function getCustomerById(id) {
  const customer = await Customer.findById(id).lean();
  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }
  return customer;
}

async function createCustomer(payload, userId) {
  const stateCode = getStateCode(payload.state);
  const customer = await Customer.create({
    name: payload.name,
    phone: payload.phone,
    email: payload.email || '',
    billingAddress: payload.billingAddress,
    state: payload.state,
    stateCode,
    gstin: payload.gstin.toUpperCase(),
    createdBy: userId,
  });
  return customer;
}

async function updateCustomer(id, payload) {
  const existing = await Customer.findById(id);
  if (!existing) {
    throw new AppError('Customer not found.', 404);
  }

  const nextState = payload.state ?? existing.state;
  const nextGstin = (payload.gstin ?? existing.gstin).toUpperCase();
  const expectedCode = getStateCode(nextState);

  if (expectedCode && nextGstin.slice(0, 2) !== expectedCode) {
    throw new AppError(
      `GSTIN state code (${nextGstin.slice(0, 2)}) does not match ${nextState} (${expectedCode}).`,
      400,
      [{ field: 'gstin', message: 'GSTIN state code must match the selected state' }]
    );
  }

  if (payload.name !== undefined) existing.name = payload.name;
  if (payload.phone !== undefined) existing.phone = payload.phone;
  if (payload.email !== undefined) existing.email = payload.email;
  if (payload.billingAddress !== undefined) existing.billingAddress = payload.billingAddress;
  existing.state = nextState;
  existing.stateCode = expectedCode;
  existing.gstin = nextGstin;

  await existing.save();
  return existing;
}

async function deleteCustomer(id) {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  const linkedOrderCount = await SalesOrder.countDocuments({ customer: id });
  if (linkedOrderCount > 0) {
    throw new AppError(
      `Cannot delete customer with ${linkedOrderCount} existing sales order(s).`,
      409
    );
  }

  await customer.deleteOne();
  return customer;
}

module.exports = {
  listCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
