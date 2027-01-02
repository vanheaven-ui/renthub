import { Server } from "socket.io";
import { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import * as cookie from "cookie";
import { prisma } from "./lib/prisma";
import { JWT_SECRET } from "./lib/jwt";
import { logger } from "./lib/logger";

// Parse CORS_ORIGINS from environment (same as server.ts)
function getCorsOrigins(): string[] {
  const corsOrigins = process.env.CORS_ORIGINS;
  const frontendUrl = process.env.FRONTEND_URL;
  
  if (!corsOrigins) {
    return frontendUrl ? [frontendUrl] : [];
  }
  
  return corsOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
}

const FRONTEND_URL = process.env.FRONTEND_URL;
if (!FRONTEND_URL) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("FRONTEND_URL env var is required in production");
  }
  logger.warn("FRONTEND_URL not set — defaulting to http://localhost:3000");
}

// Redact message content from logs
function redactMessage(content: string): string {
  return "[REDACTED]";
}
const COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "token";

// Maps to track users and their sockets
export const activeUsers = new Map<string, Set<string>>(); // userId => socketIds
export const lastSeen = new Map<string, string>(); // userId => ISO string

// Socket.io rate limiting for send messages (per user, per minute)
export const socketSendCounts = new Map<string, { count: number; resetTime: number }>(); // userId => { count, resetTime }

export function checkSocketRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxSends = 30; // 30 sends per minute

  const userLimit = socketSendCounts.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    // Reset or initialize
    socketSendCounts.set(userId, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (userLimit.count >= maxSends) {
    return false;
  }

  userLimit.count++;
  return true;
}

let io: Server;

interface TypingEvent {
  bookingId: string;
}

interface SendMessageEvent {
  bookingId: string;
  receiverId: string;
  content: string;
  tempId?: string;
  clientId?: string;
}

// Helper to emit online status only to the other participant of a booking
const sendOnlineStatusToBooking = async (
  bookingId: string,
  currentUserId: string,
  isOnline: boolean
) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { ownerId: true, renterId: true },
  });
  if (!booking) return;

  const otherUserId =
    booking.ownerId === currentUserId ? booking.renterId : booking.ownerId;

  io.to(otherUserId).emit("userOnlineStatus", {
    userId: currentUserId,
    isOnline,
    lastSeen: isOnline ? null : new Date().toISOString(),
  });
};

export const initSocket = (httpServer: HttpServer): Server => {
  if (io) {
    return io;
  }

  const allowedOrigins = getCorsOrigins();

  if (allowedOrigins.length === 0) {
    throw new Error("CORS_ORIGINS or FRONTEND_URL must be set for Socket.IO");
  }

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    maxHttpBufferSize: 1e8,
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  logger.info({ allowedOrigins }, "Socket.IO initialized");

  // --- Authentication Middleware
  io.use((socket, next) => {
    try {
      const cookies = socket.handshake.headers.cookie
        ? cookie.parse(socket.handshake.headers.cookie)
        : {};
      const token = cookies[COOKIE_NAME];

      if (!token) return next(new Error("Authentication error: No token"));

      const decoded: any = jwt.verify(token, JWT_SECRET);
      socket.data.userId = decoded.userId;
      next();
    } catch (err) {
      logger.error({ err }, "[SOCKET] Auth error");
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    const userId: string = socket.data.userId;
    logger.info(`User connected: ${userId} (socket ${socket.id})`);

    // Track user sockets
    if (!activeUsers.has(userId)) activeUsers.set(userId, new Set());
    activeUsers.get(userId)!.add(socket.id);
    socket.join(userId);

    // --- Join Booking Room
    socket.on("joinBookingRoom", async (bookingId: string) => {
      if (!bookingId) return;

      try {
        // Verify user is participant in the booking
        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          select: { ownerId: true, renterId: true },
        });

        if (!booking) return;
        if (booking.ownerId !== userId && booking.renterId !== userId) {
          logger.warn(`User ${userId} tried to join booking ${bookingId} without authorization`);
          return;
        }

        socket.join(bookingId);
        logger.info(`User ${userId} joined booking room ${bookingId}`);
      } catch (err) {
        logger.error({ err }, "joinBookingRoom error");
      }
    });

    // --- Leave Room
    socket.on("leaveRoom", (room: string) => {
      if (room) {
        socket.leave(room);
        logger.info(`User ${userId} left room ${room}`);
      }
    });

    // --- Typing Events
    const typingTimeouts = new Map<string, NodeJS.Timeout>();

    socket.on("typing", ({ bookingId }: TypingEvent) => {
      if (!bookingId) return;
      socket.to(bookingId).emit("userTyping", { userId, bookingId });

      if (typingTimeouts.has(bookingId))
        clearTimeout(typingTimeouts.get(bookingId)!);
      const timeout = setTimeout(() => {
        socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
        typingTimeouts.delete(bookingId);
      }, 2000);
      typingTimeouts.set(bookingId, timeout);
    });

    socket.on("stopTyping", ({ bookingId }: TypingEvent) => {
      if (!bookingId) return;
      if (typingTimeouts.has(bookingId)) {
        clearTimeout(typingTimeouts.get(bookingId)!);
        typingTimeouts.delete(bookingId);
      }
      socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
    });

    // --- Send Message
    socket.on(
      "sendMessageSocket",
      async ({ bookingId, receiverId, content, tempId, clientId }: SendMessageEvent) => {
        if (!bookingId || !receiverId || !content) return;

        const senderId = userId;

        // Check Socket.io rate limit
        if (!checkSocketRateLimit(senderId)) {
          socket.emit("sendMessageError", { error: "Too many messages. Please wait before trying again.", tempId });
          return;
        }

        // Validate message length
        if (content.length > 5000) {
          socket.emit("sendMessageError", { error: "Message too long (max 5000 characters)", tempId });
          return;
        }

        try {
          // Verify user is participant in the booking
          const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: { ownerId: true, renterId: true, status: true },
          });

          if (!booking) {
            socket.emit("sendMessageError", { error: "Booking not found", tempId });
            return;
          }
          if (booking.ownerId !== senderId && booking.renterId !== senderId) {
            socket.emit("sendMessageError", { error: "Not authorized to send messages", tempId });
            return;
          }
          if (booking.status === "CANCELED") {
            socket.emit("sendMessageError", { error: "Cannot send messages for canceled bookings", tempId });
            return;
          }
          if (receiverId !== booking.ownerId && receiverId !== booking.renterId) {
            socket.emit("sendMessageError", { error: "Invalid receiver", tempId });
            return;
          }

          // Check for duplicate by clientId
          if (clientId) {
            const existing = await prisma.message.findUnique({
              where: { clientId },
            });
            if (existing) {
              socket.emit("sendMessageError", { error: "Duplicate message", tempId });
              return;
            }
          }

          // Persist message
          const savedMessage = await prisma.message.create({
            data: { bookingId, senderId, receiverId, content, clientId },
            include: {
              sender: {
                select: { id: true, name: true, profilePicture: true },
              },
              receiver: {
                select: { id: true, name: true, profilePicture: true },
              },
            },
          });

          const fullMessage = {
            ...savedMessage,
            createdAt: savedMessage.createdAt.toISOString(),
            updatedAt: savedMessage.updatedAt.toISOString(),
            readAt: savedMessage.readAt?.toISOString() || null,
            delivered: true,
            temp: false,
          };

          // Emit replace to sender only
          socket.emit("replaceTempMessage", {
            tempId: tempId || savedMessage.id,
            message: fullMessage,
          });
          // Emit full message to receivers only
          socket.to(bookingId).emit("newMessage", fullMessage);

          // Update unread count from database
          if (receiverId !== senderId) {
            const count = await prisma.message.count({
              where: { bookingId, receiverId, read: false },
            });
            io.to(receiverId).emit("updateUnreadCount", { bookingId, count });
          }

          lastSeen.set(senderId, new Date().toISOString());
        } catch (err) {
          logger.error({ err }, "Message DB error");
          socket.emit("sendMessageError", {
            error: "Failed to save message",
            tempId,
          });
        }
      }
    );

    // --- Mark Messages Read
    socket.on(
      "markMessagesAsRead",
      async ({ bookingId }: { bookingId: string }) => {
        if (!bookingId) return;

        const receiverId = userId;

        try {
          // Verify user is participant in the booking
          const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: { ownerId: true, renterId: true },
          });

          if (!booking) return;
          if (booking.ownerId !== receiverId && booking.renterId !== receiverId) {
            return;
          }

          const result = await prisma.message.updateMany({
            where: { bookingId, receiverId, read: false },
            data: { read: true, readAt: new Date() },
          });
          logger.info(`${result.count} messages marked as read`);

          // Emit updated count from database
          const count = await prisma.message.count({
            where: { bookingId, receiverId, read: false },
          });
          io.to(receiverId).emit("updateUnreadCount", { bookingId, count });
        } catch (err) {
          logger.error({ err }, "markMessagesAsRead DB error");
        }
        lastSeen.set(receiverId, new Date().toISOString());
      }
    );

    // --- Join Booking Room
    socket.on("joinBookingRoom", async (bookingId: string) => {
      if (!bookingId) return;
      socket.join(bookingId);
      logger.info(`User ${userId} joined ${bookingId}`);

      // Send online status to the other participant only
      await sendOnlineStatusToBooking(bookingId, userId, true);
    });

    // --- Disconnect
    socket.on("disconnect", async () => {
      // Clear all typing timeouts and notify rooms that user stopped typing
      typingTimeouts.forEach((timeout, bookingId) => {
        clearTimeout(timeout);
        socket.to(bookingId).emit("userStopTyping", { userId, bookingId });
      });
      typingTimeouts.clear();

      const sockets = activeUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          activeUsers.delete(userId);
          const disconnectTime = new Date().toISOString();
          lastSeen.set(userId, disconnectTime);

          // Notify all bookings this user was part of
          const bookings = await prisma.booking.findMany({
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

      logger.info(`User disconnected: ${userId} (${socket.id})`);
    });
  });

  io.engine.on("connection_error", (err) => {
    logger.error({ err }, "Socket engine connection error");
  });

  return io;
};

export { io };
