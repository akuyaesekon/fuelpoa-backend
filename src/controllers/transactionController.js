const Transaction = require('../models/Transaction');
const Card = require('../models/Card');
const Wallet = require('../models/Wallet');
const loyaltyService = require('../services/loyaltyService');
const smsService = require('../services/smsService');
const { query } = require('../config/database');

exports.processFuelTransaction = async (req, res) => {
  try {
    const { card_id, station_id, litres, price_per_litre } = req.body;
    const attendant_id = req.user.id;

    // Validate required fields
    if (!card_id || !station_id || !litres || !price_per_litre) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: card_id, station_id, litres, price_per_litre'
      });
    }

    // Calculate amount
    const amount = parseFloat(litres) * parseFloat(price_per_litre);

    // Check if card exists and is active
    const card = await Card.findByCardId(card_id);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }

    if (card.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Card is not active'
      });
    }

    // Check wallet balance
    const wallet = await Wallet.findByUserId(card.customer_id);
    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient wallet balance'
      });
    }

    // Check fuel limit if set
    if (card.fuel_limit > 0 && amount > card.fuel_limit) {
      return res.status(400).json({
        success: false,
        message: 'Transaction exceeds card fuel limit'
      });
    }

    // Start transaction
    await query('BEGIN');

    try {
      // Deduct amount from wallet
      await Wallet.updateBalance(card.customer_id, -amount);

      // Create fuel transaction
      const transaction = await Transaction.createFuelTransaction({
        card_id,
        station_id,
        attendant_id,
        litres: parseFloat(litres),
        price_per_litre: parseFloat(price_per_litre),
        amount
      });

      // Update transaction status to completed
      await Transaction.updateStatus(transaction.id, 'completed');

      // Process loyalty points
      const loyaltyResult = await loyaltyService.processLoyaltyForTransaction(transaction.id);

      // Get updated wallet balance
      const updatedWallet = await Wallet.findByUserId(card.customer_id);

      // Send SMS notification
      const user = await query(
        'SELECT phone, name FROM users WHERE id = $1',
        [card.customer_id]
      );

      if (user.rows[0]) {
        await smsService.sendTransactionAlert(
          user.rows[0].phone,
          amount,
          litres,
          'Station', // Would get actual station name
          updatedWallet.balance
        );
      }

      await query('COMMIT');

      res.json({
        success: true,
        message: 'Transaction completed successfully',
        data: {
          transaction: {
            id: transaction.id,
            amount,
            litres,
            balance: updatedWallet.balance,
            loyalty_points: loyaltyResult.awarded ? loyaltyResult.points : 0
          },
          approval_code: `APPROVED-${transaction.id}`
        }
      });

    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Process transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getTransactionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, station_id, start_date, end_date } = req.query;
    const user = req.user;

    let queryText = '';
    let queryParams = [];
    let countQuery = '';
    let countParams = [];

    if (user.role === 'customer') {
      // Customer can only see their own transactions
      queryText = `
        SELECT ft.*, s.name as station_name, u.name as attendant_name
        FROM fuel_transactions ft
        JOIN stations s ON ft.station_id = s.id
        LEFT JOIN users u ON ft.attendant_id = u.id
        JOIN cards c ON ft.card_id = c.card_id
        WHERE c.customer_id = $1
      `;
      
      countQuery = `
        SELECT COUNT(*) 
        FROM fuel_transactions ft
        JOIN cards c ON ft.card_id = c.card_id
        WHERE c.customer_id = $1
      `;
      
      queryParams = [user.id];
      countParams = [user.id];
    } else if (user.role === 'attendant') {
      // Attendant can see transactions they processed
      queryText = `
        SELECT ft.*, s.name as station_name, u.name as customer_name
        FROM fuel_transactions ft
        JOIN stations s ON ft.station_id = s.id
        JOIN cards c ON ft.card_id = c.card_id
        JOIN users u ON c.customer_id = u.id
        WHERE ft.attendant_id = $1
      `;
      
      countQuery = `
        SELECT COUNT(*) 
        FROM fuel_transactions ft
        WHERE ft.attendant_id = $1
      `;
      
      queryParams = [user.id];
      countParams = [user.id];
    } else {
      // Admin can see all transactions with filters
      queryText = `
        SELECT ft.*, s.name as station_name, u1.name as attendant_name, u2.name as customer_name
        FROM fuel_transactions ft
        JOIN stations s ON ft.station_id = s.id
        LEFT JOIN users u1 ON ft.attendant_id = u1.id
        JOIN cards c ON ft.card_id = c.card_id
        JOIN users u2 ON c.customer_id = u2.id
        WHERE 1=1
      `;
      
      countQuery = `
        SELECT COUNT(*) 
        FROM fuel_transactions ft
        WHERE 1=1
      `;
    }

    // Apply filters
    if (station_id) {
      queryText += ` AND ft.station_id = $${queryParams.length + 1}`;
      countQuery += ` AND ft.station_id = $${countParams.length + 1}`;
      queryParams.push(station_id);
      countParams.push(station_id);
    }

    if (start_date) {
      queryText += ` AND DATE(ft.created_at) >= $${queryParams.length + 1}`;
      countQuery += ` AND DATE(ft.created_at) >= $${countParams.length + 1}`;
      queryParams.push(start_date);
      countParams.push(start_date);
    }

    if (end_date) {
      queryText += ` AND DATE(ft.created_at) <= $${queryParams.length + 1}`;
      countQuery += ` AND DATE(ft.created_at) <= $${countParams.length + 1}`;
      queryParams.push(end_date);
      countParams.push(end_date);
    }

    // Add ordering and pagination
    queryText += ` ORDER BY ft.created_at DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
    queryParams.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    // Execute queries
    const transactions = await query(queryText, queryParams);
    const countResult = await query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: {
        transactions: transactions.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get transaction history error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getTransactionDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    // Check permissions
    if (req.user.role === 'customer' && transaction.customer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get loyalty information for this transaction
    const loyaltyInfo = await query(
      `SELECT points_awarded 
       FROM loyalty_logs 
       WHERE transaction_id = $1`,
      [id]
    );

    res.json({
      success: true,
      data: {
        transaction: {
          ...transaction,
          points_awarded: loyaltyInfo.rows[0]?.points_awarded || 0
        }
      }
    });

  } catch (error) {
    console.error('Get transaction details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};