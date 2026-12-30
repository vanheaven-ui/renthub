import { Router } from "express";
import { register, login, logout, getMe } from "../controllers/authController";
import { authenticateToken } from "../middleware/authMiddleware";
import { csrfProtection } from "../middleware/csrfMiddleware";
import {
  loginLimiter,
  registerLimiter,
} from "../middleware/rateLimitMiddleware";
import { validateRequest } from "../middleware/validationMiddleware";
import { registerSchema, loginSchema } from "../validation/schemas";

const router = Router();

// Public Routes
router.post("/register", csrfProtection, registerLimiter, validateRequest(registerSchema), register);
router.post("/login", csrfProtection, loginLimiter, validateRequest(loginSchema), login);

// Protected Routes (These require a valid token)
router.get("/me", authenticateToken, getMe);
router.post("/logout", authenticateToken, csrfProtection, logout);

export default router;
