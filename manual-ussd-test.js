const readline = require('readline');
const request = require('supertest');
const app = require('./src/app');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

class ManualUSSDTester {
  constructor() {
    this.phoneNumber = '254711223344';
    this.sessionId = 'manual-test-' + Date.now();
    this.currentInput = '';
  }

  async start() {
    console.log('📱 MANUAL USSD TESTER');
    console.log('='.repeat(40));
    console.log('Phone: ' + this.phoneNumber);
    console.log('Session: ' + this.sessionId);
    console.log('\nEnter USSD inputs step by step (e.g., "1", "1*1234")');
    console.log('Type "exit" to quit, "menu" to start over\n');
    
    await this.sendRequest('');
  }

  async sendRequest(input) {
    try {
      this.currentInput = input;
      
      const response = await request(app)
        .post('/api/africastalking/test-ussd')
        .send({
          phoneNumber: this.phoneNumber,
          text: input
        });

      if (response.body.success) {
        console.log('\n📞 USSD RESPONSE:');
        console.log('-'.repeat(40));
        console.log(response.body.formatted.message);
        console.log('-'.repeat(40));
        console.log(`Type: ${response.body.formatted.isTerminal ? 'END' : 'CON'}`);
        
        if (!response.body.formatted.isTerminal) {
          this.promptNextInput();
        } else {
          console.log('\n🏁 Session ended. Type "menu" to start over or "exit" to quit.');
          this.promptNextInput();
        }
      } else {
        console.log('❌ Error:', response.body.error);
        this.promptNextInput();
      }
    } catch (error) {
      console.log('❌ Request failed:', error.message);
      this.promptNextInput();
    }
  }

  promptNextInput() {
    rl.question('\n➡️  Enter next USSD input: ', (input) => {
      if (input.toLowerCase() === 'exit') {
        console.log('👋 Goodbye!');
        rl.close();
        return;
      }
      
      if (input.toLowerCase() === 'menu') {
        this.currentInput = '';
        this.sendRequest('');
        return;
      }

      if (input.toLowerCase() === 'back') {
        // Go back one level
        const inputs = this.currentInput.split('*');
        inputs.pop();
        this.currentInput = inputs.join('*');
        this.sendRequest(this.currentInput);
        return;
      }

      let newInput;
      if (this.currentInput === '') {
        newInput = input;
      } else {
        newInput = this.currentInput + '*' + input;
      }
      
      this.sendRequest(newInput);
    });
  }
}

// Check if server is running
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

async function startManualTest() {
  const serverRunning = await checkServer();
  
  if (serverRunning) {
    const tester = new ManualUSSDTester();
    tester.start();
  } else {
    console.log('❌ Server is not running on http://localhost:3000');
    console.log('\n💡 Please start the server first:');
    console.log('   npm run dev');
    console.log('\nThen run this test again.');
    process.exit(1);
  }
}

startManualTest();