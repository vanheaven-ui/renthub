import { describe, it, expect } from '@jest/globals';
import { registerSchema, loginSchema, createBookingSchema, askExpertSchema } from '../src/validation/schemas';

describe('Zod Validation Schemas', () => {
  describe('registerSchema', () => {
    it('accepts valid registration data', () => {
      const validData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
      };
      expect(() => registerSchema.parse(validData)).not.toThrow();
    });

    it('rejects invalid email', () => {
      const invalidData = {
        email: 'not-an-email',
        password: 'password123',
      };
      expect(() => registerSchema.parse(invalidData)).toThrow();
    });

    it('rejects short password', () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'short',
      };
      expect(() => registerSchema.parse(invalidData)).toThrow();
    });
  });

  describe('loginSchema', () => {
    it('accepts valid login data', () => {
      const validData = {
        email: 'test@example.com',
        password: 'password123',
      };
      expect(() => loginSchema.parse(validData)).not.toThrow();
    });

    it('rejects missing password', () => {
      const invalidData = {
        email: 'test@example.com',
        password: '',
      };
      expect(() => loginSchema.parse(invalidData)).toThrow();
    });
  });

  describe('createBookingSchema', () => {
    it('accepts valid booking data', () => {
      const validData = {
        listingId: '550e8400-e29b-41d4-a716-446655440000',
        startDate: '2026-12-26',
        endDate: '2026-12-28',
      };
      expect(() => createBookingSchema.parse(validData)).not.toThrow();
    });

    it('rejects invalid UUID', () => {
      const invalidData = {
        listingId: 'not-a-uuid',
        startDate: '2026-12-26',
        endDate: '2026-12-28',
      };
      expect(() => createBookingSchema.parse(invalidData)).toThrow();
    });

    it('rejects invalid date', () => {
      const invalidData = {
        listingId: '550e8400-e29b-41d4-a716-446655440000',
        startDate: 'not-a-date',
        endDate: '2026-12-28',
      };
      expect(() => createBookingSchema.parse(invalidData)).toThrow();
    });
  });

  describe('askExpertSchema', () => {
    it('accepts valid question', () => {
      const validData = {
        question: 'How do I price my rental property?',
      };
      expect(() => askExpertSchema.parse(validData)).not.toThrow();
    });

    it('rejects short question', () => {
      const invalidData = {
        question: 'Hi',
      };
      expect(() => askExpertSchema.parse(invalidData)).toThrow();
    });

    it('rejects long question', () => {
      const invalidData = {
        question: 'a'.repeat(501),
      };
      expect(() => askExpertSchema.parse(invalidData)).toThrow();
    });
  });
});
