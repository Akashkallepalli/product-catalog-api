const {
  validateProduct,
  validateProductUpdate,
  validatePagination,
} = require('../../src/utils/validators');

describe('Validation Tests', () => {
  describe('Product Validation', () => {
    it('should validate a correct product', () => {
      const validProduct = {
        name: 'Test Product',
        description: 'Test Description',
        price: 99.99,
        category: 'Test Category',
        sku: 'TEST001',
        stock: 10,
      };

      const { error } = validateProduct(validProduct);
      expect(error).toBeUndefined();
    });

    it('should reject product without name', () => {
      const invalidProduct = {
        description: 'Test Description',
        price: 99.99,
        category: 'Test Category',
        sku: 'TEST001',
        stock: 10,
      };

      const { error } = validateProduct(invalidProduct);
      expect(error).toBeDefined();
    });

    it('should reject product with negative price', () => {
      const invalidProduct = {
        name: 'Test Product',
        price: -10,
        category: 'Test',
        sku: 'TEST001',
        stock: 10,
      };

      const { error } = validateProduct(invalidProduct);
      expect(error).toBeDefined();
    });

    it('should reject product with negative stock', () => {
      const invalidProduct = {
        name: 'Test Product',
        price: 99.99,
        category: 'Test',
        sku: 'TEST001',
        stock: -5,
      };

      const { error } = validateProduct(invalidProduct);
      expect(error).toBeDefined();
    });
  });

  describe('Product Update Validation', () => {
    it('should validate partial product update', () => {
      const updateData = {
        price: 79.99,
        stock: 20,
      };

      const { error } = validateProductUpdate(updateData);
      expect(error).toBeUndefined();
    });

    it('should reject empty update', () => {
      const { error } = validateProductUpdate({});
      expect(error).toBeDefined();
    });
  });

  describe('Pagination Validation', () => {
    it('should validate correct pagination params', () => {
      const { value, error } = validatePagination({
        page: 1,
        limit: 10,
      });

      expect(error).toBeUndefined();
      expect(value.page).toBe(1);
      expect(value.limit).toBe(10);
    });

    it('should use defaults for missing params', () => {
      const { value } = validatePagination({});

      expect(value.page).toBe(1);
      expect(value.limit).toBe(10);
    });

    it('should reject negative page', () => {
      const { error } = validatePagination({
        page: 0,
      });

      expect(error).toBeDefined();
    });
  });
});
