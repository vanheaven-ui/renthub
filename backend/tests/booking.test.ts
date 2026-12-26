import { describe, it, expect, beforeEach } from '@jest/globals';
import { validateBooking, BookingValidationInput } from '../src/controllers/bookingController';

describe('Booking Rules Tests', () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  describe('validateBooking - tests real app code', () => {
    it('should pass validation for valid booking', () => {
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).toBeNull();
    });

    it('should reject invalid date range (end before start)', () => {
      const input: BookingValidationInput = {
        startDate: dayAfterTomorrow.toISOString(),
        endDate: tomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).not.toBeNull();
      expect(error?.field).toBe('dates');
      expect(error?.message).toBe('Invalid booking dates.');
    });

    it('should reject booking for past date', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const input: BookingValidationInput = {
        startDate: yesterday.toISOString(),
        endDate: tomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).not.toBeNull();
      expect(error?.field).toBe('startDate');
    });

    it('should reject booking for unapproved listing', () => {
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'SUSPENDED',
      };

      const error = validateBooking(input);
      expect(error).not.toBeNull();
      expect(error?.field).toBe('status');
      expect(error?.message).toBe('Listing is not available for booking.');
    });

    it('should allow booking for approved listing', () => {
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).toBeNull();
    });

    it('should prevent owner from booking their own listing', () => {
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'owner123',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).not.toBeNull();
      expect(error?.field).toBe('owner');
    });

    it('should allow different users to book', () => {
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'APPROVED',
      };

      const error = validateBooking(input);
      expect(error).toBeNull();
    });
  });

  describe('Test demonstrates status check is enforced', () => {
    it('should FAIL this test if status check is removed from validateBooking', () => {
      // This test proves the status check exists and works
      // If the status check is removed from validateBooking, this test will fail
      
      const input: BookingValidationInput = {
        startDate: tomorrow.toISOString(),
        endDate: dayAfterTomorrow.toISOString(),
        listingOwnerId: 'owner123',
        renterId: 'renter456',
        listingStatus: 'SUSPENDED', // NOT APPROVED
      };

      const error = validateBooking(input);
      
      // This assertion will fail if status check is removed
      expect(error).not.toBeNull();
      expect(error?.field).toBe('status');
    });
  });
});
