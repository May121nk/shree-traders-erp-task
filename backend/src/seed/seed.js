const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const SalesOrder = require('../models/SalesOrder');
const Invoice = require('../models/Invoice');
const StockMovement = require('../models/StockMovement');
const Counter = require('../models/Counter');
const { ROLES } = require('../constants/erp');
const customerService = require('../services/customer.service');
const productService = require('../services/product.service');
const orderService = require('../services/order.service');
const invoiceService = require('../services/invoice.service');

const SAMPLE_CUSTOMERS = [
  {
    name: 'Narmada Hardware & Paints',
    phone: '9826011223',
    email: 'orders@narmadahardware.in',
    billingAddress: '18, Rajwada Main Road, Indore, Madhya Pradesh 452002',
    state: 'Madhya Pradesh',
    gstin: '23AADCN4512K1Z8',
  },
  {
    name: 'Malwa Electricals',
    phone: '9425077881',
    email: 'accounts@malwaelectricals.in',
    billingAddress: '74, MP Nagar Zone II, Bhopal, Madhya Pradesh 462011',
    state: 'Madhya Pradesh',
    gstin: '23BBFPM8834L1Z2',
  },
  {
    name: 'Pune Retail Mart',
    phone: '9822033445',
    email: 'purchase@puneretailmart.in',
    billingAddress: '205, Market Yard Road, Gultekdi, Pune, Maharashtra 411037',
    state: 'Maharashtra',
    gstin: '27AACCP6219H1Z4',
  },
  {
    name: 'Gurjar Industrial Supply',
    phone: '9825099114',
    email: 'buying@gurjarsupply.in',
    billingAddress: '11, Naroda GIDC Phase 2, Ahmedabad, Gujarat 382330',
    state: 'Gujarat',
    gstin: '24AADCG3095R1Z7',
  },
  {
    name: 'Vindhya Traders Jaipur',
    phone: '9414055667',
    email: 'vindhya.jaipur@gmail.com',
    billingAddress: '9, Johari Bazar Lane, Jaipur, Rajasthan 302003',
    state: 'Rajasthan',
    gstin: '08AAECV7741D1Z9',
  },
];

const SAMPLE_PRODUCTS = [
  {
    sku: 'ST-LED-009',
    name: 'LED Bulb 9W Cool White',
    unit: 'Pcs',
    sellingPrice: 85,
    gstRate: 12,
    openingStock: 250,
    reorderLevel: 50,
  },
  {
    sku: 'ST-WIR-015',
    name: 'Copper Wire Coil 1.5mm (90m)',
    unit: 'Box',
    sellingPrice: 1450,
    gstRate: 18,
    openingStock: 45,
    reorderLevel: 15,
  },
  {
    sku: 'ST-SWT-006',
    name: 'Modular Switch 6A White',
    unit: 'Pcs',
    sellingPrice: 48,
    gstRate: 18,
    openingStock: 400,
    reorderLevel: 80,
  },
  {
    sku: 'ST-PNT-020',
    name: 'Interior Emulsion Paint 20L',
    unit: 'Box',
    sellingPrice: 3250,
    gstRate: 28,
    openingStock: 22,
    reorderLevel: 10,
  },
  {
    sku: 'ST-FAN-120',
    name: 'Ceiling Fan 1200mm Ivory',
    unit: 'Pcs',
    sellingPrice: 1780,
    gstRate: 18,
    openingStock: 35,
    reorderLevel: 12,
  },
  {
    sku: 'ST-PIP-025',
    name: 'PVC Conduit Pipe 25mm',
    unit: 'Pcs',
    sellingPrice: 110,
    gstRate: 18,
    openingStock: 180,
    reorderLevel: 40,
  },
  {
    sku: 'ST-NLS-001',
    name: 'Galvanised Wire Nails 2 inch',
    unit: 'Kg',
    sellingPrice: 92,
    gstRate: 5,
    openingStock: 14,
    reorderLevel: 25,
  },
  {
    sku: 'ST-TAP-018',
    name: 'Insulation Tape Pack (10 Rolls)',
    unit: 'Box',
    sellingPrice: 140,
    gstRate: 18,
    openingStock: 18,
    reorderLevel: 20,
  },
  {
    sku: 'ST-MCB-032',
    name: 'Single Pole MCB 32A',
    unit: 'Pcs',
    sellingPrice: 215,
    gstRate: 18,
    openingStock: 60,
    reorderLevel: 20,
  },
  {
    sku: 'ST-JUT-005',
    name: 'Cotton Twine Bundle (Unbleached)',
    unit: 'Kg',
    sellingPrice: 165,
    gstRate: 0,
    openingStock: 30,
    reorderLevel: 15,
  },
];

async function seed() {
  await connectDB();

  console.log('Clearing existing ERP collections...');
  await Promise.all([
    Invoice.deleteMany({}),
    SalesOrder.deleteMany({}),
    StockMovement.deleteMany({}),
    Product.deleteMany({}),
    Customer.deleteMany({}),
    Counter.deleteMany({}),
    User.deleteMany({}),
  ]);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@shreetraders.in';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const salesEmail = process.env.SEED_SALES_EMAIL || 'sales@shreetraders.in';
  const salesPassword = process.env.SEED_SALES_PASSWORD || 'Sales@123';

  console.log('Creating Admin and Sales users...');
  const adminUser = await User.create({
    name: 'Rajesh Sharma',
    email: adminEmail,
    password: adminPassword,
    role: ROLES.ADMIN,
  });

  const salesUser = await User.create({
    name: 'Priya Verma',
    email: salesEmail,
    password: salesPassword,
    role: ROLES.SALES,
  });

  console.log('Creating 5 customers...');
  const customers = [];
  for (const data of SAMPLE_CUSTOMERS) {
    customers.push(await customerService.createCustomer(data, adminUser._id));
  }

  console.log('Creating 10 products with opening stock ledger entries...');
  const products = [];
  for (const data of SAMPLE_PRODUCTS) {
    products.push(await productService.createProduct(data, adminUser._id));
  }

  console.log('Creating sample orders and invoice...');

  const order1 = await orderService.createOrder(
    {
      customer: customers[0]._id.toString(),
      orderDate: new Date(),
      items: [
        { product: products[0]._id.toString(), quantity: 40, rate: products[0].sellingPrice },
        { product: products[1]._id.toString(), quantity: 10, rate: products[1].sellingPrice },
        { product: products[4]._id.toString(), quantity: 8, rate: products[4].sellingPrice },
      ],
      notes: 'Deliver via Indore local tempo before 5 PM.',
    },
    salesUser
  );
  await orderService.confirmOrder(order1._id, salesUser);
  const invoice1 = await invoiceService.generateInvoiceForOrder(order1._id, adminUser);

  const order2 = await orderService.createOrder(
    {
      customer: customers[2]._id.toString(),
      orderDate: new Date(),
      items: [
        { product: products[3]._id.toString(), quantity: 14, rate: products[3].sellingPrice },
        { product: products[2]._id.toString(), quantity: 120, rate: products[2].sellingPrice },
        { product: products[8]._id.toString(), quantity: 25, rate: products[8].sellingPrice },
      ],
      notes: 'Inter-state dispatch through VRL Logistics.',
    },
    salesUser
  );
  await orderService.confirmOrder(order2._id, salesUser);

  const order3 = await orderService.createOrder(
    {
      customer: customers[3]._id.toString(),
      orderDate: new Date(),
      items: [
        { product: products[5]._id.toString(), quantity: 30, rate: products[5].sellingPrice },
        { product: products[9]._id.toString(), quantity: 10, rate: products[9].sellingPrice },
      ],
      notes: 'Awaiting buyer confirmation on transport charges.',
    },
    salesUser
  );

  console.log('\nSeed completed successfully!');
  console.log('-------------------------------------------');
  console.log(`Admin login : ${adminEmail} / ${adminPassword}`);
  console.log(`Sales login : ${salesEmail} / ${salesPassword}`);
  console.log(`Customers   : ${customers.length}`);
  console.log(`Products    : ${products.length}`);
  console.log(`Orders      : 3 (${order1.orderNumber} [invoiced], ${order2.orderNumber} [confirmed], ${order3.orderNumber} [draft])`);
  console.log(`Invoices    : 1 (${invoice1.invoiceNumber})`);
  console.log('-------------------------------------------');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
