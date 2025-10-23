const { query } = require('../config/database');

class Wallet {
  static async create(userId) {
    const result = await query(
      'INSERT INTO wallets (user_id) VALUES ($1) RETURNING *',
      [userId]
    );
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await query(
      'SELECT * FROM wallets WHERE user_id = $1',
      [userId]
    );
    return result.rows[0];
  }

  static async updateBalance(userId, amount) {
    const result = await query(
      'UPDATE wallets SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 RETURNING *',
      [amount, userId]
    );
    return result.rows[0];
  }

  static async updateLoyaltyPoints(userId, points) {
    const result = await query(
      'UPDATE wallets SET loyalty_points = loyalty_points + $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 RETURNING *',
      [points, userId]
    );
    return result.rows[0];
  }
}

module.exports = Wallet;