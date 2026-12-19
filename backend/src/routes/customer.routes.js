const express = require('express');
const customerController = require('../controllers/customer.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants/erp');
const {
  createCustomerSchema,
  updateCustomerSchema,
} = require('../validators/customer.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', customerController.listCustomers);
router.get('/:id', customerController.getCustomer);
router.post('/', validate(createCustomerSchema), customerController.createCustomer);
router.put('/:id', validate(updateCustomerSchema), customerController.updateCustomer);
router.delete('/:id', authorize(ROLES.ADMIN), customerController.deleteCustomer);

module.exports = router;
