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

// Rate limits
const messageLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many message requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Get all messages for a booking
router.get("/:bookingId/messages", authenticateToken, messageLimiter, getBookingMessages);

// Send a message for a booking
router.post("/:bookingId/messages", authenticateToken, csrfProtection, messageLimiter, sendMessage);

// Get unread messages for a booking
router.get("/:bookingId/messages/unread", authenticateToken, messageLimiter, getUnreadMessages);

// Mark messages as read
router.patch(
  "/:bookingId/messages/read",
  authenticateToken,
  csrfProtection,
  messageLimiter,
  markMessagesAsRead
);

// Batch unread messages (optional)
router.post(
  "/unread/batch",
  authenticateToken,
  messageLimiter,
  getUnreadMessagesBatch
);

// Online status
router.get("/online-status/:userId", authenticateToken, messageLimiter, getOnlineStatus);

export default router;
