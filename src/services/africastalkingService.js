const { ussdService, smsService } = require('../config/africastalking');
const Wallet = require('../models/Wallet');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const { query } = require('../config/database');
const { formatPhoneNumber, validatePIN } = require('../utils/helpers');

class AfricasTalkingService {
  constructor() {
    this.serviceCode = process.env.USSD_SERVICE_CODE || '*384*81201#';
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

    // Welcome menu (level 0)
    if (level === 0) {
      return this.showWelcomeMenu();
    }

    const firstInput = userInputs[0];

    // Handle welcome menu options
    if (level === 1) {
      switch (firstInput) {
        case '1': // Login
          return this.handleLogin(phoneNumber, userInputs);
        case '2': // Register
          return this.handleRegistration(phoneNumber, userInputs);
        case '0': // Exit
          return this.formatUSSDResponse('Thank you for using FuelPoa!', true);
        default:
          return this.formatUSSDResponse('Invalid option. Please try again.', true);
      }
    }

    // Route based on first input and current level
    switch (firstInput) {
      case '1': // Login flow continuation
        return await this.handleLogin(phoneNumber, userInputs);
      case '2': // Registration flow continuation
        return await this.handleRegistration(phoneNumber, userInputs);
      default:
        // Check if user is logged in for other menu options
        const user = await this.getUserByPhone(phoneNumber);
        if (user) {
          return await this.handleMainMenu(phoneNumber, userInputs);
        } else {
          return this.formatUSSDResponse('Please register or login first.', true);
        }
    }
  }

  /**
   * Show welcome menu
   */
  showWelcomeMenu() {
    const menu = `Welcome to FuelPoa - Your Smart Fuel Solution\n
1. Login
2. Register
0. Exit

Enter your choice:`;

    return this.formatUSSDResponse(menu);
  }

  /**
   * Handle login flow
   */
  async handleLogin(phoneNumber, userInputs) {
    const level = userInputs.length;

    if (level === 1) {
      return this.formatUSSDResponse('Enter PIN:');
    }

    if (level === 2) {
      const enteredPin = userInputs[1];
      
      // Verify user exists
      const user = await this.getUserByPhone(phoneNumber);
      if (!user) {
        return this.formatUSSDResponse('User not found. Please register first.', true);
      }

      // Check if user has pin
      if (!user.pin) {
        console.error(`User ${user.id} has no pin`);
        return this.formatUSSDResponse('Account setup incomplete. Please contact support.', true);
      }

      // Verify PIN - Direct comparison since we're storing plain PIN
      console.log(`Verifying PIN for user ${user.id}`);
      const isPinValid = (enteredPin === user.pin);
      console.log(`PIN verification result: ${isPinValid}`);
      
      if (!isPinValid) {
        return this.formatUSSDResponse('Invalid PIN. Please try again.', false);
      }

      // Show main menu after successful login
      return this.showMainMenu();
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle registration flow
   */
  async handleRegistration(phoneNumber, userInputs) {
    const level = userInputs.length;

    if (level === 1) {
      return this.formatUSSDResponse('Enter Full Name:');
    }

    if (level === 2) {
      return this.formatUSSDResponse('Enter ID Number:');
    }

    if (level === 3) {
      return this.formatUSSDResponse('Create 4-Digit PIN:');
    }

    if (level === 4) {
      return this.formatUSSDResponse('Confirm PIN:');
    }

    if (level === 5) {
      const fullName = userInputs[1];
      const idNumber = userInputs[2];
      const pin = userInputs[3];
      const confirmPin = userInputs[4];

      console.log(`Registration attempt: ${fullName}, ID: ${idNumber}, PIN: ${pin}, Confirm: ${confirmPin}`);

      // Validate inputs
      if (!fullName || fullName.trim().length < 2) {
        return this.formatUSSDResponse('Invalid name. Please enter your full name.', true);
      }

      if (!idNumber || idNumber.trim().length < 5) {
        return this.formatUSSDResponse('Invalid ID number.', true);
      }

      // Validate PIN format
      if (!validatePIN(pin)) {
        return this.formatUSSDResponse('PIN must be exactly 4 digits.', true);
      }

      // Validate PIN confirmation
      if (pin !== confirmPin) {
        return this.formatUSSDResponse('PINs do not match. Please try again.', true);
      }

      // Check if user already exists
      const existingUser = await this.getUserByPhone(phoneNumber);
      if (existingUser) {
        return this.formatUSSDResponse('User already registered. Please login.', true);
      }

      // Check if ID number already exists
      const existingId = await query(
        'SELECT id FROM users WHERE national_id = $1',
        [idNumber.trim()]
      );

      if (existingId.rows[0]) {
        return this.formatUSSDResponse('ID number already registered.', true);
      }

      try {
        // Create new user - ONLY with columns that exist in your schema
        console.log('Creating user with correct schema...');
        const newUser = await query(
          `INSERT INTO users (name, national_id, phone, pin, role) 
           VALUES ($1, $2, $3, $4, $5) 
           RETURNING id, name, phone, national_id`,
          [fullName.trim(), idNumber.trim(), phoneNumber, pin, 'customer']
        );

        // Create wallet for user
        console.log('Creating wallet...');
        await query(
          'INSERT INTO wallets (user_id, balance, loyalty_points) VALUES ($1, 0, 0)',
          [newUser.rows[0].id]
        );

        console.log(`User registered successfully: ${newUser.rows[0].id}`);

        return this.formatUSSDResponse('Registration successful! You can now log in.', true);

      } catch (error) {
        console.error('Registration error:', error);
        
        // More specific error handling
        if (error.code === '42703') {
          console.error('Database column error:', error.message);
          return this.formatUSSDResponse('System configuration error. Please contact support.', true);
        }
        
        return this.formatUSSDResponse('Registration failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Show main menu after login
   */
  showMainMenu() {
    const menu = `Main Menu:\n
1. Buy Fuel
2. Wallet & Payments
3. My Cards
4. Transaction History
5. Loyalty & Rewards
6. Support & Help
0. Exit

Enter your choice:`;

    return this.formatUSSDResponse(menu);
  }

  /**
   * Handle main menu options
   */
  async handleMainMenu(phoneNumber, userInputs) {
    const level = userInputs.length;
    
    console.log(`Main Menu - Level: ${level}, Inputs: ${userInputs.join(', ')}`);
    
    if (level === 1) {
      return this.showMainMenu();
    }

    const menuOption = userInputs[1];

    switch (menuOption) {
      case '1': // Buy Fuel
        return await this.handleBuyFuel(phoneNumber, userInputs);
      case '2': // Wallet & Payments
        return await this.handleWalletPayments(phoneNumber, userInputs);
      case '3': // My Cards
        return await this.handleMyCards(phoneNumber, userInputs);
      case '4': // Transaction History
        return await this.handleTransactionHistory(phoneNumber, userInputs);
      case '5': // Loyalty & Rewards
        return await this.handleLoyaltyRewards(phoneNumber, userInputs);
      case '6': // Support & Help
        return await this.handleSupportHelp(phoneNumber, userInputs);
      case '0': // Exit
        return this.formatUSSDResponse('Thank you for using FuelPoa!', true);
      default:
        return this.formatUSSDResponse('Invalid option. Please try again.', false);
    }
  }

  /**
   * Handle buy fuel flow
   */
  async handleBuyFuel(phoneNumber, userInputs) {
    const level = userInputs.length;
    const user = await this.getUserByPhone(phoneNumber);

    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }

    console.log(`Buy Fuel - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 2: User just selected "1" from main menu
    if (level === 2) {
      return this.formatUSSDResponse('Enter Card Number:');
    }

    // Level 3: User entered card number
    if (level === 3) {
      const cardNumber = userInputs[2];
      
      // Validate card number format
      if (!cardNumber || cardNumber.trim().length < 3) {
        return this.formatUSSDResponse('Invalid card number. Please try again:', false);
      }

      // Verify card belongs to user
      const card = await query(
        'SELECT * FROM cards WHERE card_id = $1 AND customer_id = $2',
        [cardNumber.trim(), user.id]
      );

      if (!card.rows[0]) {
        return this.formatUSSDResponse('Card not found or not assigned to you. Please enter a valid card number:', false);
      }

      return this.formatUSSDResponse('Enter Litres:');
    }

    // Level 4: User entered litres
    if (level === 4) {
      const cardNumber = userInputs[2];
      const litres = parseFloat(userInputs[3]);

      console.log(`Card: ${cardNumber}, Litres: ${litres}`);

      if (isNaN(litres) || litres <= 0 || litres > 500) {
        return this.formatUSSDResponse('Invalid litres. Must be between 0.1 and 500. Please enter litres:', false);
      }

      // Calculate amount (using fixed price from PDF example)
      const pricePerLitre = 180;
      const amount = litres * pricePerLitre;

      // Check wallet balance
      const wallet = await Wallet.findByUserId(user.id);
      if (!wallet || wallet.balance < amount) {
        return this.formatUSSDResponse(`Insufficient balance. Needed: KES ${amount}. Your balance: KES ${wallet.balance}`, true);
      }

      // Show confirmation as per PDF
      return this.formatUSSDResponse(
        `Confirm Purchase: ${litres}L @ KES ${pricePerLitre}/L = KES ${amount}\n\n1. Confirm\n2. Cancel\n0. Back`
      );
    }

    // Level 5: User confirmed purchase
    if (level === 5) {
      const confirmation = userInputs[4];
      const cardNumber = userInputs[2];
      const litres = parseFloat(userInputs[3]);
      const pricePerLitre = 180;
      const amount = litres * pricePerLitre;
      
      if (confirmation === '1') {
        // Process purchase
        try {
          await query('BEGIN');

          // Deduct from wallet
          await Wallet.updateBalance(user.id, -amount);

          // Create fuel transaction
          await Transaction.createFuelTransaction({
            user_id: user.id,
            card_id: cardNumber,
            station_id: 1, // Default station
            attendant_id: null,
            litres: litres,
            price_per_litre: pricePerLitre,
            amount: amount
          });

          // Award loyalty points (1 point per 2 litres as per PDF example)
          const pointsAwarded = Math.floor(litres / 2);
          if (pointsAwarded > 0) {
            await query(
              'UPDATE wallets SET loyalty_points = loyalty_points + $1 WHERE user_id = $2',
              [pointsAwarded, user.id]
            );
          }

          await query('COMMIT');

          // Get updated wallet
          const updatedWallet = await Wallet.findByUserId(user.id);

          // Return success message as per PDF format
          return this.formatUSSDResponse(
            `${litres}L fuel purchased. Amount: KES ${amount}\nBalance: KES ${updatedWallet.balance} Points: ${pointsAwarded} Thank you!`,
            true
          );

        } catch (error) {
          await query('ROLLBACK');
          console.error('Buy fuel error:', error);
          return this.formatUSSDResponse('Purchase failed. Please try again.', true);
        }
      } else if (confirmation === '2') {
        return this.formatUSSDResponse('Purchase cancelled.', true);
      } else if (confirmation === '0') {
        return this.showMainMenu();
      } else {
        return this.formatUSSDResponse('Invalid option. Please try again.', false);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle wallet & payments flow
   */
  async handleWalletPayments(phoneNumber, userInputs) {
    const level = userInputs.length;
    const user = await this.getUserByPhone(phoneNumber);

    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }

    console.log(`Wallet Payments - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 2: Show wallet menu
    if (level === 2) {
      const menu = `Wallet & Payments:\n
1. Check Balance
2. Top Up Wallet
3. Withdraw Funds
0. Back

Enter your choice:`;
      return this.formatUSSDResponse(menu);
    }

    const subOption = userInputs[2];

    // Level 3: Handle wallet sub-options
    if (level === 3) {
      switch (subOption) {
        case '1': // Check Balance
          const wallet = await Wallet.findByUserId(user.id);
          if (!wallet) {
            return this.formatUSSDResponse('Wallet not found.', true);
          }
          return this.formatUSSDResponse(
            `Your Balance:\nWallet: KES ${wallet.balance}\nPoints: ${wallet.loyalty_points}`,
            true
          );
        
        case '2': // Top Up Wallet
          return await this.handleTopUp(phoneNumber, userInputs);
        
        case '3': // Withdraw Funds
          return this.formatUSSDResponse('Enter amount to withdraw:');
        
        case '0': // Back
          return this.showMainMenu();
        
        default:
          return this.formatUSSDResponse('Invalid option.', true);
      }
    }

    // Level 4: Handle withdraw funds amount
    if (level === 4 && subOption === '3') {
      const amount = parseFloat(userInputs[3]);
      
      if (isNaN(amount) || amount <= 0) {
        return this.formatUSSDResponse('Invalid amount.', true);
      }

      const wallet = await Wallet.findByUserId(user.id);
      if (!wallet || wallet.balance < amount) {
        return this.formatUSSDResponse('Insufficient balance.', true);
      }

      try {
        // Process withdrawal
        await Wallet.updateBalance(user.id, -amount);
        const updatedWallet = await Wallet.findByUserId(user.id);
        
        return this.formatUSSDResponse(
          `Withdrawal successful! KES ${amount} withdrawn.\nNew balance: KES ${updatedWallet.balance}`,
          true
        );
      } catch (error) {
        console.error('Withdrawal error:', error);
        return this.formatUSSDResponse('Withdrawal failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle top up flow
   */
  async handleTopUp(phoneNumber, userInputs) {
    const level = userInputs.length;
    const user = await this.getUserByPhone(phoneNumber);

    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }

    console.log(`Top Up - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 3: Show payment method menu
    if (level === 3) {
      const menu = `Select Payment Method:\n
1. M-PESA
2. Card Payment
0. Back

Enter your choice:`;
      return this.formatUSSDResponse(menu);
    }

    const method = userInputs[3];

    // Level 4: Handle payment method selection
    if (level === 4) {
      if (method === '1') { // M-PESA
        return this.formatUSSDResponse('Enter Amount:');
      } else if (method === '2') { // Card Payment
        return this.formatUSSDResponse('Enter Card Number:');
      } else if (method === '0') {
        return this.handleWalletPayments(phoneNumber, userInputs.slice(0, 2));
      } else {
        return this.formatUSSDResponse('Invalid option.', true);
      }
    }

    // Level 5: Handle amount input for M-PESA or card number for Card Payment
    if (level === 5) {
      if (method === '1') { // M-PESA
        const amount = userInputs[4];
        if (isNaN(amount) || amount <= 0) {
          return this.formatUSSDResponse('Invalid amount. Please try again:', false);
        }
        // Simulate M-PESA payment request as per PDF
        return this.formatUSSDResponse('Payment request sent to phone.', true);
      } else if (method === '2') { // Card Payment
        const cardNumber = userInputs[4];
        // Verify card exists
        const card = await query(
          'SELECT * FROM cards WHERE card_id = $1',
          [cardNumber]
        );
        if (!card.rows[0]) {
          return this.formatUSSDResponse('Invalid card number. Please try again:', false);
        }
        return this.formatUSSDResponse('Enter Amount:');
      }
    }

    // Level 6: Handle amount input for Card Payment
    if (level === 6 && method === '2') {
      const cardNumber = userInputs[4];
      const amount = parseFloat(userInputs[5]);
      
      if (isNaN(amount) || amount <= 0) {
        return this.formatUSSDResponse('Invalid amount. Please try again.', true);
      }

      // Process card top-up
      try {
        await Wallet.updateBalance(user.id, amount);
        const wallet = await Wallet.findByUserId(user.id);
        
        return this.formatUSSDResponse(
          `Top-up successful! KES ${amount} added to your wallet. New balance: KES ${wallet.balance}`,
          true
        );
      } catch (error) {
        console.error('Top-up error:', error);
        return this.formatUSSDResponse('Top-up failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle my cards flow
   */
  async handleMyCards(phoneNumber, userInputs) {
    const user = await this.getUserByPhone(phoneNumber);
    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }
    
    const level = userInputs.length;
    console.log(`My Cards - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 2: Show cards menu
    if (level === 2) {
      // Show user's cards
      const cards = await query(
        'SELECT card_id, status, fuel_limit FROM cards WHERE customer_id = $1',
        [user.id]
      );

      if (cards.rows.length === 0) {
        const menu = `My Cards:\nNo cards found.\n\n1. Add New Card\n0. Back to Main Menu`;
        return this.formatUSSDResponse(menu);
      }

      let response = 'My Cards:\n';
      cards.rows.forEach((card, index) => {
        response += `${index + 1}. ${card.card_id} - ${card.status}\n`;
      });

      response += '\n1. Add New Card\n0. Back to Main Menu';
      return this.formatUSSDResponse(response);
    }

    const option = userInputs[2];

    // Level 3: Handle menu options
    if (level === 3) {
      if (option === '0') {
        return this.showMainMenu();
      } else if (option === '1') {
        return this.formatUSSDResponse('Enter Card Number to add:');
      } else {
        // View card details (number selection)
        const cardIndex = parseInt(option) - 1;
        const cards = await query(
          'SELECT card_id, status, fuel_limit, created_at FROM cards WHERE customer_id = $1 ORDER BY created_at',
          [user.id]
        );

        if (cardIndex >= 0 && cardIndex < cards.rows.length) {
          const card = cards.rows[cardIndex];
          const response = `Card Details:\nID: ${card.card_id}\nStatus: ${card.status}\nFuel Limit: KES ${card.fuel_limit || 'Not set'}\n\n0. Back`;
          return this.formatUSSDResponse(response);
        } else {
          return this.formatUSSDResponse('Invalid card selection.', true);
        }
      }
    }

    // Level 4: Handle add new card
    if (level === 4 && userInputs[2] === '1') {
      const cardNumber = userInputs[3];
      
      try {
        // Check if card exists and is available
        const existingCard = await query(
          'SELECT * FROM cards WHERE card_id = $1',
          [cardNumber]
        );

        if (!existingCard.rows[0]) {
          return this.formatUSSDResponse('Card not found.', true);
        }

        if (existingCard.rows[0].customer_id && existingCard.rows[0].customer_id !== user.id) {
          return this.formatUSSDResponse('Card already assigned to another user.', true);
        }

        // Assign card to user
        await query(
          'UPDATE cards SET customer_id = $1, status = $2, activated_at = CURRENT_TIMESTAMP WHERE card_id = $3',
          [user.id, 'active', cardNumber]
        );

        return this.formatUSSDResponse('Card added successfully!', true);
      } catch (error) {
        console.error('Add card error:', error);
        return this.formatUSSDResponse('Failed to add card. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle transaction history flow
   */
  async handleTransactionHistory(phoneNumber, userInputs) {
    const user = await this.getUserByPhone(phoneNumber);
    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }

    const level = userInputs.length;
    console.log(`Transaction History - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 2: Show transactions
    if (level === 2) {
      // Show recent transactions
      const transactions = await query(
        `SELECT ft.amount, ft.litres, ft.created_at, ft.status 
         FROM fuel_transactions ft 
         WHERE ft.user_id = $1 
         ORDER BY ft.created_at DESC 
         LIMIT 5`,
        [user.id]
      );

      if (transactions.rows.length === 0) {
        return this.formatUSSDResponse('No transactions found.', true);
      }

      let response = 'Recent Transactions:\n';
      transactions.rows.forEach((tx, index) => {
        const date = new Date(tx.created_at).toLocaleDateString('en-KE');
        const time = new Date(tx.created_at).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
        response += `${index + 1}. ${tx.litres}L - KES ${tx.amount} (${date} ${time})\n`;
      });

      response += '\n0. Back to Main Menu';
      return this.formatUSSDResponse(response);
    }

    // Level 3: Handle back option
    if (level === 3 && userInputs[2] === '0') {
      return this.showMainMenu();
    }

    return this.formatUSSDResponse('Invalid input.', true);
  }

  /**
   * Handle loyalty & rewards flow
   */
  async handleLoyaltyRewards(phoneNumber, userInputs) {
    const user = await this.getUserByPhone(phoneNumber);
    if (!user) {
      return this.formatUSSDResponse('Please login first.', true);
    }

    const level = userInputs.length;
    console.log(`Loyalty Rewards - Level: ${level}, Inputs: ${userInputs.join(', ')}`);
    
    const wallet = await Wallet.findByUserId(user.id);

    if (!wallet) {
      return this.formatUSSDResponse('Wallet not found.', true);
    }

    // Level 2: Show loyalty menu
    if (level === 2) {
      // Get loyalty summary
      const loyaltySummary = await query(
        `SELECT SUM(points_awarded) as total_points_earned, 
                COUNT(*) as total_transactions,
                MAX(cumulative_litres) as total_litres
         FROM loyalty_logs WHERE user_id = $1`,
        [user.id]
      );

      const totalPoints = loyaltySummary.rows[0]?.total_points_earned || 0;
      const totalTransactions = loyaltySummary.rows[0]?.total_transactions || 0;
      const totalLitres = loyaltySummary.rows[0]?.total_litres || 0;

      const response = `Loyalty & Rewards:\n
Available Points: ${wallet.loyalty_points}
Total Points Earned: ${totalPoints}
Total Transactions: ${totalTransactions}
Total Litres: ${totalLitres}L

1. Redeem Points
2. How to Earn Points
0. Back to Main Menu`;

      return this.formatUSSDResponse(response);
    }

    const option = userInputs[2];

    // Level 3: Handle loyalty options
    if (level === 3) {
      if (option === '0') {
        return this.showMainMenu();
      } else if (option === '1') {
        return this.formatUSSDResponse('Enter points to redeem:');
      } else if (option === '2') {
        const info = `How to Earn Points:\n
• 1 point for every 2 litres purchased
• Points can be redeemed for fuel discounts
• 10 points = KES 1 discount

0. Back`;
        return this.formatUSSDResponse(info);
      } else {
        return this.formatUSSDResponse('Invalid option.', true);
      }
    }

    // Level 4: Handle points redemption
    if (level === 4 && userInputs[2] === '1') {
      const pointsToRedeem = parseInt(userInputs[3]);
      
      if (isNaN(pointsToRedeem) || pointsToRedeem <= 0) {
        return this.formatUSSDResponse('Invalid points amount.', true);
      }

      if (pointsToRedeem > wallet.loyalty_points) {
        return this.formatUSSDResponse('Insufficient points.', true);
      }

      // Redeem points (10 points = 1 KES)
      const monetaryValue = pointsToRedeem * 0.1;
      
      try {
        await query('BEGIN');
        
        // Deduct points and add to balance
        await query(
          'UPDATE wallets SET loyalty_points = loyalty_points - $1, balance = balance + $2 WHERE user_id = $3',
          [pointsToRedeem, monetaryValue, user.id]
        );

        // Log redemption
        await query(
          'INSERT INTO loyalty_redemptions (user_id, points_redeemed, monetary_value) VALUES ($1, $2, $3)',
          [user.id, pointsToRedeem, monetaryValue]
        );

        await query('COMMIT');

        const updatedWallet = await Wallet.findByUserId(user.id);

        return this.formatUSSDResponse(
          `Points redeemed successfully!\nRedeemed: ${pointsToRedeem} points\nValue: KES ${monetaryValue}\nNew balance: KES ${updatedWallet.balance}`,
          true
        );

      } catch (error) {
        await query('ROLLBACK');
        console.error('Loyalty redemption error:', error);
        return this.formatUSSDResponse('Redemption failed. Please try again.', true);
      }
    }

    return this.formatUSSDResponse('Invalid option.', true);
  }

  /**
   * Handle support & help flow
   */
  async handleSupportHelp(phoneNumber, userInputs) {
    const level = userInputs.length;
    console.log(`Support Help - Level: ${level}, Inputs: ${userInputs.join(', ')}`);

    // Level 2: Show support menu
    if (level === 2) {
      const response = `Support & Help:\n
1. Contact Support
2. FAQs
3. Report Issue
0. Back to Main Menu

Enter your choice:`;
      return this.formatUSSDResponse(response);
    }

    const option = userInputs[2];

    // Level 3: Handle support options
    if (level === 3) {
      if (option === '0') {
        return this.showMainMenu();
      } else if (option === '1') {
        const contactInfo = `Contact Support:\n
Phone: +254-700-000000
Email: support@fuelpoa.com
Hours: 24/7

0. Back`;
        return this.formatUSSDResponse(contactInfo);
      } else if (option === '2') {
        const faqs = `Frequently Asked Questions:\n
Q: How do I register?
A: Dial *384*81201# and select Register

Q: How to buy fuel?
A: Login → Buy Fuel → Enter card & litres

Q: Lost my card?
A: Contact support immediately

0. Back`;
        return this.formatUSSDResponse(faqs);
      } else if (option === '3') {
        return this.formatUSSDResponse('Describe your issue:');
      } else {
        return this.formatUSSDResponse('Invalid option.', true);
      }
    }

    // Level 4: Handle issue reporting
    if (level === 4 && userInputs[2] === '3') {
      const issue = userInputs[3];
      // In a real app, you would save this to a support tickets table
      console.log(`Support issue from ${phoneNumber}: ${issue}`);
      
      return this.formatUSSDResponse('Issue reported. Support will contact you shortly.', true);
    }

    return this.formatUSSDResponse('Invalid option.', true);
  }

  /**
   * Helper function to get user by phone
   */
  async getUserByPhone(phoneNumber) {
    try {
      const result = await query(
        'SELECT id, name, phone, pin, national_id, role, is_active FROM users WHERE phone = $1 AND is_active = true',
        [phoneNumber]
      );
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error getting user by phone:', error);
      return null;
    }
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
}

module.exports = new AfricasTalkingService();