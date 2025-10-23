const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FuelPoa Backend API',
      version: '1.0.0',
      description: 'Complete Fuel Management System API Documentation',
      contact: {
        name: 'FuelPoa API Support',
        email: 'support@fuelpoa.com'
      },
      license: {
        name: 'MIT',
        url: 'https://spdx.org/licenses/MIT.html'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.fuelpoa.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          required: ['name', 'national_id', 'phone', 'password', 'role'],
          properties: {
            id: {
              type: 'integer',
              description: 'User ID'
            },
            name: {
              type: 'string',
              description: 'Full name of the user'
            },
            national_id: {
              type: 'string',
              description: 'National ID number'
            },
            phone: {
              type: 'string',
              description: 'Phone number in E.164 format'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email address'
            },
            role: {
              type: 'string',
              enum: ['customer', 'attendant', 'admin'],
              description: 'User role'
            },
            is_active: {
              type: 'boolean',
              description: 'Whether the user account is active'
            }
          }
        },
        Wallet: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Wallet ID'
            },
            user_id: {
              type: 'integer',
              description: 'User ID'
            },
            balance: {
              type: 'number',
              format: 'float',
              description: 'Current wallet balance in KES'
            },
            loyalty_points: {
              type: 'integer',
              description: 'Loyalty points balance'
            }
          }
        },
        Card: {
          type: 'object',
          properties: {
            card_id: {
              type: 'string',
              description: 'Unique card identifier'
            },
            status: {
              type: 'string',
              enum: ['inactive', 'active', 'blocked'],
              description: 'Card status'
            },
            fuel_limit: {
              type: 'number',
              format: 'float',
              description: 'Maximum fuel limit in KES'
            }
          }
        },
        Transaction: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Transaction ID'
            },
            card_id: {
              type: 'string',
              description: 'Card ID used for transaction'
            },
            station_id: {
              type: 'integer',
              description: 'Station ID where transaction occurred'
            },
            litres: {
              type: 'number',
              format: 'float',
              description: 'Fuel quantity in litres'
            },
            amount: {
              type: 'number',
              format: 'float',
              description: 'Transaction amount in KES'
            },
            status: {
              type: 'string',
              enum: ['pending', 'completed', 'failed'],
              description: 'Transaction status'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              description: 'Error message'
            }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean'
            },
            message: {
              type: 'string'
            },
            data: {
              type: 'object',
              description: 'Response data'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'], // Path to the API routes
};

const specs = swaggerJsdoc(options);

module.exports = {
  specs,
  swaggerUi
};