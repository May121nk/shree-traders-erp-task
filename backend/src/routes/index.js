const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const customerRoutes = require('./customer.routes');
const productRoutes = require('./product.routes');
const orderRoutes = require('./order.routes');
const inventoryRoutes = require('./inventory.routes');
const invoiceRoutes = require('./invoice.routes');
const dashboardRoutes = require('./dashboard.routes');
const { INDIAN_STATES } = require('../constants/indianStates');
const { env } = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return sendSuccess(res, {
    statusCode: dbReady ? 200 : 503,
    message: dbReady
      ? 'Shree Traders Mini ERP API is running'
      : 'API is running, database disconnected',
    data: {
      status: dbReady ? 'ok' : 'degraded',
      database: dbReady ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/meta/config', (_req, res) => {
  return sendSuccess(res, {
    message: 'ERP config fetched',
    data: {
      seller: {
        name: env.seller.name,
        state: env.seller.state,
        stateCode: env.seller.stateCode,
        gstin: env.seller.gstin,
      },
      states: INDIAN_STATES,
    },
  });
});

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
