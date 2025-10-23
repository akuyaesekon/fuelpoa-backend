const request = require('supertest');
const app = require('./src/app');

async function testUSSDWithData() {
  console.log('📱 USSD TEST WITH PROPER TEST DATA\n');
  console.log('='.repeat(50));

  const testPhone = '254711223344';

  try {
    // Test 1: Main Menu
    console.log('1. MAIN MENU');
    console.log('-'.repeat(30));
    
    const mainMenu = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '' });

    console.log(`✅ ${mainMenu.body.success ? 'Success' : 'Failed'}`);
    console.log(`📋 ${mainMenu.body.formatted.message.split('\n')[0]}`);

    // Test 2: Balance Check (Should work now)
    console.log('\n2. BALANCE CHECK');
    console.log('-'.repeat(30));
    
    const balance = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '1*1234' });

    console.log(`✅ ${balance.body.success ? 'Success' : 'Failed'}`);
    if (balance.body.formatted.message.includes('KES')) {
      const lines = balance.body.formatted.message.split('\n');
      const walletLine = lines.find(line => line.includes('Wallet:'));
      const pointsLine = lines.find(line => line.includes('Points:'));
      console.log(`💰 ${walletLine || 'Balance shown'}`);
      console.log(`⭐ ${pointsLine || 'Points shown'}`);
    }

    // Test 3: Card Activation (FPC000003)
    console.log('\n3. CARD ACTIVATION');
    console.log('-'.repeat(30));
    
    const cardActivation = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '2*FPC000003*9012' });

    console.log(`✅ ${cardActivation.body.success ? 'Success' : 'Failed'}`);
    console.log(`💳 ${cardActivation.body.formatted.message.substring(0, 50)}...`);

    // Test 4: Fuel History
    console.log('\n4. FUEL HISTORY');
    console.log('-'.repeat(30));
    
    const history = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '3' });

    console.log(`✅ ${history.body.success ? 'Success' : 'Failed'}`);
    if (history.body.formatted.message.includes('Transactions')) {
      console.log(`📊 Shows transaction history`);
    }

    // Test 5: Wallet Top-up
    console.log('\n5. WALLET TOP-UP');
    console.log('-'.repeat(30));
    
    const topup = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '4*1000' });

    console.log(`✅ ${topup.body.success ? 'Success' : 'Failed'}`);
    if (topup.body.formatted.message.includes('successful')) {
      console.log(`💵 Top-up successful`);
    }

    // Test 6: Buy Fuel
    console.log('\n6. BUY FUEL');
    console.log('-'.repeat(30));
    
    const buyFuel = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '6*FPC000001*1234*10' });

    console.log(`✅ ${buyFuel.body.success ? 'Success' : 'Failed'}`);
    if (buyFuel.body.formatted.message.includes('successful')) {
      console.log(`⛽ Fuel purchase successful`);
    }

    // Test 7: Loyalty Points
    console.log('\n7. LOYALTY POINTS');
    console.log('-'.repeat(30));
    
    const loyalty = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '7' });

    console.log(`✅ ${loyalty.body.success ? 'Success' : 'Failed'}`);
    if (loyalty.body.formatted.message.includes('Points')) {
      console.log(`⭐ Shows loyalty points summary`);
    }

    // Test 8: Card Details
    console.log('\n8. CARD DETAILS');
    console.log('-'.repeat(30));
    
    const cardDetails = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({ phoneNumber: testPhone, text: '5' });

    console.log(`✅ ${cardDetails.body.success ? 'Success' : 'Failed'}`);
    if (cardDetails.body.formatted.message.includes('Cards')) {
      console.log(`💳 Shows user cards`);
    }

    console.log('\n🎉 USSD TEST WITH DATA COMPLETE!');

  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// Run the test if called directly
if (require.main === module) {
  testUSSDWithData();
}

module.exports = testUSSDWithData;