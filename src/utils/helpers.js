const moment = require('moment');
const bcrypt = require('bcryptjs');

exports.formatPhoneNumber = (phone) => {
  if (!phone) return null;
  
  // Remove any non-digit characters
  let cleaned = phone.replace(/\D/g, '');
  
  // Kenyan phone number formatting
  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.substring(1);
  } else if (cleaned.startsWith('+254')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('254')) {
    // Already in correct format
  } else {
    // Assume it's already in international format
    cleaned = '254' + cleaned;
  }
  
  return cleaned;
};

/**
 * Hash a PIN for secure storage
 */
exports.hashPin = async (pin) => {
  const saltRounds = 10;
  return await bcrypt.hash(pin, saltRounds);
};

/**
 * Verify a PIN against the stored hash
 */
exports.verifyPin = async (pin, pinHash) => {
  if (!pin || !pinHash) return false;
  return await bcrypt.compare(pin, pinHash);
};

exports.generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `TX${timestamp}${random}`.toUpperCase();
};

exports.formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES'
  }).format(amount);
};

exports.calculateAmount = (litres, pricePerLitre) => {
  return parseFloat((litres * pricePerLitre).toFixed(2));
};

exports.validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

exports.getDateRange = (period) => {
  const now = moment();
  
  switch (period) {
    case 'today':
      return {
        start: now.startOf('day').toISOString(),
        end: now.endOf('day').toISOString()
      };
    case 'week':
      return {
        start: now.startOf('week').toISOString(),
        end: now.endOf('week').toISOString()
      };
    case 'month':
      return {
        start: now.startOf('month').toISOString(),
        end: now.endOf('month').toISOString()
      };
    case 'year':
      return {
        start: now.startOf('year').toISOString(),
        end: now.endOf('year').toISOString()
      };
    default:
      return {
        start: now.startOf('day').toISOString(),
        end: now.endOf('day').toISOString()
      };
  }
};

exports.sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

exports.retryOperation = async (operation, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await this.sleep(delay * Math.pow(2, i)); // Exponential backoff
    }
  }
};

/**
 * Validate PIN format (4 digits)
 */
exports.validatePIN = (pin) => {
  return /^\d{4}$/.test(pin);
};

/**
 * Generate a random 4-digit PIN for card activation
 */
exports.generateRandomPIN = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

/**
 * Mask sensitive information for logging
 */
exports.maskSensitiveInfo = (data) => {
  if (typeof data !== 'string') return data;
  
  // Mask phone numbers
  data = data.replace(/(\d{3})\d{4}(\d{3})/g, '$1****$2');
  
  // Mask PINs
  data = data.replace(/(pin[=:]?\s*)(\d{4})/gi, '$1****');
  
  return data;
};