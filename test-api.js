const request = require('supertest');
const app = require('./src/app');

async function testAPI() {
  console.log('🧪 Testing FuelPoa API...\n');

  // Test health endpoint
  console.log('1. Testing health endpoint...');
  const healthResponse = await request(app).get('/health');
  console.log(`   Status: ${healthResponse.status}`);
  console.log(`   Response: ${JSON.stringify(healthResponse.body)}\n`);

  // Test API base endpoint
  console.log('2. Testing API base endpoint...');
  const apiResponse = await request(app).get('/api');
  console.log(`   Status: ${apiResponse.status}`);
  console.log(`   Success: ${apiResponse.body.success}`);
  console.log(`   Message: ${apiResponse.body.message}\n`);

  // Test non-existent route
  console.log('3. Testing non-existent route...');
  const notFoundResponse = await request(app).get('/api/nonexistent');
  console.log(`   Status: ${notFoundResponse.status}`);
  console.log(`   Success: ${notFoundResponse.body.success}`);
  console.log(`   Message: ${notFoundResponse.body.message}\n`);

  console.log('✅ API testing completed!');
}

testAPI().catch(console.error);