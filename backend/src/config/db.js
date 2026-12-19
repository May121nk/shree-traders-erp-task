const dns = require('dns');
const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDB() {
  mongoose.set('strictQuery', true);
  let conn;
  try {
    conn = await mongoose.connect(env.mongoUri);
  } catch (err) {
    // Fallback to public DNS when local ISP blocks MongoDB SRV lookups
    if (err.code === 'ECONNREFUSED' && err.syscall === 'querySrv') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      conn = await mongoose.connect(env.mongoUri);
    } else {
      throw err;
    }
  }
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
