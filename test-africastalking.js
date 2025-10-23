const request = require('supertest');
const app = require('./src/app');

async function testAfricasTalkingIntegration() {
  console.log('🌍 Testing Africa\'s Talking Integration\n');
  console.log('='.repeat(50));

  const testPhone = '254711223344';

  try {
    // Test 1: Service Status
    console.log('1. TESTING SERVICE STATUS');
    console.log('-'.repeat(30));

    const statusResponse = await request(app)
      .get('/api/africastalking/status');

    console.log(`✅ Service Status: ${statusResponse.body.success ? 'Success' : 'Failed'}`);
    if (statusResponse.body.success) {
      console.log(`   Enabled: ${statusResponse.body.data.enabled}`);
      console.log(`   Environment: ${statusResponse.body.data.environment}`);
    }

    // Test 2: USSD Test Endpoint
    console.log('\n2. TESTING USSD ENDPOINT');
    console.log('-'.repeat(30));

    const ussdTest = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({
        phoneNumber: testPhone,
        text: ''
      });

    console.log(`✅ USSD Test: ${ussdTest.body.success ? 'Success' : 'Failed'}`);
    if (ussdTest.body.success) {
      console.log(`   Response: ${ussdTest.body.formatted.message.substring(0, 50)}...`);
    }

    // Test 3: USSD Flow - Check Balance
    console.log('\n3. TESTING USSD BALANCE FLOW');
    console.log('-'.repeat(30));

    const balanceFlow = await request(app)
      .post('/api/africastalking/test-ussd')
      .send({
        phoneNumber: testPhone,
        text: '1'
      });

    console.log(`✅ Balance Flow: ${balanceFlow.body.success ? 'Success' : 'Failed'}`);
    if (balanceFlow.body.success) {
      console.log(`   PIN Prompt: ${balanceFlow.body.response.includes('Enter your PIN') ? 'Yes' : 'No'}`);
    }

    // Test 4: Africa's Talking Callback Simulation
    console.log('\n4. TESTING AFRICA\'S TALKING CALLBACK');
    console.log('-'.repeat(30));

    const callbackTest = await request(app)
      .post('/api/africastalking/ussd')
      .send({
        phoneNumber: testPhone,
        sessionId: 'test-session-' + Date.now(),
        serviceCode: '*384*12345#',
        text: '1'
      });

    console.log(`✅ Callback Test: Status ${callbackTest.status}`);
    console.log(`   Response Type: ${callbackTest.text.startsWith('CON') ? 'CON' : 'END'}`);

    // Test 5: SMS Delivery Report
    console.log('\n5. TESTING SMS DELIVERY REPORT');
    console.log('-'.repeat(30));

    const deliveryTest = await request(app)
      .post('/api/africastalking/sms-delivery')
      .send({
        id: '12345',
        status: 'Delivered',
        phoneNumber: testPhone
      });

    console.log(`✅ Delivery Report: ${deliveryTest.body.success ? 'Success' : 'Failed'}`);

    // Test 6: Send SMS
    console.log('\n6. TESTING SEND SMS');
    console.log('-'.repeat(30));

    const smsTest = await request(app)
      .post('/api/africastalking/send-sms')
      .send({
        to: testPhone,
        message: 'Test message from FuelPoa Africa\'s Talking integration'
      });

    console.log(`✅ Send SMS: ${smsTest.body.success ? 'Success' : 'Failed'}`);
    if (smsTest.body.success) {
      console.log(`   Simulated: ${smsTest.body.data.simulated ? 'Yes' : 'No'}`);
    }

    // Test 7: Complete USSD Menu Navigation
    console.log('\n7. TESTING COMPLETE USSD MENU');
    console.log('-'.repeat(30));

    const menuOptions = ['', '2', '3', '4', '5', '6', '7'];
    
    for (const option of menuOptions) {
      const menuTest = await request(app)
        .post('/api/africastalking/test-ussd')
        .send({
          phoneNumber: testPhone,
          text: option
        });

      console.log(`   Option "${option || 'Main'}": ${menuTest.body.success ? '✅' : '❌'}`);
    }

    console.log('\n🎉 Africa\'s Talking Integration Test Complete!');
    console.log('\n📋 Next Steps:');
    console.log('   1. Get Africa\'s Talking API credentials');
    console.log('   2. Configure USSD callback URL in Africa\'s Talking dashboard');
    console.log('   3. Test with real USSD code');
    console.log('   4. Set up production SMS shortcode');

  } catch (error) {
    console.log('❌ Test failed:', error.message);
    console.log('\n💡 Make sure all required files are created and the server is running.');
  }
}

// Check if server is running first
const http = require('http');

function checkServer() {
  return new Promise((resolve) => {
    const req = http.request('http://localhost:3000/health', (res) => {
      resolve(res.statusCode === 200);
    });

    req.on('error', () => {
      resolve(false);
    });

    req.end();
  });
}

async function runTest() {
  const serverRunning = await checkServer();
  
  if (serverRunning) {
    await testAfricasTalkingIntegration();
  } else {
    console.log('❌ Server is not running on http://localhost:3000');
    console.log('\n💡 Please start the server first:');
    console.log('   npm run dev');
    console.log('\nThen run this test again.');
  }
}

runTest();