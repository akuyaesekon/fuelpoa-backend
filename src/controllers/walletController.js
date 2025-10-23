const { v4: uuidv4 } = require('uuid');
const Wallet = require('../models/Wallet');
const mpesaService = require('../services/mpesaService');
const smsService = require('../services/smsService');
const { query } = require('../config/database');
const { topupValidation } = require('../middleware/validation');

exports.getWallet = async (req, res) => {
  try {
    const wallet = await Wallet.findByUserId(req.user.id);
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    res.json({
      success: true,
      data: { wallet }
    });

  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.topupWallet = async (req, res) => {
  try {
    // Validate request data
    const { error } = topupValidation(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { amount, phone } = req.body;
    const tx_id = uuidv4();

    // Create wallet topup record
    await query(
      `INSERT INTO wallet_topups (tx_id, user_id, amount, phone, status) 
       VALUES ($1, $2, $3, $4, $5)`,
      [tx_id, req.user.id, amount, phone, 'pending']
    );

    // Initiate M-Pesa STK push
    const mpesaResponse = await mpesaService.initiateSTKPush(
      phone, 
      amount, 
      `FUELPOA-${tx_id}`
    );

    if (mpesaResponse.ResponseCode === '0') {
      res.json({
        success: true,
        message: 'M-Pesa prompt sent to your phone',
        data: {
          checkout_request_id: mpesaResponse.CheckoutRequestID,
          tx_id: tx_id
        }
      });
    } else {
      await query(
        'UPDATE wallet_topups SET status = $1 WHERE tx_id = $2',
        ['failed', tx_id]
      );

      res.status(400).json({
        success: false,
        message: 'Failed to initiate M-Pesa payment'
      });
    }

  } catch (error) {
    console.error('Topup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.mpesaCallback = async (req, res) => {
  try {
    const callbackData = req.body;
    
    // Process the callback
    const result = await mpesaService.handleCallback(callbackData);

    if (result.success) {
      // Get user details for SMS
      const topupInfo = await query(
        `SELECT u.phone, wt.amount, w.balance 
         FROM wallet_topups wt 
         JOIN users u ON wt.user_id = u.id 
         JOIN wallets w ON wt.user_id = w.user_id 
         WHERE wt.tx_id = $1`,
        [callbackData.Body.stkCallback.CheckoutRequestID]
      );

      if (topupInfo.rows[0]) {
        const { phone, amount, balance } = topupInfo.rows[0];
        await smsService.sendTopupConfirmation(phone, amount, balance);
      }
    }

    // Always return success to M-Pesa
    res.json({ ResultCode: 0, ResultDesc: 'Success' });

  } catch (error) {
    console.error('M-Pesa callback error:', error);
    res.json({ ResultCode: 1, ResultDesc: 'Failed' });
  }
};

exports.getTransactionHistory = async (req, res) => {
  try {
    const { type, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let queryText = '';
    let queryParams = [req.user.id, limit, offset];

    if (type === 'topup') {
      queryText = `
        SELECT tx_id, amount, status, mpesa_ref, created_at 
        FROM wallet_topups 
        WHERE user_id = $1 
        ORDER BY created_at DESC 
        LIMIT $2 OFFSET $3
      `;
    } else if (type === 'fuel') {
      queryText = `
        SELECT ft.amount, ft.litres, ft.price_per_litre, s.name as station_name, ft.created_at 
        FROM fuel_transactions ft 
        JOIN stations s ON ft.station_id = s.id 
        JOIN cards c ON ft.card_id = c.card_id 
        WHERE c.customer_id = $1 
        ORDER BY ft.created_at DESC 
        LIMIT $2 OFFSET $3
      `;
    } else {
      // Both types
      queryText = `
        (SELECT 
          'topup' as type, 
          tx_id as id, 
          amount, 
          status, 
          mpesa_ref as reference,
          NULL as litres,
          NULL as station_name,
          created_at 
        FROM wallet_topups 
        WHERE user_id = $1)
        
        UNION ALL
        
        (SELECT 
          'fuel' as type, 
          ft.id::text as id, 
          ft.amount, 
          ft.status, 
          NULL as reference,
          ft.litres,
          s.name as station_name,
          ft.created_at 
        FROM fuel_transactions ft 
        JOIN stations s ON ft.station_id = s.id 
        JOIN cards c ON ft.card_id = c.card_id 
        WHERE c.customer_id = $1)
        
        ORDER BY created_at DESC 
        LIMIT $2 OFFSET $3
      `;
    }

    const result = await query(queryText, queryParams);

    res.json({
      success: true,
      data: {
        transactions: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.rows.length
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