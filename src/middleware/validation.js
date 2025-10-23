const Joi = require('@hapi/joi');

const registerValidation = (data) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    national_id: Joi.string().min(5).max(20).required(),
    phone: Joi.string().min(10).max(15).required(),
    email: Joi.string().email().optional(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('customer', 'attendant', 'admin').required()
  });

  return schema.validate(data);
};

const loginValidation = (data) => {
  const schema = Joi.object({
    phone: Joi.string().min(10).max(15).required(),
    password: Joi.string().required()
  });

  return schema.validate(data);
};

const topupValidation = (data) => {
  const schema = Joi.object({
    amount: Joi.number().min(10).max(100000).required(),
    phone: Joi.string().min(10).max(15).required()
  });

  return schema.validate(data);
};

const cardActivationValidation = (data) => {
  const schema = Joi.object({
    card_id: Joi.string().required(),
    pin: Joi.string().length(4).pattern(/^[0-9]+$/).required()
  });

  return schema.validate(data);
};

module.exports = {
  registerValidation,
  loginValidation,
  topupValidation,
  cardActivationValidation
};