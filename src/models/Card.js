const { query } = require('../config/database');
const bcrypt = require('bcryptjs');

class Card {
  static async create(cardData) {
    const { card_id, pin, customer_id, fuel_limit } = cardData;
    
    const pinHash = await bcrypt.hash(pin, 10);
    
    const result = await query(
      `INSERT INTO cards (card_id, pin_hash, customer_id, fuel_limit) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [card_id, pinHash, customer_id, fuel_limit]
    );
    
    return result.rows[0];
  }

  static async findByCardId(cardId) {
    const result = await query(
      `SELECT c.*, u.name as customer_name, u.phone as customer_phone 
       FROM cards c 
       JOIN users u ON c.customer_id = u.id 
       WHERE c.card_id = $1`,
      [cardId]
    );
    return result.rows[0];
  }

  static async activateCard(cardId) {
    const result = await query(
      `UPDATE cards SET status = 'active', activated_at = CURRENT_TIMESTAMP 
       WHERE card_id = $1 RETURNING *`,
      [cardId]
    );
    return result.rows[0];
  }

  static async verifyPin(cardId, pin) {
    const card = await this.findByCardId(cardId);
    if (!card) return false;
    
    return await bcrypt.compare(pin, card.pin_hash);
  }

  static async updateStatus(cardId, status) {
    const result = await query(
      'UPDATE cards SET status = $1 WHERE card_id = $2 RETURNING *',
      [status, cardId]
    );
    return result.rows[0];
  }
}

module.exports = Card;