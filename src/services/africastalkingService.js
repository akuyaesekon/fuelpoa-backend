const { ussdService, smsService } = require('../config/africastalking');
const Wallet = require('../models/Wallet');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const { query } = require('../config/database');
const { formatPhoneNumber } = require('../utils/helpers');

class AfricasTalkingService {
  constructor() {
    this.serviceCode = process.env.USSD_SERVICE_CODE || '*384*12345#';
  }

  /**
   * Format USSD response according to Africa's Talking specifications
   */
  formatUSSDResponse(message, isTerminal = false) {
    return isTerminal ? `END ${message}` : `CON ${message}`;
  }

  /**
   * Handle USSD session
   */
  async handleUSSDSession(phoneNumber, sessionId, serviceCode, text) {
    try {
      console.log(`USSD Session: ${sessionId}, Phone: ${phoneNumber}, Text: ${text}`);

      // Format phone number to E.164 format
      const formattedPhone = formatPhoneNumber(phoneNumber);
      
      // Split text into array of user inputs
      const textArray = text ? text.split('*') : [];
      const userInputs = textArray.filter(input => input.trim() !== '');
      
      console.log(`User inputs: ${userInputs.join(', ')}`);

      // Main USSD flow controller
      return await this.processUSSDInput(formattedPhone, sessionId, userInputs);

    } catch (error) {
      console.error('USSD Session Error:', error);
      return this.formatUSSDResponse('Sorry, an error occurred. Please try again.', true);
    }
  }

  /**
   * Process USSD input and return appropriate response
   */
  async processUSSDInput(phoneNumber, sessionId, userInputs) {
    const level = userInputs.length;

    // Main menu
    if (level === 0) {
      return this.showMainMenu();
    }

    const firstInput = userInputs[0];

    switch (firstInput) {
      case '1': // Check Balance
        return await this.handleBalanceCheck(phoneNumber, userInputs);
      
      case '2': // Activate Card
        return await this.handleCardActivation(phoneNumber, userInputs);
      
      case '3': // Fuel History
        return await this.handleFuelHistory(phoneNumber, userInputs);
      
      case '4': // Top-Up Wallet
        return await this.handleWalletTopup(phoneNumber, userInputs);
      
      case '5': // Card Details
        return await this.handleCardDetails(phoneNumber, userInputs);
      
      case '6': // Buy Fuel
        return await this.handleBuyFuel(phoneNumber, userInputs);
      
      case '7': // Loyalty Points
        return await this.handleLoyaltyPoints(phoneNumber, userInputs);
      
      default:
        return this.formatUSSDResponse('Invalid option. Please try again.', true);
    }
  }

  /**
   * Show main USSD menu
   */
  showMainMenu() {
    const menu = `Welcome to FuelPoa\n
1. Check Balance
2. Activate Card
3. Fuel History
4. Top-Up Wallet
5. Card Details
6. Buy Fuel
7. Loyalty Points

Enter your choice:`;

    return this.formatUSSDResponse(menu);
  }

  /**
   * Handle balance check
   */
  async handleBalanceCheck(phoneNumber, userInputs) {
    if (userInputs.length === 1) {
      return this.formatUSSDResponse('Enter your PIN to confirm:');
    }

    if (userInputs.length === 2) {
      const pin = userInputs[1];
      
      // Verify user and get balance
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return this.formatUSSDResponse('User not found. Please register first.', true);
      }

      const wallet = await Wallet.findByUserId(user.rows[0].id);
      
      if (!wallet) {
        return this.formatUSSDResponse('Wallet not found.', true);
      }

      return this.formatUSSDResponse(
        `Your FuelPoa Balance:\n\nWallet: KES ${wallet.balance || 0}\nLoyalty Points: ${wallet.loyalty_points || 0}\n\nThank you for using FuelPoa!`,
        true
      );
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle card activation
   */
  async handleCardActivation(phoneNumber, userInputs) {
    if (userInputs.length === 1) {
      return this.formatUSSDResponse('Enter your Card ID:');
    }

    if (userInputs.length === 2) {
      return this.formatUSSDResponse('Enter your 4-digit PIN:');
    }

    if (userInputs.length === 3) {
      const cardId = userInputs[1];
      const pin = userInputs[2];

      // Get user
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return this.formatUSSDResponse('User not found. Please register first.', true);
      }

      // Check if card exists
      const card = await Card.findByCardId(cardId);
      if (!card) {
        return this.formatUSSDResponse('Card not found. Please check Card ID.', true);
      }

      // Verify PIN
      const isPinValid = await Card.verifyPin(cardId, pin);
      if (!isPinValid) {
        return this.formatUSSDResponse('Invalid PIN. Please try again.', true);
      }

      // Check if card already assigned to another customer
      if (card.customer_id && card.customer_id !== user.rows[0].id) {
        return this.formatUSSDResponse('Card already assigned to another customer.', true);
      }

      // Activate card and assign to user
      await query(
        'UPDATE cards SET status = $1, customer_id = $2, activated_at = CURRENT_TIMESTAMP WHERE card_id = $3',
        ['active', user.rows[0].id, cardId]
      );

      return this.formatUSSDResponse('Card activated successfully!', true);
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle fuel history
   */
  async handleFuelHistory(phoneNumber, userInputs) {
    // Get user
    const user = await query(
      'SELECT id FROM users WHERE phone = $1',
      [phoneNumber]
    );

    if (!user.rows[0]) {
      return this.formatUSSDResponse('User not found. Please register first.', true);
    }

    // Get recent transactions
    const transactions = await query(
      `SELECT ft.amount, ft.litres, ft.created_at 
       FROM fuel_transactions ft 
       JOIN cards c ON ft.card_id = c.card_id 
       WHERE c.customer_id = $1 
       ORDER BY ft.created_at DESC 
       LIMIT 5`,
      [user.rows[0].id]
    );
    
    if (transactions.rows.length === 0) {
      return this.formatUSSDResponse('No fuel transactions found.', true);
    }

    let response = 'Recent Transactions:\n';
    transactions.rows.forEach((tx, index) => {
      const date = new Date(tx.created_at).toLocaleDateString();
      response += `${index + 1}. ${tx.litres}L - KES ${tx.amount} (${date})\n`;
    });

    response += '\n0. Back to Main Menu';

    if (userInputs.length === 1) {
      return this.formatUSSDResponse(response);
    }

    if (userInputs[1] === '0') {
      return this.showMainMenu();
    }

    return this.formatUSSDResponse(response);
  }

  /**
   * Handle wallet top-up - FIXED VERSION
   */
  async handleWalletTopup(phoneNumber, userInputs) {
    if (userInputs.length === 1) {
      return this.formatUSSDResponse('Enter amount to top-up (KES):');
    }

    if (userInputs.length === 2) {
      const amount = parseFloat(userInputs[1]);
      
      if (isNaN(amount) || amount < 10 || amount > 50000) {
        return this.formatUSSDResponse('Invalid amount. Minimum KES 10, Maximum KES 50,000.', true);
      }

      // Get user
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return this.formatUSSDResponse('User not found.', true);
      }

      try {
        // Update wallet balance
        const updatedWallet = await Wallet.updateBalance(user.rows[0].id, amount);
        
        if (!updatedWallet) {
          return this.formatUSSDResponse('Failed to update wallet. Please try again.', true);
        }

        // Get the updated wallet to confirm the new balance
        const wallet = await Wallet.findByUserId(user.rows[0].id);
        
        if (!wallet) {
          return this.formatUSSDResponse('Wallet not found after update.', true);
        }

        // Send confirmation SMS
        await this.sendSMS(
          phoneNumber,
          `FuelPoa: KES ${amount} top-up successful. New balance: KES ${wallet.balance}.`
        );

        return this.formatUSSDResponse(
          `Top-up of KES ${amount} successful!\nNew balance: KES ${wallet.balance}`,
          true
        );

      } catch (error) {
        console.error('Wallet top-up error:', error);
        return this.formatUSSDResponse('Transaction failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle card details
   */
  async handleCardDetails(phoneNumber, userInputs) {
    const user = await query(
      'SELECT id FROM users WHERE phone = $1',
      [phoneNumber]
    );

    if (!user.rows[0]) {
      return this.formatUSSDResponse('User not found. Please register first.', true);
    }

    const cards = await query(
      'SELECT card_id, status, fuel_limit FROM cards WHERE customer_id = $1',
      [user.rows[0].id]
    );

    if (cards.rows.length === 0) {
      return this.formatUSSDResponse('No cards found. Please activate a card first.', true);
    }

    let response = 'Your Cards:\n';
    cards.rows.forEach((card, index) => {
      response += `${index + 1}. ${card.card_id} - ${card.status}\n`;
      if (card.fuel_limit > 0) {
        response += `   Limit: KES ${card.fuel_limit}\n`;
      }
    });

    response += '\n0. Back to Main Menu';

    if (userInputs.length === 1) {
      return this.formatUSSDResponse(response);
    }

    if (userInputs[1] === '0') {
      return this.showMainMenu();
    }

    return this.formatUSSDResponse(response, true);
  }

  /**
   * Handle buy fuel flow
   */
  async handleBuyFuel(phoneNumber, userInputs) {
    if (userInputs.length === 1) {
      return this.formatUSSDResponse('Enter Card ID:');
    }

    if (userInputs.length === 2) {
      return this.formatUSSDResponse('Enter PIN:');
    }

    if (userInputs.length === 3) {
      return this.formatUSSDResponse('Enter litres:');
    }

    if (userInputs.length === 4) {
      const cardId = userInputs[1];
      const pin = userInputs[2];
      const litres = parseFloat(userInputs[3]);

      if (isNaN(litres) || litres <= 0 || litres > 500) {
        return this.formatUSSDResponse('Invalid litres. Must be between 0.1 and 500.', true);
      }

      // Verify card and PIN
      const card = await Card.findByCardId(cardId);
      if (!card) {
        return this.formatUSSDResponse('Card not found.', true);
      }

      const isPinValid = await Card.verifyPin(cardId, pin);
      if (!isPinValid) {
        return this.formatUSSDResponse('Invalid PIN.', true);
      }

      // Check if card is active and belongs to user
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0] || card.customer_id !== user.rows[0].id) {
        return this.formatUSSDResponse('Card not assigned to you.', true);
      }

      // Calculate amount (assuming fixed price for demo)
      const pricePerLitre = 150.50;
      const amount = parseFloat((litres * pricePerLitre).toFixed(2));

      // Check wallet balance
      const wallet = await Wallet.findByUserId(card.customer_id);
      if (!wallet || wallet.balance < amount) {
        return this.formatUSSDResponse(`Insufficient balance. Needed: KES ${amount}`, true);
      }

      // Check fuel limit if set
      if (card.fuel_limit > 0 && amount > card.fuel_limit) {
        return this.formatUSSDResponse(`Transaction exceeds card limit of KES ${card.fuel_limit}`, true);
      }

      // Process transaction
      await query('BEGIN');
      try {
        // Deduct from wallet
        await Wallet.updateBalance(card.customer_id, -amount);
        
        // Create transaction record
        await Transaction.createFuelTransaction({
          card_id: cardId,
          station_id: 1, // Default station for USSD
          attendant_id: null,
          litres: litres,
          price_per_litre: pricePerLitre,
          amount: amount
        });

        await query('COMMIT');

        // Get updated balance
        const updatedWallet = await Wallet.findByUserId(card.customer_id);

        // Send confirmation
        await this.sendSMS(
          phoneNumber,
          `FuelPoa: Purchase of ${litres}L for KES ${amount}. Balance: KES ${updatedWallet.balance}`
        );

        return this.formatUSSDResponse(
          `Fuel purchase successful!\n${litres}L for KES ${amount}\nNew balance: KES ${updatedWallet.balance}`,
          true
        );

      } catch (error) {
        await query('ROLLBACK');
        console.error('Buy Fuel Error:', error);
        return this.formatUSSDResponse('Transaction failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle loyalty points
   */
  async handleLoyaltyPoints(phoneNumber, userInputs) {
    const user = await query(
      'SELECT id FROM users WHERE phone = $1',
      [phoneNumber]
    );

    if (!user.rows[0]) {
      return this.formatUSSDResponse('User not found.', true);
    }

    const wallet = await Wallet.findByUserId(user.rows[0].id);
    
    if (!wallet) {
      return this.formatUSSDResponse('Wallet not found.', true);
    }

    const loyaltySummary = await query(
      `SELECT SUM(points_awarded) as total_points, MAX(cumulative_litres) as total_litres
       FROM loyalty_logs WHERE user_id = $1`,
      [user.rows[0].id]
    );

    const totalPoints = loyaltySummary.rows[0]?.total_points || 0;
    const totalLitres = loyaltySummary.rows[0]?.total_litres || 0;

    const response = `Loyalty Points Summary:
Total Points: ${totalPoints}
Available Points: ${wallet.loyalty_points}
Total Litres: ${totalLitres}L

1. Redeem Points
0. Back to Main Menu`;

    if (userInputs.length === 1) {
      return this.formatUSSDResponse(response);
    }

    if (userInputs[1] === '0') {
      return this.showMainMenu();
    }

    if (userInputs[1] === '1') {
      return this.formatUSSDResponse('Enter points to redeem:');
    }

    if (userInputs.length === 3 && userInputs[1] === '1') {
      const pointsToRedeem = parseInt(userInputs[2]);
      
      if (isNaN(pointsToRedeem) || pointsToRedeem <= 0) {
        return this.formatUSSDResponse('Invalid points amount.', true);
      }

      if (pointsToRedeem > wallet.loyalty_points) {
        return this.formatUSSDResponse('Insufficient points.', true);
      }

      // Redeem points (10 points = 1 KES)
      const monetaryValue = pointsToRedeem * 0.1;
      
      await query('BEGIN');
      try {
        // Deduct points and add to balance
        await query(
          'UPDATE wallets SET loyalty_points = loyalty_points - $1, balance = balance + $2 WHERE user_id = $3',
          [pointsToRedeem, monetaryValue, user.rows[0].id]
        );

        // Log redemption
        await query(
          'INSERT INTO loyalty_redemptions (user_id, points_redeemed, monetary_value) VALUES ($1, $2, $3)',
          [user.rows[0].id, pointsToRedeem, monetaryValue]
        );

        await query('COMMIT');

        const updatedWallet = await Wallet.findByUserId(user.rows[0].id);

        return this.formatUSSDResponse(
          `Points redeemed successfully!\nRedeemed: ${pointsToRedeem} points\nValue: KES ${monetaryValue}\nNew balance: KES ${updatedWallet.balance}`,
          true
        );

      } catch (error) {
        await query('ROLLBACK');
        console.error('Loyalty Redemption Error:', error);
        return this.formatUSSDResponse('Redemption failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid option.', true);
  }

  /**
   * Send SMS via Africa's Talking
   */
  async sendSMS(to, message) {
    try {
      const formattedTo = formatPhoneNumber(to);
      
      // In development or sandbox, log instead of sending actual SMS
      if (process.env.NODE_ENV === 'development' || process.env.AFRICASTALKING_ENVIRONMENT === 'sandbox') {
        console.log(`SMS Simulation to ${formattedTo}: ${message}`);
        return { success: true, simulated: true };
      }

      if (!process.env.AFRICASTALKING_API_KEY) {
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

  /**
   * Send bulk SMS
   */
  async sendBulkSMS(recipients, message) {
    try {
      const formattedRecipients = recipients.map(phone => formatPhoneNumber(phone));
      
      if (process.env.NODE_ENV === 'development' || process.env.AFRICASTALKING_ENVIRONMENT === 'sandbox') {
        console.log(`Bulk SMS Simulation to ${formattedRecipients.length} recipients: ${message}`);
        return { success: true, simulated: true };
      }

      if (!process.env.AFRICASTALKING_API_KEY) {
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

module.exports = new AfricasTalkingService();