"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const paymentController_1 = require("../controllers/paymentController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// ----------------- Routes -----------------
// Generate OTP for payment (sandbox/testing or pre-authorization)
router.post("/generate-otp", authMiddleware_1.authenticateToken, paymentController_1.generatePaymentOtp);
// Initiate real Mobile Money payment via Flutterwave
router.post("/initiate", authMiddleware_1.authenticateToken, paymentController_1.initiatePayment);
// Verify OTP entered by user
router.post("/verify-otp", authMiddleware_1.authenticateToken, paymentController_1.verifyOtp);
// Optional webhook route for Flutterwave (if needed in future)
// router.post("/webhook", handleWebhook);
exports.default = router;
