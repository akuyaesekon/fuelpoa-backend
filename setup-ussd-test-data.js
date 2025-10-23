const { query } = require('./src/config/database');
const bcrypt = require('bcryptjs');

async function setupTestData() {
  console.log('🔧 Setting up USSD Test Data...\n');

  try {
    // Create test user
    const passwordHash = await bcrypt.hash('test1234', 12);
    
    const userResult = await query(
      `INSERT INTO users (name, national_id, phone, email, password_hash, role) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       ON CONFLICT (phone) DO UPDATE SET 
         name = EXCLUDED.name,
         email = EXCLUDED.email,
         password_hash = EXCLUDED.password_hash
       RETURNING id`,
      ['USSD Test User', '123456789', '254711223344', 'ussd-test@fuelpoa.com', passwordHash, 'customer']
    );

    const userId = userResult.rows[0].id;
    console.log('✅ Test user created/updated:', userId);

    // Create wallet for user
    const walletResult = await query(
      `INSERT INTO wallets (user_id, balance, loyalty_points) 
       VALUES ($1, $2, $3) 
       ON CONFLICT (user_id) DO UPDATE SET 
         balance = EXCLUDED.balance,
         loyalty_points = EXCLUDED.loyalty_points
       RETURNING id`,
      [userId, 5000.00, 150]
    );

    console.log('✅ Wallet created/updated with KES 5000 balance and 150 loyalty points');

    // Create test cards
    const cards = [
      { card_id: 'FPC000001', pin: '1234', fuel_limit: 5000.00, customer_id: userId },
      { card_id: 'FPC000002', pin: '5678', fuel_limit: 10000.00, customer_id: userId },
      { card_id: 'FPC000003', pin: '9012', fuel_limit: 0.00, customer_id: null }
    ];

    for (const card of cards) {
      const pinHash = await bcrypt.hash(card.pin, 10);
      
      await query(
        `INSERT INTO cards (card_id, pin_hash, customer_id, status, fuel_limit) 
         VALUES ($1, $2, $3, $4, $5) 
         ON CONFLICT (card_id) DO UPDATE SET 
           pin_hash = EXCLUDED.pin_hash,
           customer_id = EXCLUDED.customer_id,
           status = EXCLUDED.status,
           fuel_limit = EXCLUDED.fuel_limit`,
        [card.card_id, pinHash, card.customer_id, card.customer_id ? 'active' : 'inactive', card.fuel_limit]
      );

      console.log(`✅ Card ${card.card_id} created/updated (PIN: ${card.pin})`);
    }

    // Create sample stations
    await query(`
      INSERT INTO stations (name, location, station_code) VALUES
      ('Nairobi West Station', 'Nairobi West, Nairobi', 'NBI-WEST'),
      ('Mombasa Road Station', 'Mombasa Road, Nairobi', 'NBI-MSA-RD')
      ON CONFLICT (station_code) DO NOTHING
    `);
    console.log('✅ Sample stations created');

    // Create sample transactions
    await query(`
      INSERT INTO fuel_transactions (card_id, station_id, litres, price_per_litre, amount, status) VALUES
      ('FPC000001', 1, 15.5, 150.50, 2332.75, 'completed'),
      ('FPC000001', 2, 20.0, 149.80, 2996.00, 'completed'),
      ('FPC000001', 1, 10.0, 151.20, 1512.00, 'completed')
      ON CONFLICT DO NOTHING
    `);
    console.log('✅ Sample transactions created');

    // Create loyalty logs
    await query(`
      INSERT INTO loyalty_logs (user_id, points_awarded, cumulative_litres) VALUES
      ($1, 10, 45.5)
      ON CONFLICT DO NOTHING
    `, [userId]);
    console.log('✅ Loyalty logs created');

    console.log('\n🎉 USSD Test Data Setup Complete!');
    console.log('\n🔑 Test Credentials:');
    console.log('   Phone: 254711223344');
    console.log('   Cards:');
    console.log('   - FPC000001 / 1234 (Active, Limit: KES 5000)');
    console.log('   - FPC000002 / 5678 (Active, Limit: KES 10000)');
    console.log('   - FPC000003 / 9012 (Inactive, No limit)');
    console.log('\n💰 Wallet: KES 5000 + 150 loyalty points');

  } catch (error) {
    console.log('❌ Setup failed:', error.message);
    console.log('💡 Make sure your database is running and migrations are applied');
  }
}

// Run setup if called directly
if (require.main === module) {
  setupTestData();
}

module.exports = setupTestData;