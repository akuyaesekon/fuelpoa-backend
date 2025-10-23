const User = require('../models/User');
const Station = require('../models/Station');
const Card = require('../models/Card');
const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

exports.getDashboardStats = async (req, res) => {
  try {
    // Total users by role
    const usersStats = await query(`
      SELECT role, COUNT(*) as count 
      FROM users 
      WHERE is_active = true 
      GROUP BY role
    `);

    // Total stations
    const stationsStats = await query(`
      SELECT COUNT(*) as total_stations,
             SUM(CASE WHEN is_active THEN 1 ELSE 0 END) as active_stations
      FROM stations
    `);

    // Total cards
    const cardsStats = await query(`
      SELECT status, COUNT(*) as count 
      FROM cards 
      GROUP BY status
    `);

    // Today's transactions
    const today = new Date().toISOString().split('T')[0];
    const todayStats = await query(`
      SELECT 
        COUNT(*) as transactions_today,
        COALESCE(SUM(amount), 0) as sales_today,
        COALESCE(SUM(litres), 0) as litres_today
      FROM fuel_transactions 
      WHERE DATE(created_at) = $1 AND status = 'completed'
    `, [today]);

    // Wallet statistics
    const walletStats = await query(`
      SELECT 
        COALESCE(SUM(balance), 0) as total_balance,
        COALESCE(SUM(loyalty_points), 0) as total_points,
        COUNT(*) as active_wallets
      FROM wallets
    `);

    res.json({
      success: true,
      data: {
        users: usersStats.rows,
        stations: stationsStats.rows[0],
        cards: cardsStats.rows,
        today: todayStats.rows[0],
        wallets: walletStats.rows[0]
      }
    });

  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.manageUsers = async (req, res) => {
  try {
    const { action, userId, userData } = req.body;

    switch (action) {
      case 'create':
        // Create new user (admin/attendant)
        const newUser = await User.create({
          ...userData,
          password: 'temp123' // Should be generated and sent via email
        });
        
        // Create wallet if customer
        if (userData.role === 'customer') {
          await query(
            'INSERT INTO wallets (user_id) VALUES ($1)',
            [newUser.id]
          );
        }

        res.json({
          success: true,
          message: 'User created successfully',
          data: { user: newUser }
        });
        break;

      case 'update':
        const updatedUser = await query(
          `UPDATE users 
           SET name = $1, email = $2, role = $3, is_active = $4 
           WHERE id = $5 
           RETURNING id, name, email, role, is_active, created_at`,
          [userData.name, userData.email, userData.role, userData.is_active, userId]
        );

        res.json({
          success: true,
          message: 'User updated successfully',
          data: { user: updatedUser.rows[0] }
        });
        break;

      case 'deactivate':
        await query(
          'UPDATE users SET is_active = false WHERE id = $1',
          [userId]
        );

        res.json({
          success: true,
          message: 'User deactivated successfully'
        });
        break;

      default:
        res.status(400).json({
          success: false,
          message: 'Invalid action'
        });
    }

  } catch (error) {
    console.error('Manage users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.manageStations = async (req, res) => {
  try {
    const { action, stationId, stationData } = req.body;

    switch (action) {
      case 'create':
        const newStation = await Station.create(stationData);
        res.json({
          success: true,
          message: 'Station created successfully',
          data: { station: newStation }
        });
        break;

      case 'update':
        const updatedStation = await Station.update(stationId, stationData);
        res.json({
          success: true,
          message: 'Station updated successfully',
          data: { station: updatedStation }
        });
        break;

      case 'deactivate':
        await Station.deactivate(stationId);
        res.json({
          success: true,
          message: 'Station deactivated successfully'
        });
        break;

      default:
        res.status(400).json({
          success: false,
          message: 'Invalid action'
        });
    }

  } catch (error) {
    console.error('Manage stations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.manageCards = async (req, res) => {
  try {
    const { action, cardData, cardId } = req.body;

    switch (action) {
      case 'generate':
        // Generate multiple cards
        const { count, fuel_limit } = cardData;
        const generatedCards = [];

        for (let i = 0; i < count; i++) {
          const cardId = `FP${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
          const pin = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit PIN
          
          const card = await Card.create({
            card_id: cardId,
            pin: pin,
            customer_id: null, // Unassigned initially
            fuel_limit: fuel_limit || 0
          });

          generatedCards.push({
            card_id: card.card_id,
            pin: pin, // Only returned once during generation
            status: card.status
          });
        }

        res.json({
          success: true,
          message: `${count} cards generated successfully`,
          data: { cards: generatedCards }
        });
        break;

      case 'block':
        await Card.updateStatus(cardId, 'blocked');
        res.json({
          success: true,
          message: 'Card blocked successfully'
        });
        break;

      case 'unblock':
        await Card.updateStatus(cardId, 'active');
        res.json({
          success: true,
          message: 'Card unblocked successfully'
        });
        break;

      case 'reset':
        const newPin = Math.floor(1000 + Math.random() * 9000).toString();
        const pinHash = await bcrypt.hash(newPin, 10);
        
        await query(
          'UPDATE cards SET pin_hash = $1 WHERE card_id = $2',
          [pinHash, cardId]
        );

        res.json({
          success: true,
          message: 'Card PIN reset successfully',
          data: { new_pin: newPin }
        });
        break;

      default:
        res.status(400).json({
          success: false,
          message: 'Invalid action'
        });
    }

  } catch (error) {
    console.error('Manage cards error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getSystemReports = async (req, res) => {
  try {
    const { report_type, start_date, end_date, format = 'json' } = req.query;

    let reportData = {};

    switch (report_type) {
      case 'user_activity':
        reportData = await this.generateUserActivityReport(start_date, end_date);
        break;

      case 'station_performance':
        reportData = await this.generateStationPerformanceReport(start_date, end_date);
        break;

      case 'financial_summary':
        reportData = await this.generateFinancialSummaryReport(start_date, end_date);
        break;

      case 'card_usage':
        reportData = await this.generateCardUsageReport(start_date, end_date);
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid report type'
        });
    }

    if (format === 'csv') {
      // Convert to CSV format (simplified)
      const csv = this.convertToCSV(reportData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${report_type}_${start_date}_to_${end_date}.csv`);
      return res.send(csv);
    }

    res.json({
      success: true,
      data: reportData
    });

  } catch (error) {
    console.error('Get system reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Helper methods for reports
exports.generateUserActivityReport = async (startDate, endDate) => {
  const result = await query(`
    SELECT 
      u.id,
      u.name,
      u.phone,
      u.role,
      COUNT(ft.id) as transaction_count,
      COALESCE(SUM(ft.amount), 0) as total_spent,
      COALESCE(SUM(ft.litres), 0) as total_litres,
      w.loyalty_points
    FROM users u
    LEFT JOIN fuel_transactions ft ON u.id = ft.attendant_id OR u.id = (
      SELECT customer_id FROM cards WHERE card_id = ft.card_id
    )
    LEFT JOIN wallets w ON u.id = w.user_id
    WHERE u.created_at BETWEEN $1 AND $2
    GROUP BY u.id, u.name, u.phone, u.role, w.loyalty_points
    ORDER BY total_spent DESC
  `, [startDate, endDate]);

  return { users: result.rows };
};

exports.generateStationPerformanceReport = async (startDate, endDate) => {
  const result = await query(`
    SELECT 
      s.id,
      s.name,
      s.station_code,
      s.location,
      COUNT(ft.id) as transaction_count,
      COALESCE(SUM(ft.amount), 0) as total_sales,
      COALESCE(SUM(ft.litres), 0) as total_litres,
      COUNT(DISTINCT ft.attendant_id) as attendants_count
    FROM stations s
    LEFT JOIN fuel_transactions ft ON s.id = ft.station_id AND ft.created_at BETWEEN $1 AND $2
    GROUP BY s.id, s.name, s.station_code, s.location
    ORDER BY total_sales DESC
  `, [startDate, endDate]);

  return { stations: result.rows };
};

exports.generateFinancialSummaryReport = async (startDate, endDate) => {
  const salesResult = await query(`
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as transaction_count,
      COALESCE(SUM(amount), 0) as daily_sales,
      COALESCE(SUM(litres), 0) as daily_litres
    FROM fuel_transactions 
    WHERE created_at BETWEEN $1 AND $2 AND status = 'completed'
    GROUP BY DATE(created_at)
    ORDER BY date
  `, [startDate, endDate]);

  const topupsResult = await query(`
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as topup_count,
      COALESCE(SUM(amount), 0) as daily_topups
    FROM wallet_topups 
    WHERE created_at BETWEEN $1 AND $2 AND status = 'completed'
    GROUP BY DATE(created_at)
    ORDER BY date
  `, [startDate, endDate]);

  return {
    sales_trend: salesResult.rows,
    topups_trend: topupsResult.rows
  };
};

exports.generateCardUsageReport = async (startDate, endDate) => {
  const result = await query(`
    SELECT 
      c.card_id,
      c.status,
      c.fuel_limit,
      u.name as customer_name,
      u.phone as customer_phone,
      COUNT(ft.id) as usage_count,
      COALESCE(SUM(ft.amount), 0) as total_spent,
      COALESCE(SUM(ft.litres), 0) as total_litres,
      MAX(ft.created_at) as last_used
    FROM cards c
    LEFT JOIN users u ON c.customer_id = u.id
    LEFT JOIN fuel_transactions ft ON c.card_id = ft.card_id AND ft.created_at BETWEEN $1 AND $2
    GROUP BY c.card_id, c.status, c.fuel_limit, u.name, u.phone
    ORDER BY total_spent DESC
  `, [startDate, endDate]);

  return { cards: result.rows };
};

exports.convertToCSV = (data) => {
  if (!data || Object.keys(data).length === 0) return '';
  
  const firstKey = Object.keys(data)[0];
  const items = data[firstKey];
  
  if (!items || items.length === 0) return '';
  
  const headers = Object.keys(items[0]);
  const csvRows = [headers.join(',')];
  
  for (const item of items) {
    const values = headers.map(header => {
      const value = item[header] || '';
      return `"${String(value).replace(/"/g, '""')}"`;
    });
    csvRows.push(values.join(','));
  }
  
  return csvRows.join('\n');
};