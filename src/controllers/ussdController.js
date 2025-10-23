const Wallet = require('../models/Wallet');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const mpesaService = require('../services/mpesaService');
const { query } = require('../config/database');

class USSDController {
  async handleUSSDRequest(req, res) {
    try {
      const { sessionId, serviceCode, phoneNumber, text } = req.body;

      let response = '';

      if (text === '') {
        // Main menu
        response = `CON FuelPoa Services
1. Check Balance
2. Activate Card
3. Fuel History
4. Top-Up Wallet
5. Card Details`;
      } else {
        const textArray = text.split('*');
        const level = textArray.length;

        switch (level) {
          case 1:
            switch (textArray[0]) {
              case '1':
                // Check Balance
                response = await this.handleBalanceCheck(phoneNumber);
                break;
              case '2':
                // Activate Card - request card ID
                response = 'CON Enter your Card ID:';
                break;
              case '3':
                // Fuel History
                response = await this.handleFuelHistory(phoneNumber);
                break;
              case '4':
                // Top-Up Wallet - request amount
                response = 'CON Enter top-up amount (KES):';
                break;
              case '5':
                // Card Details
                response = await this.handleCardDetails(phoneNumber);
                break;
              default:
                response = 'END Invalid option selected';
            }
            break;

          case 2:
            switch (textArray[0]) {
              case '2':
                // Activate Card - request PIN after card ID
                const cardId = textArray[1];
                response = `CON Enter PIN for card ${cardId}:`;
                break;
              case '4':
                // Top-Up Wallet - process after amount entered
                const amount = textArray[1];
                response = await this.handleTopUp(phoneNumber, amount);
                break;
              default:
                response = 'END Invalid input';
            }
            break;

          case 3:
            switch (textArray[0]) {
              case '2':
                // Activate Card - process activation with card ID and PIN
                const cardId = textArray[1];
                const pin = textArray[2];
                response = await this.handleCardActivation(phoneNumber, cardId, pin);
                break;
              default:
                response = 'END Invalid input';
            }
            break;

          default:
            response = 'END Invalid input sequence';
        }
      }

      res.set('Content-Type', 'text/plain');
      res.send(response);

    } catch (error) {
      console.error('USSD processing error:', error);
      res.set('Content-Type', 'text/plain');
      res.send('END Sorry, service temporarily unavailable');
    }
  }

  async handleBalanceCheck(phoneNumber) {
    try {
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return 'END User not found. Please register first.';
      }

      const wallet = await Wallet.findByUserId(user.rows[0].id);
      
      if (!wallet) {
        return 'END Wallet not found';
      }

      return `END Your FuelPoa Balance:
Wallet: KES ${wallet.balance}
Loyalty Points: ${wallet.loyalty_points}`;

    } catch (error) {
      console.error('Balance check error:', error);
      return 'END Error checking balance';
    }
  }

  async handleCardActivation(phoneNumber, cardId, pin) {
    try {
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return 'END User not found. Please register first.';
      }

      // Check if card exists
      const card = await Card.findByCardId(cardId);
      if (!card) {
        return 'END Card not found';
      }

      // Verify PIN
      const isPinValid = await Card.verifyPin(cardId, pin);
      if (!isPinValid) {
        return 'END Invalid PIN';
      }

      // Activate card
      await Card.activateCard(cardId);

      // Assign card to user if not already assigned
      if (!card.customer_id) {
        await query(
          'UPDATE cards SET customer_id = $1 WHERE card_id = $2',
          [user.rows[0].id, cardId]
        );
      }

      return 'END Card activated successfully';

    } catch (error) {
      console.error('Card activation error:', error);
      return 'END Error activating card';
    }
  }

  async handleFuelHistory(phoneNumber) {
    try {
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return 'END User not found. Please register first.';
      }

      const transactions = await Transaction.findByCustomerId(user.rows[0].id, 1, 3);
      
      if (transactions.transactions.length === 0) {
        return 'END No fuel transactions found';
      }

      let response = 'END Recent Transactions:\n';
      transactions.transactions.forEach((tx, index) => {
        response += `${index + 1}. ${tx.litres}L - KES ${tx.amount}\n`;
      });

      return response;

    } catch (error) {
      console.error('Fuel history error:', error);
      return 'END Error fetching transactions';
    }
  }

  async handleTopUp(phoneNumber, amount) {
    try {
      const numericAmount = parseFloat(amount);
      
      if (isNaN(numericAmount) || numericAmount < 10) {
        return 'END Invalid amount. Minimum is KES 10';
      }

      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return 'END User not found. Please register first.';
      }

      // For USSD, we'll use a simpler approach - direct C2B simulation
      // In production, this would integrate with M-Pesa USSD push
      const wallet = await Wallet.findByUserId(user.rows[0].id);
      await Wallet.updateBalance(user.rows[0].id, numericAmount);

      return `END Top-up of KES ${numericAmount} successful. New balance: KES ${wallet.balance + numericAmount}`;

    } catch (error) {
      console.error('Top-up error:', error);
      return 'END Error processing top-up';
    }
  }

  async handleCardDetails(phoneNumber) {
    try {
      const user = await query(
        'SELECT id FROM users WHERE phone = $1',
        [phoneNumber]
      );

      if (!user.rows[0]) {
        return 'END User not found. Please register first.';
      }

      const cards = await query(
        'SELECT card_id, status, fuel_limit FROM cards WHERE customer_id = $1',
        [user.rows[0].id]
      );

      if (cards.rows.length === 0) {
        return 'END No cards found. Please activate a card first.';
      }

      let response = 'END Your Cards:\n';
      cards.rows.forEach((card, index) => {
        response += `${index + 1}. ${card.card_id} - ${card.status}\n`;
        if (card.fuel_limit > 0) {
          response += `   Limit: KES ${card.fuel_limit}\n`;
        }
      });

      return response;

    } catch (error) {
      console.error('Card details error:', error);
      return 'END Error fetching card details';
    }
  }
}

module.exports = new USSDController();