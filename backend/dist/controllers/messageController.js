"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOnlineStatus = exports.markMessagesAsRead = exports.getUnreadMessagesBatch = exports.getUnreadMessages = exports.sendMessage = exports.getBookingMessages = void 0;
const prisma_1 = require("../lib/prisma");
const socket_1 = require("../socket");
const SUPABASE_PUBLIC_BASE = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET_NAME || "listings"}`;
const toPublicUrl = (filePath) => {
    if (!filePath)
        return null;
    return `${SUPABASE_PUBLIC_BASE}/${filePath}`;
};
// --- Fetch messages (Optimized for Cursor Pagination)
const getBookingMessages = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { bookingId } = req.params;
        // Use a much larger limit for fast chat loading, capped at 100
        const limit = Math.min(Number((_a = req.query.limit) !== null && _a !== void 0 ? _a : 50), 100);
        const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
        // Fetch N+1 messages in DESC order (latest first)
        const messages = yield prisma_1.prisma.message.findMany(Object.assign(Object.assign({ where: { bookingId }, orderBy: { createdAt: "desc" }, take: limit + 1 }, (cursor && {
            cursor: { id: cursor },
            skip: 1,
        })), { include: {
                sender: { select: { id: true, name: true, profilePicture: true } },
                receiver: { select: { id: true, name: true, profilePicture: true } },
            } }));
        // Determine if there are more messages
        const hasMore = messages.length > limit;
        const messagesToSend = hasMore ? messages.slice(0, limit) : messages;
        // Reverse the order back to 'asc' for client display (oldest first)
        messagesToSend.reverse();
        // Convert profile pictures to public URLs
        const messagesWithPublicPics = messagesToSend.map((msg) => (Object.assign(Object.assign({}, msg), { sender: Object.assign(Object.assign({}, msg.sender), { profilePicture: toPublicUrl(msg.sender.profilePicture) }), receiver: Object.assign(Object.assign({}, msg.receiver), { profilePicture: toPublicUrl(msg.receiver.profilePicture) }) })));
        res.json({
            messages: messagesWithPublicPics,
            hasMore,
            // The cursor for the next page is the ID of the oldest message sent in this batch
            nextCursor: hasMore ? messages[limit].id : null,
        });
    }
    catch (err) {
        console.error("❌ getBookingMessages error:", err);
        res.status(500).json({ error: "Failed to fetch messages" });
    }
});
exports.getBookingMessages = getBookingMessages;
// --- Send message (HTTP fallback - pure HTTP, no socket emits)
const sendMessage = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const { bookingId, receiverId, content } = req.body;
        const senderId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!senderId)
            return res.status(401).json({ error: "User not authenticated" });
        if (!bookingId || !receiverId || !content)
            return res.status(400).json({ error: "Missing fields" });
        // Persist message
        const savedMessage = yield prisma_1.prisma.message.create({
            data: { bookingId, senderId, receiverId, content },
            include: {
                sender: { select: { id: true, name: true, profilePicture: true } },
                receiver: { select: { id: true, name: true, profilePicture: true } },
            },
        });
        // Convert profile pictures to public URLs
        const messageWithUrls = Object.assign(Object.assign({}, savedMessage), { sender: Object.assign(Object.assign({}, savedMessage.sender), { profilePicture: toPublicUrl(savedMessage.sender.profilePicture) }), receiver: Object.assign(Object.assign({}, savedMessage.receiver), { profilePicture: toPublicUrl(savedMessage.receiver.profilePicture) }), createdAt: savedMessage.createdAt.toISOString(), updatedAt: savedMessage.updatedAt.toISOString(), readAt: ((_b = savedMessage.readAt) === null || _b === void 0 ? void 0 : _b.toISOString()) || null });
        res.status(201).json({ success: true, message: messageWithUrls });
    }
    catch (err) {
        console.error("❌ sendMessage HTTP error:", err);
        res.status(500).json({ error: "Failed to send message" });
    }
});
exports.sendMessage = sendMessage;
// --- Get unread count for a single booking
const getUnreadMessages = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { bookingId } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ error: "User not authenticated" });
        const count = yield prisma_1.prisma.message.count({
            where: { bookingId, receiverId: userId, read: false },
        });
        res.json({ bookingId, unreadCount: count });
    }
    catch (err) {
        console.error("❌ getUnreadMessages error:", err);
        res.status(500).json({ error: "Failed to fetch unread count" });
    }
});
exports.getUnreadMessages = getUnreadMessages;
// --- Batch unread counts
const getUnreadMessagesBatch = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { bookingIds } = req.body;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ error: "User not authenticated" });
        if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
            return res.json([]);
        }
        const counts = yield prisma_1.prisma.message.groupBy({
            by: ["bookingId"],
            where: {
                bookingId: { in: bookingIds },
                receiverId: userId,
                read: false,
            },
            _count: { id: true },
        });
        const result = bookingIds.map((id) => {
            var _a, _b;
            return ({
                bookingId: id,
                unreadCount: (_b = (_a = counts.find((c) => c.bookingId === id)) === null || _a === void 0 ? void 0 : _a._count.id) !== null && _b !== void 0 ? _b : 0,
            });
        });
        res.json(result);
    }
    catch (err) {
        console.error("❌ getUnreadMessagesBatch error:", err);
        res.status(500).json({ error: "Failed to fetch unread counts" });
    }
});
exports.getUnreadMessagesBatch = getUnreadMessagesBatch;
// --- Mark messages as read (awaited — no more fire-and-forget)
const markMessagesAsRead = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { bookingId } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ error: "User not authenticated" });
        yield prisma_1.prisma.message.updateMany({
            where: { bookingId, receiverId: userId, read: false },
            data: { read: true, readAt: new Date() },
        });
        res.json({ success: true });
    }
    catch (err) {
        console.error("❌ markMessagesAsRead error:", err);
        res.status(500).json({ error: "Failed to mark messages as read" });
    }
});
exports.markMessagesAsRead = markMessagesAsRead;
// --- Get online status (logs removed)
const getOnlineStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        const isOnline = socket_1.activeUsers.has(userId);
        const ls = socket_1.lastSeen.get(userId) || null;
        res.json({ userId, isOnline, lastSeen: ls });
    }
    catch (err) {
        console.error("❌ getOnlineStatus error:", err);
        res.status(500).json({ error: "Failed to fetch online status" });
    }
});
exports.getOnlineStatus = getOnlineStatus;
