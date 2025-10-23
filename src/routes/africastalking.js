const express = require('express');
const africastalkingController = require('../controllers/africastalkingController');

const router = express.Router();

/**
 * @swagger
 * /api/africastalking/ussd:
 *   post:
 *     summary: Africa's Talking USSD callback endpoint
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
 *                 example: "*384*12345#"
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

module.exports = router;