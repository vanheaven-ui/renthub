"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const messageController_1 = require("../controllers/messageController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)({ mergeParams: true });
// Get all messages for a booking
router.get("/:bookingId/messages", authMiddleware_1.authenticateToken, messageController_1.getBookingMessages);
// Send a message for a booking
router.post("/:bookingId/messages", authMiddleware_1.authenticateToken, messageController_1.sendMessage);
// Get unread messages for a booking
router.get("/:bookingId/messages/unread", authMiddleware_1.authenticateToken, messageController_1.getUnreadMessages);
// Mark messages as read
router.patch("/:bookingId/messages/read", authMiddleware_1.authenticateToken, messageController_1.markMessagesAsRead);
// Batch unread messages (optional)
router.post("/unread/batch", authMiddleware_1.authenticateToken, messageController_1.getUnreadMessagesBatch);
// Online status
router.get("/online-status/:userId", authMiddleware_1.authenticateToken, messageController_1.getOnlineStatus);
exports.default = router;
