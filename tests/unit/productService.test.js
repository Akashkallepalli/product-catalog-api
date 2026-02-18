const productService = require('../../src/services/productService');
const cacheService = require('../../src/services/cacheService');
const Product = require('../../src/models/Product');

jest.mock('../../src/models/Product');
jest.mock('../../src/services/cacheService');

describe('Product Service Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Create Product', () => {
    it('should create a product and invalidate cache', async () => {
      const mockProduct = {
        _id: '123',
        name: 'Test Product',
        price: 99.99,
        save: jest.fn().mockResolvedValue(true),
        toJSON: jest.fn().mockReturnValue({
          _id: '123',
          name: 'Test Product',
          price: 99.99,
        }),
      };

      Product.mockImplementation(() => mockProduct);
      cacheService.deletePattern.mockResolvedValue(1);

      const result = await productService.createProduct({
        name: 'Test Product',
        price: 99.99,
        category: 'Test',
        sku: 'TEST001',
        stock: 10,
      });

      expect(mockProduct.save).toHaveBeenCalled();
      expect(cacheService.deletePattern).toHaveBeenCalledWith('products:all:*');
    });
  });

  describe('Get Product By ID', () => {
    it('should return cached product', async () => {
      const cachedProduct = { _id: '123', name: 'Test Product' };
      cacheService.get.mockResolvedValue(cachedProduct);

      const result = await productService.getProductById('123');

      expect(result).toEqual(cachedProduct);
      expect(cacheService.get).toHaveBeenCalled();
    });

    it('should fetch from DB if not cached', async () => {
      const mockProduct = {
        _id: '123',
        name: 'Test Product',
        toJSON: jest.fn().mockReturnValue({ _id: '123', name: 'Test Product' }),
      };

      cacheService.get.mockResolvedValue(null);
      Product.findById.mockResolvedValue(mockProduct);
      cacheService.set.mockResolvedValue(true);

      const result = await productService.getProductById('123');

      expect(cacheService.get).toHaveBeenCalled();
      expect(Product.findById).toHaveBeenCalledWith('123');
      expect(cacheService.set).toHaveBeenCalled();
    });
  });

  describe('Delete Product', () => {
    it('should delete product and invalidate cache', async () => {
      const mockProduct = { _id: '123', name: 'Test Product' };

      Product.findByIdAndDelete.mockResolvedValue(mockProduct);
      cacheService.delete.mockResolvedValue(true);
      cacheService.deletePattern.mockResolvedValue(1);

      const result = await productService.deleteProduct('123');

      expect(Product.findByIdAndDelete).toHaveBeenCalledWith('123');
      expect(cacheService.delete).toHaveBeenCalled();
      expect(cacheService.deletePattern).toHaveBeenCalled();
    });
  });
});
