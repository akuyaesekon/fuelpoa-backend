const { query } = require('../../src/config/database');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
  try {
    const migrationFile = path.join(__dirname, '001_create_tables.sql');
    const sql = fs.readFileSync(migrationFile, 'utf8');
    
    await query(sql);
    console.log('Database migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();