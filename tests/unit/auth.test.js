const request = require('supertest');
const app = require('../../src/app');
const { query } = require('../../src/config/database');

describe('Authentication API', () => {
  beforeEach(async () => {
    // Clean up test data
    await query('DELETE FROM users WHERE email LIKE $1', ['%test%']);
  });

  describe('POST /api/auth/register', () => {
    it('should register a new customer', async () => {
      const userData = {
        name: 'Test User',
        national_id: '12345678',
        phone: '254712345678',
        email: 'test@example.com',
        password: 'password123',
        role: 'customer'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user.phone).toBe(userData.phone);
      expect(response.body.data.user.role).toBe('customer');
      expect(response.body.data).toHaveProperty('token');
    });

    it('should not register user with duplicate phone', async () => {
      const userData = {
        name: 'Test User',
        national_id: '12345678',
        phone: '254712345678',
        email: 'test@example.com',
        password: 'password123',
        role: 'customer'
      };

      // First registration
      await request(app).post('/api/auth/register').send(userData);

      // Second registration with same phone
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...userData, email: 'test2@example.com' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user with valid credentials', async () => {
      const userData = {
        name: 'Test User',
        national_id: '12345678',
        phone: '254712345678',
        email: 'test@example.com',
        password: 'password123',
        role: 'customer'
      };

      // Register first
      await request(app).post('/api/auth/register').send(userData);

      // Then login
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: userData.phone,
          password: userData.password
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.phone).toBe(userData.phone);
      expect(response.body.data).toHaveProperty('token');
    });

    it('should not login with invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '254712345678',
          password: 'wrongpassword'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });
  });
});