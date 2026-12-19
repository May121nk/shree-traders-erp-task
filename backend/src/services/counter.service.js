const Counter = require('../models/Counter');

async function getNextSequence(counterKey) {
  const doc = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return doc.seq;
}

async function generateOrderNumber(date = new Date()) {
  const year = new Date(date).getFullYear();
  const seq = await getNextSequence(`SO-${year}`);
  return `SO-${year}-${String(seq).padStart(4, '0')}`;
}

async function generateInvoiceNumber(date = new Date()) {
  const year = new Date(date).getFullYear();
  const seq = await getNextSequence(`INV-${year}`);
  return `INV-${year}-${String(seq).padStart(4, '0')}`;
}

module.exports = {
  getNextSequence,
  generateOrderNumber,
  generateInvoiceNumber,
};
