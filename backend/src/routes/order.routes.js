const express = require('express');
const orderController = require('../controllers/order.controller');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  createOrderSchema,
  updateOrderSchema,
  cancelOrderSchema,
} = require('../validators/order.validator');

const router = express.Router();

router.use(authenticate);

router.get('/export', orderController.exportOrdersExcel);

router.get('/', orderController.listOrders);
router.get('/:id/pdf', orderController.downloadOrderPdf);
router.get('/:id', orderController.getOrder);
router.post('/', validate(createOrderSchema), orderController.createOrder);
router.put('/:id', validate(updateOrderSchema), orderController.updateOrder);
router.post('/:id/confirm', orderController.confirmOrder);
router.post('/:id/cancel', validate(cancelOrderSchema), orderController.cancelOrder);

module.exports = router;
