require('dotenv').config();

const config = {
  development: {
    database: {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      name: process.env.DB_NAME || 'fuelpoa_dev',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password'
    },
    jwt: {
      secret: process.env.JWT_SECRET || 'dev-secret-key',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    },
    mpesa: {
      environment: 'sandbox' // Change to production when ready
    },
    sms: {
      enabled: process.env.SMS_ENABLED === 'true',
      testMode: true
    }
  },
  production: {
    database: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      name: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN
    },
    mpesa: {
      environment: 'production'
    },
    sms: {
      enabled: process.env.SMS_ENABLED === 'true',
      testMode: false
    }
  }
};

module.exports = config[process.env.NODE_ENV || 'development'];