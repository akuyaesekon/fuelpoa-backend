const { query } = require('./src/config/database');
const bcrypt = require('bcryptjs');

async function fixedSetupTestData() {
  console.log('🔧 FIXED USSD Test Data Setup...\n');

  try {
    // Check if user exists, if not create, if yes update
    const userCheck = await query(
      'SELECT id FROM users WHERE phone = $1',
      ['254711223344']
    );

    let userId;
    const passwordHash = await bcrypt.hash('test1234', 12);

    if (userCheck.rows.length === 0) {
      // Create new user
      const userResult = await query(
        `INSERT INTO users (name, national_id, phone, email, password_hash, role) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        ['USSD Test User', '123456789', '254711223344', 'ussd-test@fuelpoa.com', passwordHash, 'customer']
      );
      userId = userResult.rows[0].id;
      console.log('✅ New test user created:', userId);
    } else {
      // Update existing user
      userId = userCheck.rows[0].id;
      await query(
        `UPDATE users SET name = $1, email = $2, password_hash = $3 WHERE id = $4`,
        ['USSD Test User', 'ussd-test@fuelpoa.com', passwordHash, userId]
      );
      console.log('✅ Existing test user updated:', userId);
    }

    // Check if wallet exists, if not create, if yes update
    const walletCheck = await query(
      'SELECT id FROM wallets WHERE user_id = $1',
      [userId]
    );

    if (walletCheck.rows.length === 0) {
      await query(
        `INSERT INTO wallets (user_id, balance, loyalty_points) VALUES ($1, $2, $3)`,
        [userId, 5000.00, 150]
      );
      console.log('✅ New wallet created with KES 5000 + 150 points');
    } else {
      await query(
        `UPDATE wallets SET balance = $1, loyalty_points = $2 WHERE user_id = $3`,
        [5000.00, 150, userId]
      );
      console.log('✅ Wallet updated with KES 5000 + 150 points');
    }

    // Create/Update test cards
    const cards = [
      { card_id: 'FPC000001', pin: '1234', fuel_limit: 5000.00, customer_id: userId },
      { card_id: 'FPC000002', pin: '5678', fuel_limit: 10000.00, customer_id: userId },
      { card_id: 'FPC000003', pin: '9012', fuel_limit: 0.00, customer_id: null }
    ];

    for (const card of cards) {
      const pinHash = await bcrypt.hash(card.pin, 10);
      const cardCheck = await query(
        'SELECT card_id FROM cards WHERE card_id = $1',
        [card.card_id]
      );

      if (cardCheck.rows.length === 0) {
        await query(
          `INSERT INTO cards (card_id, pin_hash, customer_id, status, fuel_limit) 
           VALUES ($1, $2, $3, $4, $5)`,
          [card.card_id, pinHash, card.customer_id, card.customer_id ? 'active' : 'inactive', card.fuel_limit]
        );
        console.log(`✅ New card ${card.card_id} created (PIN: ${card.pin})`);
      } else {
        await query(
          `UPDATE cards SET pin_hash = $1, customer_id = $2, status = $3, fuel_limit = $4 WHERE card_id = $5`,
          [pinHash, card.customer_id, card.customer_id ? 'active' : 'inactive', card.fuel_limit, card.card_id]
        );
        console.log(`✅ Card ${card.card_id} updated (PIN: ${card.pin})`);
      }
    }

    // Create sample stations if they don't exist
    const stationCheck = await query('SELECT id FROM stations LIMIT 1');
    if (stationCheck.rows.length === 0) {
      await query(`
        INSERT INTO stations (name, location, station_code) VALUES
        ('Nairobi West Station', 'Nairobi West, Nairobi', 'NBI-WEST'),
        ('Mombasa Road Station', 'Mombasa Road, Nairobi', 'NBI-MSA-RD')
      `);
      console.log('✅ Sample stations created');
    } else {
      console.log('✅ Stations already exist');
    }

    // Create sample transactions - FIXED: Use proper parameter binding
    const transactionCheck = await query(
      'SELECT id FROM fuel_transactions WHERE card_id = $1 LIMIT 1',
      ['FPC000001']
    );

    if (transactionCheck.rows.length === 0) {
      await query(`
        INSERT INTO fuel_transactions (card_id, station_id, litres, price_per_litre, amount, status) 
        VALUES ($1, $2, $3, $4, $5, $6)
      `, ['FPC000001', 1, 15.5, 150.50, 2332.75, 'completed']);
      console.log('✅ Sample transactions created');
    } else {
      console.log('✅ Sample transactions already exist');
    }

    console.log('\n🎉 FIXED USSD Test Data Setup Complete!');
    console.log('\n🔑 Test Credentials:');
    console.log('   Phone: 254711223344');
    console.log('   Cards:');
    console.log('   - FPC000001 / 1234 (Active, Limit: KES 5000)');
    console.log('   - FPC000002 / 5678 (Active, Limit: KES 10000)');
    console.log('   - FPC000003 / 9012 (Inactive, No limit)');
    console.log('\n💰 Wallet: KES 5000 + 150 loyalty points');

  } catch (error) {
    console.log('❌ Fixed setup failed:', error.message);
    console.log('💡 Error details:', error);
  }
}

fixedSetupTestData();