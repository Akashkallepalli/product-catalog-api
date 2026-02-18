const Product = require('../models/Product');
const logger = require('../utils/logger');
const { connectDatabase, disconnectDatabase } = require('../config/database');

const sampleProducts = [
  {
    name: 'Wireless Bluetooth Headphones',
    description: 'High-quality wireless headphones with noise cancellation',
    price: 89.99,
    category: 'Electronics',
    sku: 'WBH-001',
    stock: 150,
  },
  {
    name: 'USB-C Fast Charger',
    description: '65W fast charging with multiple port support',
    price: 34.99,
    category: 'Accessories',
    sku: 'UFC-002',
    stock: 300,
  },
  {
    name: 'Mechanical Keyboard',
    description: 'RGB mechanical keyboard with cherry switches',
    price: 129.99,
    category: 'Electronics',
    sku: 'MK-003',
    stock: 75,
  },
  {
    name: 'Portable SSD 1TB',
    description: 'Fast portable SSD with 1TB storage capacity',
    price: 99.99,
    category: 'Storage',
    sku: 'PSSD-004',
    stock: 50,
  },
  {
    name: 'Webcam 4K',
    description: '4K resolution webcam with auto-focus',
    price: 119.99,
    category: 'Electronics',
    sku: 'WC4K-005',
    stock: 80,
  },
  {
    name: 'Phone Stand',
    description: 'Adjustable phone stand for desk',
    price: 15.99,
    category: 'Accessories',
    sku: 'PS-006',
    stock: 500,
  },
  {
    name: 'USB Hub 7-in-1',
    description: 'Multi-port USB hub with power delivery',
    price: 49.99,
    category: 'Accessories',
    sku: 'UH7-007',
    stock: 120,
  },
  {
    name: 'Laptop Stand',
    description: 'Ergonomic adjustable laptop stand',
    price: 39.99,
    category: 'Furniture',
    sku: 'LS-008',
    stock: 200,
  },
  {
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with precision tracking',
    price: 29.99,
    category: 'Electronics',
    sku: 'WM-009',
    stock: 250,
  },
  {
    name: 'Monitor Light Bar',
    description: 'LED monitor light bar to reduce eye strain',
    price: 69.99,
    category: 'Electronics',
    sku: 'MLB-010',
    stock: 100,
  },
];

const seedDatabase = async () => {
  try {
    const count = await Product.countDocuments();

    if (count === 0) {
      logger.info('Seeding database with sample products...');
      await Product.insertMany(sampleProducts);
      logger.info(`Successfully seeded ${sampleProducts.length} products`);
    } else {
      logger.info(`Database already has ${count} products, skipping seed`);
    }
  } catch (error) {
    logger.error('Seeding failed:', error);
    throw error;
  }
};

// CLI usage: npm run seed
if (require.main === module) {
  (async () => {
    try {
      await connectDatabase();
      await seedDatabase();
    } catch (err) {
      logger.error('CLI seeding failed:', err);
      process.exit(1);
    } finally {
      await disconnectDatabase();
      process.exit(0);
    }
  })();
}

module.exports = seedDatabase;
