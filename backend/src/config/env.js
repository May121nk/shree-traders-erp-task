const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shree_traders_erp',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev_only_insecure_secret_change_me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  seller: {
    name: process.env.SELLER_NAME || 'Shree Traders',
    address:
      process.env.SELLER_ADDRESS ||
      '42, New Lohamandi, Transport Nagar, Indore, Madhya Pradesh 452001',
    state: process.env.SELLER_STATE || 'Madhya Pradesh',
    stateCode: process.env.SELLER_STATE_CODE || '23',
    gstin: process.env.SELLER_GSTIN || '23AABCS1429B1Z5',
    phone: process.env.SELLER_PHONE || '+91 98260 44120',
    email: process.env.SELLER_EMAIL || 'billing@shreetraders.in',
  },
};

function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGO_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { env, validateEnv };
