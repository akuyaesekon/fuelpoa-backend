const africastalkingService = require('../services/africastalkingService');

class AfricasTalkingController {
  /**
   * Handle USSD callback from Africa's Talking
   */
  async handleUSSDCallback(req, res) {
    try {
      const {
        phoneNumber,
        sessionId,
        serviceCode,
        text
      } = req.body;

      console.log('Africa\'s Talking USSD Callback:', {
        phoneNumber,
        sessionId,
        serviceCode,
        text
      });

      // Validate required parameters
      if (!phoneNumber || !sessionId || !serviceCode) {
        return res.status(400).send('Missing required parameters');
      }

      // Process USSD session using the service
      const ussdResponse = await africastalkingService.handleUSSDSession(
        phoneNumber,
        sessionId,
        serviceCode,
        text
      );

      // Send response back to Africa's Talking
      res.set('Content-Type', 'text/plain');
      res.send(ussdResponse);

    } catch (error) {
      console.error('Africa\'s Talking USSD Callback Error:', error);
      
      // Send user-friendly error message
      res.set('Content-Type', 'text/plain');
      res.send('END Sorry, a system error occurred. Please try again later.');
    }
  }

  /**
   * Handle SMS delivery reports from Africa's Talking
   */
  async handleSMSDeliveryReport(req, res) {
    try {
      const deliveryReport = req.body;
      
      console.log('SMS Delivery Report:', deliveryReport);

      // Process delivery report if needed
      // You can update message status in your database here

      res.status(200).json({ success: true, message: 'Delivery report received' });

    } catch (error) {
      console.error('SMS Delivery Report Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Handle incoming SMS from Africa's Talking
   */
  async handleIncomingSMS(req, res) {
    try {
      const { from, to, text, date, id } = req.body;

      console.log('Incoming SMS:', { from, to, text, date, id });

      // Process incoming SMS if needed
      // You can implement auto-reply or other SMS-based features here

      res.status(200).json({ success: true, message: 'SMS received' });

    } catch (error) {
      console.error('Incoming SMS Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Test USSD endpoint (for development)
   */
  async testUSSD(req, res) {
    try {
      const { phoneNumber, text } = req.body;

      if (!phoneNumber) {
        return res.status(400).json({
          success: false,
          message: 'Phone number is required'
        });
      }

      const ussdResponse = await africastalkingService.handleUSSDSession(
        phoneNumber,
        'test-session-' + Date.now(),
        process.env.USSD_SERVICE_CODE || '*384*81201#',
        text || ''
      );

      res.json({
        success: true,
        response: ussdResponse,
        formatted: {
          message: ussdResponse.replace(/^(CON|END)\s/, ''),
          isTerminal: ussdResponse.startsWith('END')
        }
      });

    } catch (error) {
      console.error('USSD Test Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Send SMS via Africa's Talking
   */
  async sendSMS(req, res) {
    try {
      const { to, message } = req.body;

      if (!to || !message) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: to, message'
        });
      }

      const result = await africastalkingService.sendSMS(to, message);

      res.json({
        success: result.success,
        data: result
      });

    } catch (error) {
      console.error('Send SMS Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Get Africa's Talking service status
   */
  async getServiceStatus(req, res) {
    try {
      const status = {
        enabled: !!(process.env.AFRICASTALKING_API_KEY && process.env.AFRICASTALKING_USERNAME),
        environment: process.env.AFRICASTALKING_ENVIRONMENT || 'sandbox',
        username: process.env.AFRICASTALKING_USERNAME,
        shortcode: process.env.AFRICASTALKING_SHORTCODE,
        ussdServiceCode: process.env.USSD_SERVICE_CODE || '*384*81201#',
        service: 'AfricasTalkingService'
      };

      res.json({
        success: true,
        data: status
      });

    } catch (error) {
      console.error('Service Status Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Debug user endpoint (for development)
   */
  async debugUser(req, res) {
    try {
      const { phone } = req.body;
      
      if (!phone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number is required'
        });
      }

      const { query } = require('../config/database');
      const result = await query(
        'SELECT id, name, phone, pin, password_hash, national_id, role, is_active, created_at FROM users WHERE phone = $1',
        [phone]
      );
      
      res.json({
        success: true,
        user: result.rows[0],
        hasPin: !!result.rows[0]?.pin,
        hasPasswordHash: !!result.rows[0]?.password_hash
      });
    } catch (error) {
      console.error('Debug User Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Check wallet balance (for development)
   */
  async checkWallet(req, res) {
    try {
      const { userId, phone } = req.body;
      
      if (!userId && !phone) {
        return res.status(400).json({
          success: false,
          message: 'Either userId or phone is required'
        });
      }

      const Wallet = require('../models/Wallet');
      let wallet;

      if (userId) {
        wallet = await Wallet.findByUserId(userId);
      } else {
        // Get user by phone first, then wallet
        const { query } = require('../config/database');
        const userResult = await query(
          'SELECT id FROM users WHERE phone = $1',
          [phone]
        );
        
        if (!userResult.rows[0]) {
          return res.status(404).json({
            success: false,
            message: 'User not found'
          });
        }
        
        wallet = await Wallet.findByUserId(userResult.rows[0].id);
      }
      
      res.json({
        success: true,
        wallet: wallet
      });
    } catch (error) {
      console.error('Check Wallet Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Create test card (for development)
   */
  async createTestCard(req, res) {
    try {
      const { cardId, customerId, customerPhone } = req.body;
      
      if (!cardId) {
        return res.status(400).json({
          success: false,
          message: 'Card ID is required'
        });
      }

      const { query } = require('../config/database');
      
      let finalCustomerId = customerId;
      
      // If customerPhone is provided, get the user ID
      if (customerPhone && !customerId) {
        const userResult = await query(
          'SELECT id FROM users WHERE phone = $1',
          [customerPhone]
        );
        
        if (userResult.rows[0]) {
          finalCustomerId = userResult.rows[0].id;
        }
      }

      // Create a test card
      const result = await query(
        `INSERT INTO cards (card_id, pin_hash, customer_id, status, fuel_limit) 
         VALUES ($1, $2, $3, 'active', 10000) 
         RETURNING card_id, status, customer_id, fuel_limit`,
        [cardId, '0000', finalCustomerId]
      );

      res.json({
        success: true,
        card: result.rows[0]
      });
    } catch (error) {
      console.error('Create Test Card Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Create test user (for development)
   */
  async createTestUser(req, res) {
    try {
      const { phone, name, nationalId, pin } = req.body;
      
      if (!phone || !name || !nationalId || !pin) {
        return res.status(400).json({
          success: false,
          message: 'Phone, name, nationalId, and pin are required'
        });
      }

      const { query } = require('../config/database');
      
      // Check if user already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE phone = $1 OR national_id = $2',
        [phone, nationalId]
      );

      if (existingUser.rows[0]) {
        return res.status(400).json({
          success: false,
          message: 'User with this phone or national ID already exists'
        });
      }

      // Create test user with plain PIN
      const userResult = await query(
        `INSERT INTO users (name, national_id, phone, pin, role) 
         VALUES ($1, $2, $3, $4, 'customer') 
         RETURNING id, name, phone, pin, national_id`,
        [name, nationalId, phone, pin]
      );

      // Create wallet for user
      await query(
        'INSERT INTO wallets (user_id, balance, loyalty_points) VALUES ($1, 10000, 50)',
        [userResult.rows[0].id]
      );

      res.json({
        success: true,
        user: userResult.rows[0],
        wallet: { balance: 10000, loyalty_points: 50 }
      });
    } catch (error) {
      console.error('Create Test User Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * List all users (for development)
   */
  async listUsers(req, res) {
    try {
      const { query } = require('../config/database');
      const result = await query(
        'SELECT id, name, phone, pin, national_id, role, is_active, created_at FROM users ORDER BY created_at DESC'
      );
      
      res.json({
        success: true,
        users: result.rows
      });
    } catch (error) {
      console.error('List Users Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * List all cards (for development)
   */
  async listCards(req, res) {
    try {
      const { query } = require('../config/database');
      const result = await query(
        `SELECT c.id, c.card_id, c.customer_id, c.status, c.pin_hash, c.fuel_limit, c.created_at, 
                u.name as customer_name, u.phone as customer_phone
         FROM cards c 
         LEFT JOIN users u ON c.customer_id = u.id 
         ORDER BY c.created_at DESC`
      );
      
      res.json({
        success: true,
        cards: result.rows
      });
    } catch (error) {
      console.error('List Cards Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Reset test data (for development)
   */
  async resetTestData(req, res) {
    try {
      const { query } = require('../config/database');
      
      // Delete test data (be careful with this in production!)
      await query('DELETE FROM fuel_transactions WHERE user_id IN (SELECT id FROM users WHERE phone LIKE \'%test%\')');
      await query('DELETE FROM wallets WHERE user_id IN (SELECT id FROM users WHERE phone LIKE \'%test%\')');
      await query('DELETE FROM cards WHERE card_id LIKE \'%TEST%\'');
      await query('DELETE FROM users WHERE phone LIKE \'%test%\'');
      
      res.json({
        success: true,
        message: 'Test data reset successfully'
      });
    } catch (error) {
      console.error('Reset Test Data Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Simulate USSD flow (for development and testing)
   */
  async simulateUSSD(req, res) {
    try {
      const { phoneNumber, steps } = req.body;
      
      if (!phoneNumber || !steps || !Array.isArray(steps)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number and steps array are required'
        });
      }

      let currentText = '';
      const responses = [];

      for (const step of steps) {
        currentText = currentText ? `${currentText}*${step}` : step;
        
        const response = await africastalkingService.handleUSSDSession(
          phoneNumber,
          'simulation-session-' + Date.now(),
          process.env.USSD_SERVICE_CODE || '*384*81201#',
          currentText
        );

        responses.push({
          input: step,
          fullText: currentText,
          response: response,
          isTerminal: response.startsWith('END')
        });

        // Stop if we reach a terminal response
        if (response.startsWith('END')) {
          break;
        }
      }

      res.json({
        success: true,
        simulation: {
          phoneNumber,
          totalSteps: steps.length,
          responses
        }
      });

    } catch (error) {
      console.error('Simulate USSD Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new AfricasTalkingController();