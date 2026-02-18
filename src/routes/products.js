const express = require('express');
const {
  asyncHandler,
  errorHandler,
} = require('../middlewares/errorHandler');
const { validatePaginationMiddleware } = require('../middlewares/validation');
const { cacheMiddleware } = require('../middlewares/cache');
const rateLimiterMiddleware = require('../middlewares/rateLimiter');
const productService = require('../services/productService');
const cacheService = require('../services/cacheService');
const {
  validateProduct,
  validateProductUpdate,
} = require('../utils/validators');
const logger = require('../utils/logger');

const router = express.Router();

// Apply rate limiting to all product routes
router.use(rateLimiterMiddleware);

// POST /api/products - Create a new product
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { error, value } = validateProduct(req.body);

    if (error) {
      logger.warn('Product validation failed:', error.details);
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.details.map((d) => d.message),
      });
    }

    const product = await productService.createProduct(value);

    res.status(201).json({
      success: true,
      data: product,
    });
  })
);

// GET /api/products - Get all products (paginated)
router.get(
  '/',
  validatePaginationMiddleware,
  cacheMiddleware((req) =>
    cacheService.generateKey('products:list', {
      page: req.query.page,
      limit: req.query.limit,
    })
  ),
  asyncHandler(async (req, res) => {
    const { page, limit } = req.query;
    const result = await productService.getAllProducts(page, limit);

    res.json({
      success: true,
      data: result,
    });
  })
);

// GET /api/products/:id - Get single product
router.get(
  '/:id',
  cacheMiddleware((req) =>
    cacheService.generateKey('products:detail', { id: req.params.id })
  ),
  asyncHandler(async (req, res) => {
    const product = await productService.getProductById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  })
);

// PUT /api/products/:id - Update product
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const { error, value } = validateProductUpdate(req.body);

    if (error) {
      logger.warn('Product update validation failed:', error.details);
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.details.map((d) => d.message),
      });
    }

    const product = await productService.updateProduct(req.params.id, value);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  })
);

// DELETE /api/products/:id - Delete product
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await productService.deleteProduct(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Product not found',
      });
    }

    res.status(204).send();
  })
);

module.exports = router;
