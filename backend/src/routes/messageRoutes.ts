import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  getBookingMessages,
  sendMessage,
  getUnreadMessages,
  markMessagesAsRead,
  getUnreadMessagesBatch,
  getOnlineStatus,
} from "../controllers/messageController";
import { authenticateToken, AuthRequest } from "../middleware/authMiddleware";
import { csrfProtection } from "../middleware/csrfMiddleware";

const router = Router({ mergeParams: true });

// Per-user, per-minute rate limits
export const readLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // 120 read requests per minute
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? (req as any).ip,
  message: { message: "Too many read requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

export const markReadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 mark-read requests per minute
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? (req as any).ip,
  message: { message: "Too many mark-read requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

export const sendLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 send requests per minute
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? (req as any).ip,
  message: { message: "Too many send requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// Get all messages for a booking
router.get("/:bookingId/messages", authenticateToken, readLimiter, getBookingMessages);

// Send a message for a booking
router.post("/:bookingId/messages", authenticateToken, csrfProtection, sendLimiter, sendMessage);

// Get unread messages for a booking
router.get("/:bookingId/messages/unread", authenticateToken, readLimiter, getUnreadMessages);

// Mark messages as read
router.patch(
  "/:bookingId/messages/read",
  authenticateToken,
  csrfProtection,
  markReadLimiter,
  markMessagesAsRead
);

// Batch unread messages (optional)
router.post(
  "/unread/batch",
  authenticateToken,
  readLimiter,
  getUnreadMessagesBatch
);

// Online status
router.get("/online-status/:userId", authenticateToken, readLimiter, getOnlineStatus);

export default router;
