const axios = require('axios');
const moment = require('moment');
const { query } = require('../config/database');

class MpesaService {
  constructor() {
    this.consumerKey = process.env.MPESA_CONSUMER_KEY;
    this.consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    this.businessShortCode = process.env.MPESA_BUSINESS_SHORTCODE;
    this.passkey = process.env.MPESA_PASSKEY;
    this.environment = process.env.MPESA_ENVIRONMENT;
  }

  async getAccessToken() {
    try {
      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
      
      const response = await axios.get(
        'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
        {
          headers: {
            Authorization: `Basic ${auth}`
          }
        }
      );

      return response.data.access_token;
    } catch (error) {
      console.error('Error getting M-Pesa access token:', error.response?.data || error.message);
      throw new Error('Failed to get M-Pesa access token');
    }
  }

  async initiateSTKPush(phone, amount, reference) {
    try {
      const accessToken = await this.getAccessToken();
      
      const timestamp = moment().format('YYYYMMDDHHmmss');
      const password = Buffer.from(
        `${this.businessShortCode}${this.passkey}${timestamp}`
      ).toString('base64');

      const payload = {
        BusinessShortCode: this.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: this.businessShortCode,
        PhoneNumber: phone,
        CallBackURL: `${process.env.BASE_URL}/api/wallet/mpesa-callback`,
        AccountReference: reference,
        TransactionDesc: 'FuelPoa Wallet Topup'
      };

      const response = await axios.post(
        'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error initiating STK push:', error.response?.data || error.message);
      throw new Error('Failed to initiate M-Pesa payment');
    }
  }

  async handleCallback(callbackData) {
    try {
      const resultCode = callbackData.Body.stkCallback.ResultCode;
      const resultDesc = callbackData.Body.stkCallback.ResultDesc;
      
      if (resultCode === 0) {
        // Payment successful
        const callbackMetadata = callbackData.Body.stkCallback.CallbackMetadata;
        const metadata = callbackMetadata.Item.reduce((acc, item) => {
          acc[item.Name] = item.Value;
          return acc;
        }, {});

        const { Amount, MpesaReceiptNumber, PhoneNumber, TransactionDate } = metadata;

        // Update wallet topup status
        await query(
          `UPDATE wallet_topups 
           SET status = 'completed', mpesa_ref = $1 
           WHERE tx_id = $2`,
          [MpesaReceiptNumber, callbackData.Body.stkCallback.CheckoutRequestID]
        );

        // Update wallet balance
        const topup = await query(
          'SELECT user_id, amount FROM wallet_topups WHERE tx_id = $1',
          [callbackData.Body.stkCallback.CheckoutRequestID]
        );

        if (topup.rows[0]) {
          const { user_id, amount } = topup.rows[0];
          await query(
            'UPDATE wallets SET balance = balance + $1 WHERE user_id = $2',
            [amount, user_id]
          );
        }

        return { success: true, message: 'Payment processed successfully' };
      } else {
        // Payment failed
        await query(
          'UPDATE wallet_topups SET status = $1 WHERE tx_id = $2',
          ['failed', callbackData.Body.stkCallback.CheckoutRequestID]
        );

        return { success: false, message: resultDesc };
      }
    } catch (error) {
      console.error('Error handling M-Pesa callback:', error);
      throw new Error('Failed to process M-Pesa callback');
    }
  }
}

module.exports = new MpesaService();