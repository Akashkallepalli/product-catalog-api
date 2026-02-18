const Product = require('../models/Product');
const cacheService = require('./cacheService');
const logger = require('../utils/logger');

class ProductService {
  async createProduct(productData) {
    try {
      const product = new Product(productData);
      await product.save();

      // Invalidate list cache
      await cacheService.deletePattern('products:all:*');

      logger.info(`Product created: ${product._id}`);
      return product;
    } catch (error) {
      logger.error('Product creation error:', error);
      throw error;
    }
  }

  async getProductById(id) {
    try {
      const cacheKey = cacheService.generateKey('products:id', { id });
      
      // Check cache first
      let product = await cacheService.get(cacheKey);
      if (product) {
        return product;
      }

      // Fetch from database
      product = await Product.findById(id);
      if (!product) {
        return null;
      }

      // Cache the result
      await cacheService.set(cacheKey, product.toJSON());
      logger.debug(`Product fetched from DB: ${id}`);

      return product;
    } catch (error) {
      logger.error('Get product error:', error);
      throw error;
    }
  }

  async getAllProducts(page = 1, limit = 10) {
    try {
      const cacheKey = cacheService.generateKey('products:all', { page, limit });

      // Check cache first
      let cached = await cacheService.get(cacheKey);
      if (cached) {
        return cached;
      }

      const skip = (page - 1) * limit;
      const [products, total] = await Promise.all([
        Product.find().skip(skip).limit(limit),
        Product.countDocuments(),
      ]);

      const result = {
        products: products.map((p) => p.toJSON()),
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };

      // Cache the result
      await cacheService.set(cacheKey, result);
      logger.debug(`Products fetched from DB: page=${page}, limit=${limit}`);

      return result;
    } catch (error) {
      logger.error('Get all products error:', error);
      throw error;
    }
  }

  async updateProduct(id, updateData) {
    try {
      const product = await Product.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!product) {
        return null;
      }

      // Invalidate cache
      const cacheKey = cacheService.generateKey('products:id', { id });
      await cacheService.delete(cacheKey);
      await cacheService.deletePattern('products:all:*');

      logger.info(`Product updated: ${id}`);
      return product;
    } catch (error) {
      logger.error('Product update error:', error);
      throw error;
    }
  }

  async deleteProduct(id) {
    try {
      const product = await Product.findByIdAndDelete(id);

      if (!product) {
        return null;
      }

      // Invalidate cache
      const cacheKey = cacheService.generateKey('products:id', { id });
      await cacheService.delete(cacheKey);
      await cacheService.deletePattern('products:all:*');

      logger.info(`Product deleted: ${id}`);
      return product;
    } catch (error) {
      logger.error('Product deletion error:', error);
      throw error;
    }
  }

  async searchProducts(filters = {}) {
    try {
      const query = {};

      if (filters.category) {
        query.category = new RegExp(filters.category, 'i');
      }

      if (filters.minPrice || filters.maxPrice) {
        query.price = {};
        if (filters.minPrice) query.price.$gte = filters.minPrice;
        if (filters.maxPrice) query.price.$lte = filters.maxPrice;
      }

      if (filters.inStock === true) {
        query.stock = { $gt: 0 };
      }

      const products = await Product.find(query).limit(50);
      return products.map((p) => p.toJSON());
    } catch (error) {
      logger.error('Product search error:', error);
      throw error;
    }
  }
}

module.exports = new ProductService();
