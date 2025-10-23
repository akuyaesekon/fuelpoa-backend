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

      // Process USSD session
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
      
      res.set('Content-Type', 'text/plain');
      res.send('END Sorry, service temporarily unavailable. Please try again later.');
    }
  }

  /**
   * Handle SMS delivery reports from Africa's Talking
   */
  async handleSMSDeliveryReport(req, res) {
    try {
      const deliveryReport = req.body;
      
      console.log('SMS Delivery Report:', deliveryReport);

      // Process delivery report (log it, update database, etc.)
      // This is useful for tracking SMS delivery status

      res.status(200).json({ success: true, message: 'Delivery report received' });

    } catch (error) {
      console.error('SMS Delivery Report Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Test USSD endpoint (for development)
   */
  async testUSSD(req, res) {
    try {
      const { phoneNumber, text } = req.body;

      const ussdResponse = await africastalkingService.handleUSSDSession(
        phoneNumber,
        'test-session-' + Date.now(),
        process.env.USSD_SERVICE_CODE,
        text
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
}

module.exports = new AfricasTalkingController();