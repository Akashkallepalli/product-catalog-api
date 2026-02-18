const Joi = require('joi');

const productSchema = Joi.object({
  name: Joi.string().required().trim().min(1).max(255),
  description: Joi.string().trim().max(1000).allow(''),
  price: Joi.number().required().min(0).max(999999),
  category: Joi.string().required().trim().min(1).max(100),
  sku: Joi.string().required().trim().min(1).max(100).uppercase(),
  stock: Joi.number().required().min(0).max(999999).integer(),
});

const productUpdateSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255),
  description: Joi.string().trim().max(1000).allow(''),
  price: Joi.number().min(0).max(999999),
  category: Joi.string().trim().min(1).max(100),
  sku: Joi.string().trim().min(1).max(100).uppercase(),
  stock: Joi.number().min(0).max(999999).integer(),
}).min(1);

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const validateProduct = (data) => {
  return productSchema.validate(data, { abortEarly: false });
};

const validateProductUpdate = (data) => {
  return productUpdateSchema.validate(data, { abortEarly: false });
};

const validatePagination = (data) => {
  return paginationSchema.validate(data);
};

module.exports = {
  validateProduct,
  validateProductUpdate,
  validatePagination,
};
