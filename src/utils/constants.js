module.exports = {
  ROLES: {
    CUSTOMER: 'customer',
    ATTENDANT: 'attendant',
    ADMIN: 'admin'
  },

  CARD_STATUS: {
    INACTIVE: 'inactive',
    ACTIVE: 'active',
    BLOCKED: 'blocked'
  },

  TRANSACTION_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    CANCELLED: 'cancelled'
  },

  TOPUP_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed'
  },

  LOYALTY: {
    POINTS_PER_HUNDRED_LITRES: 10,
    LITRES_THRESHOLD: 100,
    REDEMPTION_RATE: 0.1 // 1 point = KES 0.10
  },

  MPESA: {
    TRANSACTION_TYPES: {
      CUSTOMER_PAY_BILL_ONLINE: 'CustomerPayBillOnline',
      CUSTOMER_BUY_GOODS_ONLINE: 'CustomerBuyGoodsOnline'
    },
    RESPONSE_CODES: {
      SUCCESS: '0',
      INSUFFICIENT_FUNDS: '1',
      LESS_THAN_MINIMUM: '2',
      MORE_THAN_MAXIMUM: '3',
      WOULD_EXCEED_DAILY_LIMIT: '4',
      WOULD_EXCEED_BALANCE: '5',
      DEBIT_ACCOUNT_INVALID: '6',
      CREDIT_ACCOUNT_INVALID: '7',
      UNKNOWN_ERROR: '8',
      REVERSED: '11',
      REVERSAL_FAILED: '12',
      DUPLICATE: '13'
    }
  },

  USSD: {
    MAX_SESSION_LENGTH: 180, // seconds
    MAX_INPUT_LENGTH: 182 // characters
  },

  VALIDATION: {
    MIN_PASSWORD_LENGTH: 6,
    MAX_PASSWORD_LENGTH: 100,
    PHONE_LENGTH: 12, // 254xxxxxxxxx
    NATIONAL_ID_LENGTH: 20,
    CARD_ID_LENGTH: 50,
    MAX_NAME_LENGTH: 100,
    MAX_EMAIL_LENGTH: 100
  },

  LIMITS: {
    MIN_TOPUP_AMOUNT: 10,
    MAX_TOPUP_AMOUNT: 100000,
    MAX_FUEL_LIMIT: 50000,
    MAX_LITRES_PER_TRANSACTION: 500
  }
};