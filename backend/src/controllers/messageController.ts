import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { activeUsers, lastSeen } from "../socket";
import { AuthRequest } from "../middleware/authMiddleware";

const SUPABASE_PUBLIC_BASE = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET_NAME || "listings"}`;

const toPublicUrl = (filePath?: string | null): string | null => {
  if (!filePath) return null;
  return `${SUPABASE_PUBLIC_BASE}/${filePath}`;
};

// --- Fetch messages (Optimized for Cursor Pagination)
export const getBookingMessages = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const userId = (req as AuthRequest).user?.userId;
    if (!userId) return res.status(401).json({ error: "User not authenticated" });

    // Verify user is participant in the booking
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { ownerId: true, renterId: true, status: true },
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.ownerId !== userId && booking.renterId !== userId) {
      return res.status(403).json({ error: "You are not authorized to view messages for this booking" });
    }

    // Use a much larger limit for fast chat loading, capped at 100
    const limit = Math.min(Number(req.query.limit ?? 50), 100);
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;

    // Fetch N+1 messages in DESC order (latest first)
    const messages = await prisma.message.findMany({
      where: { bookingId },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
      include: {
        sender: { select: { id: true, name: true, profilePicture: true } },
        receiver: { select: { id: true, name: true, profilePicture: true } },
      },
    });

    // Determine if there are more messages
    const hasMore = messages.length > limit;
    const messagesToSend = hasMore ? messages.slice(0, limit) : messages;

    // Reverse the order back to 'asc' for client display (oldest first)
    messagesToSend.reverse();

    // Convert profile pictures to public URLs
    const messagesWithPublicPics = messagesToSend.map((msg) => ({
      ...msg,
      sender: {
        ...msg.sender,
        profilePicture: toPublicUrl(msg.sender.profilePicture),
      },
      receiver: {
        ...msg.receiver,
        profilePicture: toPublicUrl(msg.receiver.profilePicture),
      },
    }));

    res.json({
      messages: messagesWithPublicPics,
      hasMore,
      // The cursor for the next page is the ID of the oldest message sent in this batch
      nextCursor: hasMore ? messages[limit].id : null,
    });
  } catch (err) {
    console.error("❌ getBookingMessages error:", err);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

// --- Send message (HTTP fallback - pure HTTP, no socket emits)
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { bookingId, receiverId, content } = req.body;
    const senderId = (req as AuthRequest).user?.userId;
    if (!senderId) return res.status(401).json({ error: "User not authenticated" });

    if (!bookingId || !receiverId || !content)
      return res.status(400).json({ error: "Missing fields" });

    // Verify user is participant in the booking
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { ownerId: true, renterId: true, status: true },
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.ownerId !== senderId && booking.renterId !== senderId) {
      return res.status(403).json({ error: "You are not authorized to send messages for this booking" });
    }
    if (booking.status === "CANCELED") {
      return res.status(403).json({ error: "Cannot send messages for canceled bookings" });
    }
    if (receiverId !== booking.ownerId && receiverId !== booking.renterId) {
      return res.status(400).json({ error: "Receiver must be the booking owner or renter" });
    }

    // Persist message
    const savedMessage = await prisma.message.create({
      data: { bookingId, senderId, receiverId, content },
      include: {
        sender: { select: { id: true, name: true, profilePicture: true } },
        receiver: { select: { id: true, name: true, profilePicture: true } },
      },
    });

    // Convert profile pictures to public URLs
    const messageWithUrls = {
      ...savedMessage,
      sender: {
        ...savedMessage.sender,
        profilePicture: toPublicUrl(savedMessage.sender.profilePicture),
      },
      receiver: {
        ...savedMessage.receiver,
        profilePicture: toPublicUrl(savedMessage.receiver.profilePicture),
      },
      createdAt: savedMessage.createdAt.toISOString(),
      updatedAt: savedMessage.updatedAt.toISOString(),
      readAt: savedMessage.readAt?.toISOString() || null,
    };

    res.status(201).json({ success: true, message: messageWithUrls });
  } catch (err) {
    console.error("❌ sendMessage HTTP error:", err);
    res.status(500).json({ error: "Failed to send message" });
  }
};

// --- Get unread count for a single booking
export const getUnreadMessages = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const userId = (req as AuthRequest).user?.userId;
    if (!userId) return res.status(401).json({ error: "User not authenticated" });

    // Verify user is participant in the booking
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { ownerId: true, renterId: true },
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.ownerId !== userId && booking.renterId !== userId) {
      return res.status(403).json({ error: "You are not authorized to view messages for this booking" });
    }

    const count = await prisma.message.count({
      where: { bookingId, receiverId: userId, read: false },
    });

    res.json({ bookingId, unreadCount: count });
  } catch (err) {
    console.error("❌ getUnreadMessages error:", err);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
};

// --- Batch unread counts
export const getUnreadMessagesBatch = async (req: Request, res: Response) => {
  try {
    const { bookingIds } = req.body;
    const userId = (req as AuthRequest).user?.userId;
    if (!userId) return res.status(401).json({ error: "User not authenticated" });
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      return res.json([]);
    }

    const counts = await prisma.message.groupBy({
      by: ["bookingId"],
      where: {
        bookingId: { in: bookingIds },
        receiverId: userId,
        read: false,
      },
      _count: { id: true },
    });

    const result = bookingIds.map((id: string) => ({
      bookingId: id,
      unreadCount: counts.find((c) => c.bookingId === id)?._count.id ?? 0,
    }));

    res.json(result);
  } catch (err) {
    console.error("❌ getUnreadMessagesBatch error:", err);
    res.status(500).json({ error: "Failed to fetch unread counts" });
  }
};

// --- Mark messages as read (awaited — no more fire-and-forget)
export const markMessagesAsRead = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const userId = (req as AuthRequest).user?.userId;
    if (!userId) return res.status(401).json({ error: "User not authenticated" });

    // Verify user is participant in the booking
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { ownerId: true, renterId: true },
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.ownerId !== userId && booking.renterId !== userId) {
      return res.status(403).json({ error: "You are not authorized to mark messages for this booking" });
    }

    await prisma.message.updateMany({
      where: { bookingId, receiverId: userId, read: false },
      data: { read: true, readAt: new Date() },
    });

    res.json({ success: true });
  } catch (err) {
    console.error("❌ markMessagesAsRead error:", err);
    res.status(500).json({ error: "Failed to mark messages as read" });
  }
};

// --- Get online status (logs removed)
export const getOnlineStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const isOnline = activeUsers.has(userId);
    const ls = lastSeen.get(userId) || null;
    res.json({ userId, isOnline, lastSeen: ls });
  } catch (err) {
    console.error("❌ getOnlineStatus error:", err);
    res.status(500).json({ error: "Failed to fetch online status" });
  }
};
