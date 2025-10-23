const express = require('express');
const { 
  dailyReconciliation, 
  getReconciliationReport, 
  sendDailyReport,
  getFinancialSummary 
} = require('../controllers/reconciliationController');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/daily', auth, authorize('admin'), dailyReconciliation);
router.get('/report', auth, authorize('admin'), getReconciliationReport);
router.post('/send-report', auth, authorize('admin'), sendDailyReport);
router.get('/financial-summary', auth, authorize('admin'), getFinancialSummary);

module.exports = router;