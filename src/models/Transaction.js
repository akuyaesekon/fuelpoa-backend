const { query } = require('../config/database');

class Transaction {
  static async createFuelTransaction(transactionData) {
    const { card_id, station_id, attendant_id, litres, price_per_litre, amount } = transactionData;
    
    const result = await query(
      `INSERT INTO fuel_transactions (card_id, station_id, attendant_id, litres, price_per_litre, amount) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [card_id, station_id, attendant_id, litres, price_per_litre, amount]
    );
    
    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
      `SELECT ft.*, s.name as station_name, u.name as attendant_name, c.customer_id
       FROM fuel_transactions ft
       LEFT JOIN stations s ON ft.station_id = s.id
       LEFT JOIN users u ON ft.attendant_id = u.id
       LEFT JOIN cards c ON ft.card_id = c.card_id
       WHERE ft.id = $1`,
      [id]
    );
    return result.rows[0];
  }

  static async findByCardId(cardId, limit = 10) {
    const result = await query(
      `SELECT ft.*, s.name as station_name 
       FROM fuel_transactions ft
       JOIN stations s ON ft.station_id = s.id
       WHERE ft.card_id = $1
       ORDER BY ft.created_at DESC
       LIMIT $2`,
      [cardId, limit]
    );
    return result.rows;
  }

  static async findByCustomerId(customerId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const result = await query(
      `SELECT ft.*, s.name as station_name 
       FROM fuel_transactions ft
       JOIN stations s ON ft.station_id = s.id
       JOIN cards c ON ft.card_id = c.card_id
       WHERE c.customer_id = $1
       ORDER BY ft.created_at DESC
       LIMIT $2 OFFSET $3`,
      [customerId, limit, offset]
    );
    
    const countResult = await query(
      `SELECT COUNT(*) 
       FROM fuel_transactions ft
       JOIN cards c ON ft.card_id = c.card_id
       WHERE c.customer_id = $1`,
      [customerId]
    );
    
    return {
      transactions: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      limit
    };
  }

  static async updateStatus(id, status) {
    const result = await query(
      'UPDATE fuel_transactions SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }

  static async getDailySales(stationId = null, date = null) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    let queryText = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as transaction_count,
        SUM(amount) as total_sales,
        SUM(litres) as total_litres,
        station_id
      FROM fuel_transactions 
      WHERE DATE(created_at) = $1 AND status = 'completed'
    `;
    
    const queryParams = [targetDate];
    
    if (stationId) {
      queryText += ' AND station_id = $2';
      queryParams.push(stationId);
    }
    
    queryText += ' GROUP BY DATE(created_at), station_id';
    
    const result = await query(queryText, queryParams);
    return result.rows;
  }
}

module.exports = Transaction;