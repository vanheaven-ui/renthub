import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  initiatePayment,
  generatePaymentOtp,
  verifyOtp,
} from "../controllers/paymentController";
import { authenticateToken, AuthRequest } from "../middleware/authMiddleware";
import { csrfProtection } from "../middleware/csrfMiddleware";

const router = Router();

// Rate limits - strict for OTP operations
const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many OTP requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

const paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many payment requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

// ----------------- Routes -----------------

// Generate OTP for payment (sandbox/testing or pre-authorization)
router.post("/generate-otp", authenticateToken, csrfProtection, otpLimiter, generatePaymentOtp);

// Initiate real Mobile Money payment via Flutterwave
router.post("/initiate", authenticateToken, csrfProtection, paymentLimiter, initiatePayment);

// Verify OTP entered by user
router.post("/verify-otp", authenticateToken, csrfProtection, otpLimiter, verifyOtp);

// Optional webhook route for Flutterwave (if needed in future)
// router.post("/webhook", handleWebhook);

export default router;
