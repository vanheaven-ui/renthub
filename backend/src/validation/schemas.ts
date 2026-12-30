import { z } from 'zod';

// Auth validation schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Listing validation schemas
export const createListingSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(100, 'Title must be less than 100 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters').max(2000, 'Description must be less than 2000 characters'),
  pricePerDay: z.number().min(0, 'Price must be non-negative').max(10000000, 'Price must be less than 10,000,000'),
  location: z.string().min(2, 'Location must be at least 2 characters'),
  category: z.string().optional(),
  rules: z.string().optional(),
});

export const updateListingSchema = createListingSchema.partial();

// Booking validation schemas
export const createBookingSchema = z.object({
  listingId: z.string().uuid('Invalid listing ID'),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end date'),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELED', 'COMPLETED'], 'Invalid booking status'),
});

export const updateBookingDatesSchema = z.object({
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end date'),
});

// Payment validation schemas
export const initiatePaymentSchema = z.object({
  bookingId: z.string().uuid('Invalid booking ID'),
  amount: z.number().positive('Amount must be positive'),
  currency: z.string().default('UGX'),
});

export const verifyOtpSchema = z.object({
  bookingId: z.string().uuid('Invalid booking ID'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

export const generateOtpSchema = z.object({
  bookingId: z.string().uuid('Invalid booking ID'),
});

// Message validation schemas
export const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(1000, 'Message must be less than 1000 characters'),
});

// AI validation schemas
export const askExpertSchema = z.object({
  question: z.string().min(5, 'Question must be at least 5 characters').max(500, 'Question must be less than 500 characters'),
  listingId: z.string().uuid('Invalid listing ID').optional(),
});

export const generateDescriptionSchema = z.object({
  basicDetails: z.string().min(10, 'Basic details must be at least 10 characters').max(1000, 'Basic details must be less than 1000 characters'),
});

// Review validation schemas
export const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  comment: z.string().max(500, 'Comment must be less than 500 characters').optional(),
});
