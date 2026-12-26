"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = exports.initSocket = exports.lastSeen = exports.unreadCounts = exports.activeUsers = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const cookie = __importStar(require("cookie"));
const prisma_1 = require("./lib/prisma");
const jwt_1 = require("./lib/jwt");
const FRONTEND_URL = process.env.FRONTEND_URL;
if (!FRONTEND_URL) {
    if (process.env.NODE_ENV === "production") {
        throw new Error("FRONTEND_URL env var is required in production");
    }
    console.warn("FRONTEND_URL not set — defaulting to http://localhost:3000");
}
const SOCKET_ORIGIN = FRONTEND_URL || "http://localhost:3000";
const COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "token";
// Maps to track users and their sockets
exports.activeUsers = new Map(); // userId => socketIds
exports.unreadCounts = new Map(); // userId => bookingId => count
exports.lastSeen = new Map(); // userId => ISO string
let io;
// Helper to emit online status only to the other participant of a booking
const sendOnlineStatusToBooking = (bookingId, currentUserId, isOnline) => __awaiter(void 0, void 0, void 0, function* () {
    const booking = yield prisma_1.prisma.booking.findUnique({
        where: { id: bookingId },
        select: { ownerId: true, renterId: true },
    });
    if (!booking)
        return;
    const otherUserId = booking.ownerId === currentUserId ? booking.renterId : booking.ownerId;
    io.to(otherUserId).emit("userOnlineStatus", {
        userId: currentUserId,
        isOnline,
        lastSeen: isOnline ? null : new Date().toISOString(),
    });
});
const initSocket = (httpServer) => {
    if (io)
        return io;
    exports.io = io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: SOCKET_ORIGIN,
            credentials: true,
        },
        maxHttpBufferSize: 1e8,
        pingTimeout: 60000,
        pingInterval: 25000,
    });
    console.log("⚙️ Socket.IO initialized with origin:", SOCKET_ORIGIN);
    // --- Authentication Middleware
    io.use((socket, next) => {
        try {
            const cookies = socket.handshake.headers.cookie
                ? cookie.parse(socket.handshake.headers.cookie)
                : {};
            const token = cookies[COOKIE_NAME];
            if (!token)
                return next(new Error("Authentication error: No token"));
            const decoded = jsonwebtoken_1.default.verify(token, jwt_1.JWT_SECRET);
            socket.data.userId = decoded.userId;
            next();
        }
        catch (err) {
            console.error("[SOCKET] Auth error:", err);
            next(new Error("Authentication error"));
        }
    });
    io.on("connection", (socket) => {
        const userId = socket.data.userId;
        console.log(`🟢 User connected: ${userId} (socket ${socket.id})`);
        // Track user sockets
        if (!exports.activeUsers.has(userId))
            exports.activeUsers.set(userId, new Set());
        exports.activeUsers.get(userId).add(socket.id);
        socket.join(userId);
        // --- Typing Events
        const typingTimeouts = new Map();
        socket.on("typing", ({ bookingId }) => {
            if (!bookingId)
                return;
            socket.to(bookingId).emit("userTyping", { userId, bookingId });
            if (typingTimeouts.has(bookingId))
                clearTimeout(typingTimeouts.get(bookingId));
            const timeout = setTimeout(() => {
                socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
                typingTimeouts.delete(bookingId);
            }, 2000);
            typingTimeouts.set(bookingId, timeout);
        });
        socket.on("stopTyping", ({ bookingId }) => {
            if (!bookingId)
                return;
            if (typingTimeouts.has(bookingId)) {
                clearTimeout(typingTimeouts.get(bookingId));
                typingTimeouts.delete(bookingId);
            }
            socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
        });
        // --- Send Message
        socket.on("sendMessageSocket", (_a) => __awaiter(void 0, [_a], void 0, function* ({ bookingId, receiverId, content, tempId }) {
            var _b, _c;
            if (!bookingId || !receiverId || !content)
                return;
            const senderId = userId;
            try {
                // Persist message
                const savedMessage = yield prisma_1.prisma.message.create({
                    data: { bookingId, senderId, receiverId, content },
                    include: {
                        sender: {
                            select: { id: true, name: true, profilePicture: true },
                        },
                        receiver: {
                            select: { id: true, name: true, profilePicture: true },
                        },
                    },
                });
                const fullMessage = Object.assign(Object.assign({}, savedMessage), { createdAt: savedMessage.createdAt.toISOString(), updatedAt: savedMessage.updatedAt.toISOString(), readAt: ((_b = savedMessage.readAt) === null || _b === void 0 ? void 0 : _b.toISOString()) || null, delivered: true, temp: false });
                // Emit replace to sender only
                socket.emit("replaceTempMessage", {
                    tempId: tempId || savedMessage.id,
                    message: fullMessage,
                });
                // Emit full message to receivers only
                socket.to(bookingId).emit("newMessage", fullMessage);
                // Update unread counts
                if (receiverId !== senderId) {
                    if (!exports.unreadCounts.has(receiverId))
                        exports.unreadCounts.set(receiverId, new Map());
                    const count = ((_c = exports.unreadCounts.get(receiverId).get(bookingId)) !== null && _c !== void 0 ? _c : 0) + 1;
                    exports.unreadCounts.get(receiverId).set(bookingId, count);
                    io.to(receiverId).emit("updateUnreadCount", { bookingId, count });
                }
                exports.lastSeen.set(senderId, new Date().toISOString());
            }
            catch (err) {
                console.error("❌ Message DB error:", err);
                socket.emit("sendMessageError", {
                    error: "Failed to save message",
                    tempId,
                });
            }
        }));
        // --- Mark Messages Read
        socket.on("markMessagesAsRead", (_a) => __awaiter(void 0, [_a], void 0, function* ({ bookingId }) {
            var _b;
            if (!bookingId)
                return;
            const receiverId = userId;
            (_b = exports.unreadCounts.get(receiverId)) === null || _b === void 0 ? void 0 : _b.set(bookingId, 0);
            io.to(receiverId).emit("updateUnreadCount", { bookingId, count: 0 });
            try {
                const result = yield prisma_1.prisma.message.updateMany({
                    where: { bookingId, receiverId, read: false },
                    data: { read: true, readAt: new Date() },
                });
                console.log(`[SERVER] ${result.count} messages marked as read`);
            }
            catch (err) {
                console.error("❌ markMessagesAsRead DB error:", err);
            }
            exports.lastSeen.set(receiverId, new Date().toISOString());
        }));
        // --- Join Booking Room
        socket.on("joinBookingRoom", (bookingId) => __awaiter(void 0, void 0, void 0, function* () {
            if (!bookingId)
                return;
            socket.join(bookingId);
            console.log(`[SERVER] ${userId} joined ${bookingId}`);
            // Send online status to the other participant only
            yield sendOnlineStatusToBooking(bookingId, userId, true);
        }));
        // --- Disconnect
        socket.on("disconnect", () => __awaiter(void 0, void 0, void 0, function* () {
            // Clear all typing timeouts and notify rooms that user stopped typing
            typingTimeouts.forEach((timeout, bookingId) => {
                clearTimeout(timeout);
                socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
            });
            typingTimeouts.clear();
            const sockets = exports.activeUsers.get(userId);
            if (sockets) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    exports.activeUsers.delete(userId);
                    const disconnectTime = new Date().toISOString();
                    exports.lastSeen.set(userId, disconnectTime);
                    // Notify all bookings this user was part of
                    const bookings = yield prisma_1.prisma.booking.findMany({
                        where: { OR: [{ ownerId: userId }, { renterId: userId }] },
                        select: { id: true, ownerId: true, renterId: true },
                    });
                    for (const b of bookings) {
                        const otherUserId = b.ownerId === userId ? b.renterId : b.ownerId;
                        io.to(otherUserId).emit("userOnlineStatus", {
                            userId,
                            isOnline: false,
                            lastSeen: disconnectTime,
                        });
                    }
                }
            }
            console.log(`🔴 User disconnected: ${userId} (${socket.id})`);
        }));
    });
    io.engine.on("connection_error", (err) => {
        console.error("⚠️ Socket engine connection error:", err);
    });
    return io;
};
exports.initSocket = initSocket;
