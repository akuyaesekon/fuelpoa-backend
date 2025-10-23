const express = require('express');
const { 
  getDashboardStats, 
  manageUsers, 
  manageStations, 
  manageCards, 
  getSystemReports 
} = require('../controllers/adminController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(auth, authorize('admin'));

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: Admin access required
 */
router.get('/dashboard', getDashboardStats);

/**
 * @swagger
 * /api/admin/users:
 *   post:
 *     summary: Manage users (create, update, deactivate)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [create, update, deactivate]
 *                 example: create
 *               userId:
 *                 type: integer
 *                 description: Required for update and deactivate actions
 *               userData:
 *                 type: object
 *                 description: User data for create and update actions
 *     responses:
 *       200:
 *         description: User management action completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/users', manageUsers);

/**
 * @swagger
 * /api/admin/stations:
 *   post:
 *     summary: Manage fuel stations
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [create, update, deactivate]
 *                 example: create
 *               stationId:
 *                 type: integer
 *                 description: Required for update and deactivate actions
 *               stationData:
 *                 type: object
 *                 description: Station data for create and update actions
 *     responses:
 *       200:
 *         description: Station management action completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/stations', manageStations);

/**
 * @swagger
 * /api/admin/cards:
 *   post:
 *     summary: Manage fuel cards
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [generate, block, unblock, reset]
 *                 example: generate
 *               cardId:
 *                 type: string
 *                 description: Required for block, unblock, and reset actions
 *               cardData:
 *                 type: object
 *                 description: Card data for generate action
 *     responses:
 *       200:
 *         description: Card management action completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/cards', manageCards);

/**
 * @swagger
 * /api/admin/reports:
 *   get:
 *     summary: Generate system reports
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: report_type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [user_activity, station_performance, financial_summary, card_usage]
 *         description: Type of report to generate
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Report start date (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Report end date (YYYY-MM-DD)
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv]
 *           default: json
 *         description: Output format
 *     responses:
 *       200:
 *         description: Report generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Invalid report type or parameters
 */
router.get('/reports', getSystemReports);

module.exports = router;