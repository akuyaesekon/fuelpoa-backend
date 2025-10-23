const Card = require('../models/Card');
const { cardActivationValidation } = require('../middleware/validation');
const { query } = require('../config/database');

exports.activateCard = async (req, res) => {
  try {
    // Validate request data
    const { error } = cardActivationValidation(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { card_id, pin } = req.body;
    const customer_id = req.user.id;

    // Check if card exists
    const card = await Card.findByCardId(card_id);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }

    // Check if card is already active
    if (card.status === 'active') {
      return res.status(400).json({
        success: false,
        message: 'Card is already activated'
      });
    }

    // Verify PIN
    const isPinValid = await Card.verifyPin(card_id, pin);
    if (!isPinValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Check if card already assigned to another customer
    if (card.customer_id && card.customer_id !== customer_id) {
      return res.status(400).json({
        success: false,
        message: 'Card already assigned to another customer'
      });
    }

    // Activate card
    const activatedCard = await Card.activateCard(card_id);

    // If card wasn't assigned, assign it to current customer
    if (!card.customer_id) {
      await query(
        'UPDATE cards SET customer_id = $1 WHERE card_id = $2',
        [customer_id, card_id]
      );
    }

    res.json({
      success: true,
      message: 'Card activated successfully',
      data: {
        card: {
          card_id: activatedCard.card_id,
          status: activatedCard.status,
          activated_at: activatedCard.activated_at,
          fuel_limit: activatedCard.fuel_limit
        }
      }
    });

  } catch (error) {
    console.error('Card activation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getCardDetails = async (req, res) => {
  try {
    const { cardId } = req.params;

    const card = await Card.findByCardId(cardId);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }

    // Only allow card owner or admin to view details
    if (card.customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get recent transactions
    const transactions = await query(
      `SELECT ft.amount, ft.litres, ft.price_per_litre, s.name as station_name, ft.created_at 
       FROM fuel_transactions ft 
       JOIN stations s ON ft.station_id = s.id 
       WHERE ft.card_id = $1 
       ORDER BY ft.created_at DESC 
       LIMIT 5`,
      [cardId]
    );

    res.json({
      success: true,
      data: {
        card: {
          card_id: card.card_id,
          status: card.status,
          fuel_limit: card.fuel_limit,
          activated_at: card.activated_at,
          customer_name: card.customer_name
        },
        recent_transactions: transactions.rows
      }
    });

  } catch (error) {
    console.error('Get card details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.updateCardLimit = async (req, res) => {
  try {
    const { cardId } = req.params;
    const { fuel_limit } = req.body;

    // Validate fuel limit
    if (fuel_limit < 0) {
      return res.status(400).json({
        success: false,
        message: 'Fuel limit cannot be negative'
      });
    }

    const card = await Card.findByCardId(cardId);
    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Card not found'
      });
    }

    // Only allow card owner or admin to update limit
    if (card.customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const updatedCard = await query(
      'UPDATE cards SET fuel_limit = $1 WHERE card_id = $2 RETURNING *',
      [fuel_limit, cardId]
    );

    res.json({
      success: true,
      message: 'Card limit updated successfully',
      data: {
        card: updatedCard.rows[0]
      }
    });

  } catch (error) {
    console.error('Update card limit error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

exports.getUserCards = async (req, res) => {
  try {
    const userId = req.user.id;

    const cards = await query(
      `SELECT card_id, status, fuel_limit, activated_at, created_at 
       FROM cards 
       WHERE customer_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        cards: cards.rows
      }
    });

  } catch (error) {
    console.error('Get user cards error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};