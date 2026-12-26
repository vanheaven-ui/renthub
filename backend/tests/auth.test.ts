import { describe, it, expect } from '@jest/globals';
import jwt from 'jsonwebtoken';

describe('Auth Tests', () => {
  const testSecret = 'test_secret_for_testing_only';

  describe('JWT Token Generation and Verification', () => {
    it('should generate and verify a valid token', () => {
      const payload = { userId: '123', email: 'test@example.com', role: 'RENTER' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });
      
      const decoded = jwt.verify(token, testSecret) as typeof payload;
      
      expect(decoded.userId).toBe('123');
      expect(decoded.email).toBe('test@example.com');
      expect(decoded.role).toBe('RENTER');
    });

    it('should reject an expired token', () => {
      const payload = { userId: '123', email: 'test@example.com' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '-1h' }); // Already expired
      
      expect(() => jwt.verify(token, testSecret)).toThrow();
    });

    it('should reject a token with wrong secret', () => {
      const payload = { userId: '123', email: 'test@example.com' };
      const token = jwt.sign(payload, 'wrong_secret', { expiresIn: '1h' });
      
      expect(() => jwt.verify(token, testSecret)).toThrow();
    });

    it('should include correct expiration in token', () => {
      const payload = { userId: '123', email: 'test@example.com' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });
      
      const decoded = jwt.verify(token, testSecret) as typeof payload & { exp: number };
      const now = Math.floor(Date.now() / 1000);
      
      expect(decoded.exp).toBeGreaterThan(now);
      expect(decoded.exp).toBeLessThan(now + 3600 + 10); // Within 1 hour + 10s buffer
    });
  });
});
