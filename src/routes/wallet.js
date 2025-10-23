const express = require('express');
const { 
  getWallet, 
  topupWallet, 
  mpesaCallback, 
  getTransactionHistory 
} = require('../controllers/walletController');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/wallet:
 *   get:
 *     summary: Get user wallet information
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', auth, getWallet);

/**
 * @swagger
 * /api/wallet/topup:
 *   post:
 *     summary: Top up wallet via M-Pesa
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - phone
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 10
 *                 maximum: 100000
 *                 example: 1000
 *               phone:
 *                 type: string
 *                 example: "254712345678"
 *     responses:
 *       200:
 *         description: M-Pesa prompt sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Invalid amount or phone number
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/topup', auth, topupWallet);

/**
 * @swagger
 * /api/wallet/mpesa-callback:
 *   post:
 *     summary: M-Pesa payment callback (internal use)
 *     tags: [Wallet]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Callback processed successfully
 *       500:
 *         description: Error processing callback
 */
router.post('/mpesa-callback', mpesaCallback);

/**
 * @swagger
 * /api/wallet/transactions:
 *   get:
 *     summary: Get wallet transaction history
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [topup, fuel, all]
 *         description: Type of transactions to filter
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Transaction history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/transactions', auth, getTransactionHistory);

module.exports = router;