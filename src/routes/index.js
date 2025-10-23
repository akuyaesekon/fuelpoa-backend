const express = require('express');
const authRoutes = require('./auth');
const walletRoutes = require('./wallet');
const cardRoutes = require('./cards');
const transactionRoutes = require('./transactions');
const ussdRoutes = require('./ussd');
const adminRoutes = require('./admin');
const reconciliationRoutes = require('./reconciliation');
const africastalkingRoutes = require('./africastalking'); // Add this line

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/wallet', walletRoutes);
router.use('/cards', cardRoutes);
router.use('/transactions', transactionRoutes);
router.use('/ussd', ussdRoutes);
router.use('/admin', adminRoutes);
router.use('/reconciliation', reconciliationRoutes);
router.use('/africastalking', africastalkingRoutes); // Add this line

// Default API route
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'FuelPoa API is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: '/api/auth',
      wallet: '/api/wallet',
      cards: '/api/cards',
      transactions: '/api/transactions',
      ussd: '/api/ussd',
      admin: '/api/admin',
      reconciliation: '/api/reconciliation',
      africastalking: '/api/africastalking' // Add this line
    }
  });
});

module.exports = router;