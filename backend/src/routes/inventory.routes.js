const express = require('express');
const inventoryController = require('../controllers/inventory.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/movements', inventoryController.listMovements);
router.get('/products/:productId/ledger/pdf', inventoryController.downloadProductLedgerPdf);
router.get('/products/:productId/ledger/export', inventoryController.exportProductLedgerExcel);
router.get('/products/:productId/ledger', inventoryController.getProductLedger);

module.exports = router;
