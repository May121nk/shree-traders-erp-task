const customerService = require('../services/customer.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listCustomers = asyncHandler(async (req, res) => {
  const { customers, pagination } = await customerService.listCustomers(req.query);
  return sendSuccess(res, {
    message: 'Customers fetched',
    data: customers,
    pagination,
  });
});

const getCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.id);
  return sendSuccess(res, {
    message: 'Customer fetched',
    data: customer,
  });
});

const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Customer created successfully',
    data: customer,
  });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Customer updated successfully',
    data: customer,
  });
});

const deleteCustomer = asyncHandler(async (req, res) => {
  await customerService.deleteCustomer(req.params.id);
  return sendSuccess(res, {
    message: 'Customer deleted successfully',
    data: null,
  });
});

module.exports = {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
