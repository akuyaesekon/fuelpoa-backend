const express = require('express');
const { 
  activateCard, 
  getCardDetails, 
  updateCardLimit, 
  getUserCards 
} = require('../controllers/cardController');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/cards/activate:
 *   post:
 *     summary: Activate a fuel card
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - card_id
 *               - pin
 *             properties:
 *               card_id:
 *                 type: string
 *                 example: FPC000001
 *               pin:
 *                 type: string
 *                 pattern: '^[0-9]{4}$'
 *                 example: "1234"
 *     responses:
 *       200:
 *         description: Card activated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Invalid card or PIN
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Card not found
 */
router.post('/activate', auth, activateCard);

/**
 * @swagger
 * /api/cards/user:
 *   get:
 *     summary: Get all cards for the current user
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User cards retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/user', auth, getUserCards);

/**
 * @swagger
 * /api/cards/{cardId}:
 *   get:
 *     summary: Get card details
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Card ID
 *     responses:
 *       200:
 *         description: Card details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Card not found
 */
router.get('/:cardId', auth, getCardDetails);

/**
 * @swagger
 * /api/cards/{cardId}/limit:
 *   put:
 *     summary: Update card fuel limit
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Card ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fuel_limit
 *             properties:
 *               fuel_limit:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 50000
 *                 example: 5000
 *     responses:
 *       200:
 *         description: Card limit updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.put('/:cardId/limit', auth, updateCardLimit);

module.exports = router;