const express = require('express');
const invoiceController = require('../controllers/invoice.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', invoiceController.listInvoices);
router.post('/from-order/:orderId', invoiceController.generateInvoice);
router.get('/:id/pdf', invoiceController.downloadInvoicePdf);
router.get('/:id', invoiceController.getInvoice);

module.exports = router;
