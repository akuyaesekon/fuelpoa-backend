const { query } = require('../config/database');

class Loyalty {
  static async awardPoints(loyaltyData) {
    const { user_id, transaction_id, points_awarded, cumulative_litres } = loyaltyData;
    
    const result = await query(
      `INSERT INTO loyalty_logs (user_id, transaction_id, points_awarded, cumulative_litres) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [user_id, transaction_id, points_awarded, cumulative_litres]
    );
    
    return result.rows[0];
  }

  static async getUserLoyaltySummary(userId) {
    const result = await query(
      `SELECT 
        SUM(points_awarded) as total_points_earned,
        MAX(cumulative_litres) as total_litres,
        COUNT(*) as transactions_count
       FROM loyalty_logs 
       WHERE user_id = $1`,
      [userId]
    );
    
    return result.rows[0];
  }

  static async getLoyaltyHistory(userId, limit = 10) {
    const result = await query(
      `SELECT ll.*, ft.amount, ft.litres, s.name as station_name
       FROM loyalty_logs ll
       LEFT JOIN fuel_transactions ft ON ll.transaction_id = ft.id
       LEFT JOIN stations s ON ft.station_id = s.id
       WHERE ll.user_id = $1
       ORDER BY ll.created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    
    return result.rows;
  }

  static async getTotalLitres(userId) {
    const result = await query(
      'SELECT MAX(cumulative_litres) as total_litres FROM loyalty_logs WHERE user_id = $1',
      [userId]
    );
    
    return result.rows[0]?.total_litres || 0;
  }
}

module.exports = Loyalty;