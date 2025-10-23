const africastalking = require('africastalking');

const africastalkingConfig = {
  // Sandbox credentials for development
  apiKey: process.env.AFRICASTALKING_API_KEY || 'your_sandbox_api_key',
  username: process.env.AFRICASTALKING_USERNAME || 'sandbox',
  
  // Production credentials (when ready)
  // apiKey: process.env.AFRICASTALKING_API_KEY,
  // username: process.env.AFRICASTALKING_USERNAME,
};

// Initialize Africa's Talking
const at = africastalking(africastalkingConfig);

// USSD service
const ussdService = at.USSD;
// SMS service for notifications
const smsService = at.SMS;

module.exports = {
  africastalkingConfig,
  ussdService,
  smsService,
  at
};