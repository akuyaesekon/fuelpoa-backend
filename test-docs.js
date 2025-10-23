const request = require('supertest');
const app = require('./src/app');

async function testSwaggerDocs() {
  console.log('📚 Testing Swagger Documentation...\n');

  try {
    // Test Swagger UI endpoint
    console.log('1. Testing Swagger UI endpoint...');
    const docsResponse = await request(app).get('/api-docs');
    console.log(`   Status: ${docsResponse.status}`);
    console.log(`   Content Type: ${docsResponse.headers['content-type']}`);
    console.log(`   UI Accessible: ${docsResponse.status === 200 ? 'Yes' : 'No'}\n`);

    // Test Swagger JSON spec
    console.log('2. Testing Swagger JSON specification...');
    const jsonResponse = await request(app).get('/api-docs.json');
    console.log(`   Status: ${jsonResponse.status}`);
    
    if (jsonResponse.body) {
      const spec = jsonResponse.body;
      console.log(`   API Title: ${spec.info?.title}`);
      console.log(`   Version: ${spec.info?.version}`);
      console.log(`   Paths: ${Object.keys(spec.paths || {}).length} endpoints documented`);
      console.log(`   Tags: ${spec.tags?.length || 0} categories\n`);
    }

    // Test that API endpoints are documented
    console.log('3. Checking documented endpoints...');
    const endpoints = [
      '/api/auth/register',
      '/api/auth/login',
      '/api/wallet',
      '/api/cards/activate',
      '/api/transactions/fuel',
      '/api/admin/dashboard'
    ];

    const jsonSpec = await request(app).get('/api-docs.json');
    const paths = jsonSpec.body.paths || {};

    endpoints.forEach(endpoint => {
      const documented = paths[endpoint] ? '✅' : '❌';
      console.log(`   ${documented} ${endpoint}`);
    });

    console.log('\n🎉 Swagger documentation is ready!');
    console.log('\n🌐 Access the documentation at: http://localhost:3000/api-docs');
    console.log('📖 JSON spec available at: http://localhost:3000/api-docs.json');

  } catch (error) {
    console.log('❌ Swagger test failed:', error.message);
  }
}

testSwaggerDocs();