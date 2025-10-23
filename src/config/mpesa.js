require('dotenv').config();

module.exports = {
  businessShortCode: process.env.MPESA_BUSINESS_SHORTCODE,
  passkey: process.env.MPESA_PASSKEY,
  consumerKey: process.env.MPESA_CONSUMER_KEY,
  consumerSecret: process.env.MPESA_CONSUMER_SECRET,
  environment: process.env.MPESA_ENVIRONMENT,
  urls: {
    oauth: 'https://api.safaricom.co.ke/oauth/v1/generate',
    stkPush: 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
    stkPushQuery: 'https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query',
    reversal: 'https://api.safaricom.co.ke/mpesa/reversal/v1/request',
    transactionStatus: 'https://api.safaricom.co.ke/mpesa/transactionstatus/v1/query',
    accountBalance: 'https://api.safaricom.co.ke/mpesa/accountbalance/v1/query',
    c2bRegister: 'https://api.safaricom.co.ke/mpesa/c2b/v1/registerurl'
  }
};