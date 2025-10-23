const Loyalty = require('../models/Loyalty');
const Wallet = require('../models/Wallet');
const smsService = require('./smsService');
const { query } = require('../config/database');

class LoyaltyService {
  constructor() {
    this.pointsPerHundredLitres = 10; // Configurable points
    this.litresThreshold = 100;
  }

  async processLoyaltyForTransaction(transactionId) {
    try {
      // Get transaction details
      const transaction = await query(
        `SELECT ft.*, c.customer_id, u.phone, u.name
         FROM fuel_transactions ft
         JOIN cards c ON ft.card_id = c.card_id
         JOIN users u ON c.customer_id = u.id
         WHERE ft.id = $1`,
        [transactionId]
      );

      if (!transaction.rows[0]) {
        throw new Error('Transaction not found');
      }

      const { customer_id, litres, amount } = transaction.rows[0];

      // Get current total litres for user
      const currentTotalLitres = await Loyalty.getTotalLitres(customer_id);
      const newTotalLitres = currentTotalLitres + parseFloat(litres);

      // Check if user has reached threshold
      const previousThreshold = Math.floor(currentTotalLitres / this.litresThreshold);
      const newThreshold = Math.floor(newTotalLitres / this.litresThreshold);

      if (newThreshold > previousThreshold) {
        const pointsToAward = (newThreshold - previousThreshold) * this.pointsPerHundredLitres;

        // Award loyalty points
        await Loyalty.awardPoints({
          user_id: customer_id,
          transaction_id: transactionId,
          points_awarded: pointsToAward,
          cumulative_litres: newTotalLitres
        });

        // Update wallet with loyalty points
        await Wallet.updateLoyaltyPoints(customer_id, pointsToAward);

        // Get user phone for notification
        const user = await query(
          'SELECT phone FROM users WHERE id = $1',
          [customer_id]
        );

        if (user.rows[0]) {
          // Get current loyalty points
          const wallet = await Wallet.findByUserId(customer_id);
          
          await smsService.sendLoyaltyPointsAlert(
            user.rows[0].phone,
            pointsToAward,
            wallet.loyalty_points
          );
        }

        return {
          awarded: true,
          points: pointsToAward,
          totalPoints: wallet.loyalty_points,
          totalLitres: newTotalLitres
        };
      }

      return {
        awarded: false,
        points: 0,
        totalLitres: newTotalLitres
      };

    } catch (error) {
      console.error('Loyalty processing error:', error);
      throw error;
    }
  }

  async getUserLoyaltySummary(userId) {
    return await Loyalty.getUserLoyaltySummary(userId);
  }

  async redeemPoints(userId, pointsToRedeem) {
    const wallet = await Wallet.findByUserId(userId);
    
    if (wallet.loyalty_points < pointsToRedeem) {
      throw new Error('Insufficient loyalty points');
    }

    // Convert points to monetary value (configurable rate)
    const redemptionRate = 0.1; // 1 point = KES 0.10
    const monetaryValue = pointsToRedeem * redemptionRate;

    // Deduct points and add to wallet balance
    await query('BEGIN');
    
    try {
      // Deduct loyalty points
      await query(
        'UPDATE wallets SET loyalty_points = loyalty_points - $1 WHERE user_id = $2',
        [pointsToRedeem, userId]
      );

      // Add to wallet balance
      await query(
        'UPDATE wallets SET balance = balance + $1 WHERE user_id = $2',
        [monetaryValue, userId]
      );

      // Log redemption
      await query(
        `INSERT INTO loyalty_redemptions (user_id, points_redeemed, monetary_value) 
         VALUES ($1, $2, $3)`,
        [userId, pointsToRedeem, monetaryValue]
      );

      await query('COMMIT');

      return {
        success: true,
        pointsRedeemed: pointsToRedeem,
        monetaryValue: monetaryValue,
        newBalance: wallet.balance + monetaryValue,
        newPoints: wallet.loyalty_points - pointsToRedeem
      };

    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  }
}

module.exports = new LoyaltyService();