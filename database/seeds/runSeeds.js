const { query } = require('../../src/config/database');

async function runSeeds() {
  try {
    console.log('Running database seeds...');

    // Insert sample stations
    await query(`
      INSERT INTO stations (name, location, station_code) VALUES
      ('Nairobi West Station', 'Nairobi West, Nairobi', 'NBI-WEST'),
      ('Mombasa Road Station', 'Mombasa Road, Nairobi', 'NBI-MSA-RD'),
      ('Thika Road Station', 'Thika Road, Nairobi', 'NBI-THIKA-RD')
      ON CONFLICT (station_code) DO NOTHING
    `);

    // Insert sample admin user
    const adminPasswordHash = '$2a$12$LQv3c1yqBWVHxkd0L9kCZuLg5EiPbL2VQghgR7kSDsTDzZxZQZQZ.'; // password: admin123
    await query(`
      INSERT INTO users (name, national_id, phone, email, password_hash, role) VALUES
      ('System Admin', '00000000', '254700000000', 'admin@fuelpoa.com', $1, 'admin')
      ON CONFLICT (phone) DO NOTHING
    `, [adminPasswordHash]);

    console.log('Database seeds completed successfully');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

runSeeds();