"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const rateLimitMiddleware_1 = require("../middleware/rateLimitMiddleware");
const router = (0, express_1.Router)();
// Public Routes
router.post("/register", rateLimitMiddleware_1.registerLimiter, authController_1.register);
router.post("/login", rateLimitMiddleware_1.loginLimiter, authController_1.login);
// Protected Routes (These require a valid token)
router.get("/me", authMiddleware_1.authenticateToken, authController_1.getMe);
router.post("/logout", authMiddleware_1.authenticateToken, authController_1.logout);
exports.default = router;
