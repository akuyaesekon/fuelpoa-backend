const { query } = require('../config/database');
const emailService = require('../services/emailService');

exports.dailyReconciliation = async (req, res) => {
  try {
    const { date } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];

    await query('BEGIN');

    try {
      // Get total sales for the day
      const salesResult = await query(
        `SELECT 
          COALESCE(SUM(amount), 0) as total_sales,
          COUNT(*) as transaction_count
         FROM fuel_transactions 
         WHERE DATE(created_at) = $1 AND status = 'completed'`,
        [targetDate]
      );

      // Get total top-ups for the day
      const topupsResult = await query(
        `SELECT 
          COALESCE(SUM(amount), 0) as total_topups,
          COUNT(*) as topup_count
         FROM wallet_topups 
         WHERE DATE(created_at) = $1 AND status = 'completed'`,
        [targetDate]
      );

      const totalSales = parseFloat(salesResult.rows[0].total_sales);
      const totalTopups = parseFloat(topupsResult.rows[0].total_topups);
      const variance = totalTopups - totalSales;

      // Create reconciliation record
      const reconciliation = await query(
        `INSERT INTO reconciliation_logs (reconciliation_date, total_sales, total_topups, variance) 
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [targetDate, totalSales, totalTopups, variance]
      );

      // Get station-wise breakdown
      const stationSales = await query(
        `SELECT 
          s.name as station_name,
          s.station_code,
          COUNT(ft.id) as transaction_count,
          COALESCE(SUM(ft.amount), 0) as total_sales,
          COALESCE(SUM(ft.litres), 0) as total_litres
         FROM stations s
         LEFT JOIN fuel_transactions ft ON s.id = ft.station_id AND DATE(ft.created_at) = $1 AND ft.status = 'completed'
         GROUP BY s.id, s.name, s.station_code
         ORDER BY total_sales DESC`,
        [targetDate]
      );

      await query('COMMIT');

      res.json({
        success: true,
        message: 'Daily reconciliation completed',
        data: {
          reconciliation: reconciliation.rows[0],
          summary: {
            transaction_count: salesResult.rows[0].transaction_count,
            topup_count: topupsResult.rows[0].topup_count,
            station_breakdown: stationSales.rows
          }
        }
      });

    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Reconciliation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getReconciliationReport = async (req, res) => {
  try {
    const { start_date, end_date, station_id } = req.query;

    let queryText = `
      SELECT rl.*,
        (SELECT COUNT(*) FROM fuel_transactions WHERE DATE(created_at) = rl.reconciliation_date AND status = 'completed') as transaction_count,
        (SELECT COUNT(*) FROM wallet_topups WHERE DATE(created_at) = rl.reconciliation_date AND status = 'completed') as topup_count
      FROM reconciliation_logs rl
      WHERE 1=1
    `;
    
    const queryParams = [];

    if (start_date) {
      queryText += ` AND rl.reconciliation_date >= $${queryParams.length + 1}`;
      queryParams.push(start_date);
    }

    if (end_date) {
      queryText += ` AND rl.reconciliation_date <= $${queryParams.length + 1}`;
      queryParams.push(end_date);
    }

    queryText += ' ORDER BY rl.reconciliation_date DESC LIMIT 30';

    const result = await query(queryText, queryParams);

    res.json({
      success: true,
      data: {
        reconciliations: result.rows,
        summary: {
          total_days: result.rows.length,
          avg_daily_sales: result.rows.reduce((sum, row) => sum + parseFloat(row.total_sales), 0) / result.rows.length,
          avg_daily_topups: result.rows.reduce((sum, row) => sum + parseFloat(row.total_topups), 0) / result.rows.length
        }
      }
    });

  } catch (error) {
    console.error('Get reconciliation report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.sendDailyReport = async (req, res) => {
  try {
    const { email } = req.body;

    // Get today's reconciliation data
    const today = new Date().toISOString().split('T')[0];
    
    const reconciliationResult = await query(
      `SELECT * FROM reconciliation_logs WHERE reconciliation_date = $1`,
      [today]
    );

    if (reconciliationResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No reconciliation data for today'
      });
    }

    const reconciliation = reconciliationResult.rows[0];

    // Get additional stats
    const activeCustomersResult = await query(
      `SELECT COUNT(DISTINCT customer_id) as active_customers 
       FROM fuel_transactions 
       WHERE DATE(created_at) = $1`,
      [today]
    );

    const reportData = {
      totalSales: reconciliation.total_sales,
      totalTopups: reconciliation.total_topups,
      activeCustomers: activeCustomersResult.rows[0].active_customers,
      transactionCount: reconciliation.transaction_count
    };

    // Send email
    const emailResult = await emailService.sendAdminReport(email, reportData);

    res.json({
      success: true,
      message: 'Daily report sent successfully',
      data: {
        email_result: emailResult
      }
    });

  } catch (error) {
    console.error('Send daily report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getFinancialSummary = async (req, res) => {
  try {
    const { period = 'month' } = req.query; // day, week, month, year

    let dateFilter = '';
    const currentDate = new Date();

    switch (period) {
      case 'day':
        dateFilter = `DATE(created_at) = '${currentDate.toISOString().split('T')[0]}'`;
        break;
      case 'week':
        dateFilter = `created_at >= date_trunc('week', CURRENT_DATE)`;
        break;
      case 'month':
        dateFilter = `created_at >= date_trunc('month', CURRENT_DATE)`;
        break;
      case 'year':
        dateFilter = `created_at >= date_trunc('year', CURRENT_DATE)`;
        break;
      default:
        dateFilter = `created_at >= date_trunc('month', CURRENT_DATE)`;
    }

    // Get financial summary
    const summaryQuery = `
      SELECT 
        (SELECT COALESCE(SUM(amount), 0) FROM fuel_transactions WHERE ${dateFilter} AND status = 'completed') as total_sales,
        (SELECT COALESCE(SUM(amount), 0) FROM wallet_topups WHERE ${dateFilter} AND status = 'completed') as total_topups,
        (SELECT COUNT(DISTINCT customer_id) FROM fuel_transactions WHERE ${dateFilter}) as active_customers,
        (SELECT COUNT(*) FROM fuel_transactions WHERE ${dateFilter} AND status = 'completed') as transaction_count,
        (SELECT COALESCE(SUM(litres), 0) FROM fuel_transactions WHERE ${dateFilter} AND status = 'completed') as total_litres
    `;

    const summaryResult = await query(summaryQuery);

    // Get top stations
    const topStationsQuery = `
      SELECT 
        s.name as station_name,
        COUNT(ft.id) as transaction_count,
        COALESCE(SUM(ft.amount), 0) as total_sales
      FROM stations s
      LEFT JOIN fuel_transactions ft ON s.id = ft.station_id AND ${dateFilter} AND ft.status = 'completed'
      GROUP BY s.id, s.name
      ORDER BY total_sales DESC
      LIMIT 5
    `;

    const topStationsResult = await query(topStationsQuery);

    res.json({
      success: true,
      data: {
        period,
        summary: summaryResult.rows[0],
        top_stations: topStationsResult.rows
      }
    });

  } catch (error) {
    console.error('Get financial summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};