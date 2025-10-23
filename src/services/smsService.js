const { smsService } = require('../config/africastalking');
const { formatPhoneNumber } = require('../utils/helpers');

class SMSService {
  constructor() {
    this.enabled = !!(process.env.AFRICASTALKING_API_KEY && process.env.AFRICASTALKING_USERNAME);
    
    if (this.enabled) {
      console.log('SMS Service: Africa\'s Talking initialized');
    } else {
      console.log('SMS Service: Africa\'s Talking not configured, running in simulation mode');
    }
  }

  async sendSMS(to, message) {
    try {
      const formattedTo = formatPhoneNumber(to);
      
      // In development or sandbox, log instead of sending actual SMS
      if (process.env.NODE_ENV === 'development' || process.env.AFRICASTALKING_ENVIRONMENT === 'sandbox') {
        console.log(`SMS Simulation to ${formattedTo}: ${message}`);
        return { success: true, simulated: true };
      }

      if (!this.enabled) {
        console.log(`SMS would be sent to ${formattedTo}: ${message}`);
        return { success: true, simulated: true };
      }

      const options = {
        to: [formattedTo],
        message: message,
        from: process.env.AFRICASTALKING_SHORTCODE || 'FuelPoa'
      };

      const response = await smsService.send(options);
      console.log('SMS sent via Africa\'s Talking:', response);
      return { success: true, response };

    } catch (error) {
      console.error('Error sending SMS via Africa\'s Talking:', error);
      return { success: false, error: error.message };
    }
  }

  // Keep the existing methods...
  async sendTopupConfirmation(phone, amount, newBalance) {
    const message = `FuelPoa: KES ${amount} top-up successful. New balance: KES ${newBalance}. Thank you!`;
    return await this.sendSMS(phone, message);
  }

  async sendTransactionAlert(phone, amount, litres, station, balance) {
    const message = `FuelPoa: KES ${amount} for ${litres}L at ${station}. Balance: KES ${balance}. Thank you!`;
    return await this.sendSMS(phone, message);
  }

  async sendLoyaltyPointsAlert(phone, points, totalPoints) {
    const message = `FuelPoa: Congrats! You earned ${points} loyalty points. Total: ${totalPoints} points.`;
    return await this.sendSMS(phone, message);
  }

  // New method for bulk SMS
  async sendBulkSMS(recipients, message) {
    try {
      const formattedRecipients = recipients.map(phone => formatPhoneNumber(phone));
      
      if (process.env.NODE_ENV === 'development' || process.env.AFRICASTALKING_ENVIRONMENT === 'sandbox') {
        console.log(`Bulk SMS Simulation to ${formattedRecipients.length} recipients: ${message}`);
        return { success: true, simulated: true };
      }

      if (!this.enabled) {
        console.log(`Bulk SMS would be sent to ${formattedRecipients.length} recipients: ${message}`);
        return { success: true, simulated: true };
      }

      const options = {
        to: formattedRecipients,
        message: message,
        from: process.env.AFRICASTALKING_SHORTCODE || 'FuelPoa'
      };

      const response = await smsService.send(options);
      return { success: true, response };

    } catch (error) {
      console.error('Error sending bulk SMS:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new SMSService();