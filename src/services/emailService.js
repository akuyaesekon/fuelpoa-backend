const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Fixed: createTransport instead of createTransporter
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  async sendEmail(to, subject, html, text = null) {
    try {
      const mailOptions = {
        from: `"FuelPoa System" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
        text: text || this.htmlToText(html)
      };

      // In development, log instead of sending actual email
      if (process.env.NODE_ENV === 'development') {
        console.log('Email would be sent:', {
          to,
          subject,
          html
        });
        return { success: true, message: 'Email logged (development mode)' };
      }

      const result = await this.transporter.sendMail(mailOptions);
      return { success: true, messageId: result.messageId };

    } catch (error) {
      console.error('Email sending error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAdminReport(to, reportData) {
    const subject = `FuelPoa Daily Report - ${new Date().toLocaleDateString()}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; }
          .header { background: #2c3e50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .metric { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 5px; }
          .metric-value { font-size: 24px; font-weight: bold; color: #2c3e50; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>FuelPoa Daily Report</h1>
          <p>${new Date().toLocaleDateString()}</p>
        </div>
        <div class="content">
          <div class="metric">
            <h3>Total Sales</h3>
            <div class="metric-value">KES ${reportData.totalSales?.toLocaleString() || 0}</div>
          </div>
          <div class="metric">
            <h3>Total Top-ups</h3>
            <div class="metric-value">KES ${reportData.totalTopups?.toLocaleString() || 0}</div>
          </div>
          <div class="metric">
            <h3>Active Customers</h3>
            <div class="metric-value">${reportData.activeCustomers || 0}</div>
          </div>
          <div class="metric">
            <h3>Fuel Transactions</h3>
            <div class="metric-value">${reportData.transactionCount || 0}</div>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail(to, subject, html);
  }

  async sendTransactionReceipt(to, transactionData) {
    const subject = 'FuelPoa Transaction Receipt';
    
    const html = `
      <div>
        <h2>FuelPoa Transaction Receipt</h2>
        <p><strong>Transaction ID:</strong> ${transactionData.id}</p>
        <p><strong>Date:</strong> ${new Date(transactionData.created_at).toLocaleString()}</p>
        <p><strong>Station:</strong> ${transactionData.station_name}</p>
        <p><strong>Litres:</strong> ${transactionData.litres}L</p>
        <p><strong>Amount:</strong> KES ${transactionData.amount?.toLocaleString()}</p>
        <p><strong>Loyalty Points Awarded:</strong> ${transactionData.points_awarded || 0}</p>
        <br>
        <p>Thank you for choosing FuelPoa!</p>
      </div>
    `;

    return await this.sendEmail(to, subject, html);
  }

  htmlToText(html) {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

// Fixed: Proper singleton export
module.exports = new EmailService();