require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

// Test database connection on startup
const { query } = require('./src/config/database');

async function testDatabaseConnection() {
  try {
    const result = await query('SELECT NOW()');
    console.log('✅ Database connection successful');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
}

async function startServer() {
  // Test database connection first
  await testDatabaseConnection();
  
  // Start the server
  app.listen(PORT, () => {
    console.log(`🚀 FuelPoa Server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔗 Health check: https://824661ae8a3f.ngrok-free.app:${PORT}/health`);
    console.log(`🔗 API Base: https://824661ae8a3f.ngrok-free.app:${PORT}/api`);
  });
}

startServer().catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});