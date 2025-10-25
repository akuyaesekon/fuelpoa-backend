const express = require('express');
const africastalkingController = require('../controllers/africastalkingController');

const router = express.Router();

/**
 * @swagger
 * /api/africastalking:
 *   post:
 *     summary: Africa's Talking USSD callback endpoint (main endpoint)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - sessionId
 *               - serviceCode
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+254711223344"
 *               sessionId:
 *                 type: string
 *                 example: "12345"
 *               serviceCode:
 *                 type: string
 *                 example: "*384*81201#"
 *               text:
 *                 type: string
 *                 example: "1"
 *     responses:
 *       200:
 *         description: USSD response sent successfully
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "CON Welcome to FuelPoa"
 */
router.post('/', africastalkingController.handleUSSDCallback);

/**
 * @swagger
 * /api/africastalking/ussd:
 *   post:
 *     summary: Africa's Talking USSD callback endpoint (alternative endpoint)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - sessionId
 *               - serviceCode
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+254711223344"
 *               sessionId:
 *                 type: string
 *                 example: "12345"
 *               serviceCode:
 *                 type: string
 *                 example: "*384*81201#"
 *               text:
 *                 type: string
 *                 example: "1"
 *     responses:
 *       200:
 *         description: USSD response sent successfully
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "CON Welcome to FuelPoa"
 */
router.post('/ussd', africastalkingController.handleUSSDCallback);

/**
 * @swagger
 * /api/africastalking/sms-delivery:
 *   post:
 *     summary: Africa's Talking SMS delivery report callback
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Delivery report processed successfully
 */
router.post('/sms-delivery', africastalkingController.handleSMSDeliveryReport);

/**
 * @swagger
 * /api/africastalking/sms-incoming:
 *   post:
 *     summary: Africa's Talking incoming SMS callback
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Incoming SMS processed successfully
 */
router.post('/sms-incoming', africastalkingController.handleIncomingSMS);

/**
 * @swagger
 * /api/africastalking/test-ussd:
 *   post:
 *     summary: Test USSD flow (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+254711223344"
 *               text:
 *                 type: string
 *                 example: "1"
 *     responses:
 *       200:
 *         description: USSD test successful
 */
router.post('/test-ussd', africastalkingController.testUSSD);

/**
 * @swagger
 * /api/africastalking/send-sms:
 *   post:
 *     summary: Send SMS via Africa's Talking
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - to
 *               - message
 *             properties:
 *               to:
 *                 type: string
 *                 example: "+254711223344"
 *               message:
 *                 type: string
 *                 example: "Hello from FuelPoa!"
 *     responses:
 *       200:
 *         description: SMS sent successfully
 */
router.post('/send-sms', africastalkingController.sendSMS);

/**
 * @swagger
 * /api/africastalking/status:
 *   get:
 *     summary: Get Africa's Talking service status
 *     tags: [Africa's Talking]
 *     responses:
 *       200:
 *         description: Service status retrieved successfully
 */
router.get('/status', africastalkingController.getServiceStatus);

/**
 * @swagger
 * /api/africastalking/debug-user:
 *   post:
 *     summary: Debug user information (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "+254711223344"
 *     responses:
 *       200:
 *         description: User information retrieved
 */
router.post('/debug-user', africastalkingController.debugUser);

/**
 * @swagger
 * /api/africastalking/check-wallet:
 *   post:
 *     summary: Check wallet balance (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: integer
 *                 example: 1
 *               phone:
 *                 type: string
 *                 example: "+254711223344"
 *     responses:
 *       200:
 *         description: Wallet information retrieved
 */
router.post('/check-wallet', africastalkingController.checkWallet);

/**
 * @swagger
 * /api/africastalking/create-test-user:
 *   post:
 *     summary: Create test user (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - name
 *               - nationalId
 *               - pin
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "+254711223344"
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               nationalId:
 *                 type: string
 *                 example: "12345678"
 *               pin:
 *                 type: string
 *                 example: "1234"
 *     responses:
 *       200:
 *         description: Test user created successfully
 */
router.post('/create-test-user', africastalkingController.createTestUser);

/**
 * @swagger
 * /api/africastalking/create-test-card:
 *   post:
 *     summary: Create test card (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - cardId
 *             properties:
 *               cardId:
 *                 type: string
 *                 example: "CARD123456"
 *               customerId:
 *                 type: integer
 *                 example: 1
 *               customerPhone:
 *                 type: string
 *                 example: "+254711223344"
 *     responses:
 *       200:
 *         description: Test card created successfully
 */
router.post('/create-test-card', africastalkingController.createTestCard);

/**
 * @swagger
 * /api/africastalking/list-users:
 *   get:
 *     summary: List all users (development only)
 *     tags: [Africa's Talking]
 *     responses:
 *       200:
 *         description: Users list retrieved successfully
 */
router.get('/list-users', africastalkingController.listUsers);

/**
 * @swagger
 * /api/africastalking/list-cards:
 *   get:
 *     summary: List all cards (development only)
 *     tags: [Africa's Talking]
 *     responses:
 *       200:
 *         description: Cards list retrieved successfully
 */
router.get('/list-cards', africastalkingController.listCards);

/**
 * @swagger
 * /api/africastalking/reset-test-data:
 *   post:
 *     summary: Reset test data (development only)
 *     tags: [Africa's Talking]
 *     responses:
 *       200:
 *         description: Test data reset successfully
 */
router.post('/reset-test-data', africastalkingController.resetTestData);

/**
 * @swagger
 * /api/africastalking/simulate-ussd:
 *   post:
 *     summary: Simulate USSD flow (development only)
 *     tags: [Africa's Talking]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - steps
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+254711223344"
 *               steps:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["1", "1234", "1", "CARD123", "10", "1"]
 *     responses:
 *       200:
 *         description: USSD simulation completed successfully
 */
router.post('/simulate-ussd', africastalkingController.simulateUSSD);

module.exports = router;