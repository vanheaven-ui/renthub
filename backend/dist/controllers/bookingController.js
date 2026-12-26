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
exports.cancelBooking = exports.updateBookingDates = exports.updateBookingStatus = exports.getBookingById = exports.getBookingByListing = exports.getMyBookings = exports.createBooking = void 0;
const client_1 = require("@prisma/client");
const socketHelper_1 = require("../lib/socketHelper");
const socket_1 = require("../socket");
const prisma_1 = require("../lib/prisma");
const SUPABASE_PUBLIC_BASE = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET_NAME || "listings"}`;
const toPublicUrls = (filePaths = []) => filePaths.map((p) => p.startsWith("http") ? p : `${SUPABASE_PUBLIC_BASE}/${p}`);
/**
 * Create a new booking
 */
const createBooking = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { listingId, startDate, endDate } = req.body;
        const renterId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!renterId)
            return res.status(401).json({ message: "User not authenticated." });
        if (!listingId || !startDate || !endDate)
            return res
                .status(400)
                .json({ message: "All booking fields are required." });
        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();
        if (start >= end)
            return res.status(400).json({ message: "Invalid booking dates." });
        if (start <= now)
            return res.status(400).json({ message: "Check-in date must be in the future." });
        const listing = yield prisma_1.prisma.listing.findUnique({
            where: { id: listingId },
        });
        if (!listing)
            return res.status(404).json({ message: "Listing not found." });
        if (listing.ownerId === renterId)
            return res
                .status(403)
                .json({ message: "You cannot book your own listing." });
        if (listing.status !== "APPROVED")
            return res.status(400).json({ message: "Listing is not available for booking." });
        if (listing.status !== "APPROVED")
            return res.status(400).json({ message: "Listing is not available for booking." });
        // Check overlapping bookings
        const overlappingBooking = yield prisma_1.prisma.booking.findFirst({
            where: {
                listingId,
                AND: [{ startDate: { lte: end } }, { endDate: { gte: start } }],
                status: { in: ["PENDING", "CONFIRMED"] },
            },
        });
        if (overlappingBooking) {
            return res.status(400).json({
                message: `This listing is already booked from ${overlappingBooking.startDate.toDateString()} to ${overlappingBooking.endDate.toDateString()}. Please choose different dates.`,
                existingBooking: overlappingBooking,
            });
        }
        const dayCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        const totalPrice = dayCount * listing.pricePerDay;
        const newBooking = yield prisma_1.prisma.booking.create({
            data: {
                listingId,
                renterId,
                ownerId: listing.ownerId,
                startDate: start,
                endDate: end,
                totalPrice,
                status: "PENDING",
                paymentStatus: "PENDING",
            },
            include: {
                listing: {
                    select: {
                        title: true,
                        location: true,
                        pricePerDay: true,
                        images: true,
                    },
                },
            },
        });
        // Convert images to public URLs
        newBooking.listing.images = toPublicUrls(newBooking.listing.images);
        // Emit event to owner
        socket_1.io.to(listing.ownerId).emit("newBooking", {
            bookingId: newBooking.id,
            listingId,
            renterId,
            startDate: newBooking.startDate,
            endDate: newBooking.endDate,
            totalPrice: newBooking.totalPrice,
            status: newBooking.status,
        });
        res.status(201).json({
            message: "Booking created successfully. You can now proceed to payment.",
            booking: newBooking,
        });
    }
    catch (error) {
        console.error("Error creating booking:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.createBooking = createBooking;
/**
 * Get bookings of current user (as renter or owner)
 */
const getMyBookings = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        // Auto-complete any confirmed+paid bookings whose end date has passed
        const now = new Date();
        yield prisma_1.prisma.booking.updateMany({
            where: {
                OR: [{ renterId: userId }, { ownerId: userId }],
                status: "CONFIRMED",
                paymentStatus: "PAID",
                endDate: { lt: now },
            },
            data: { status: "COMPLETED" },
        });
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const skip = (page - 1) * limit;
        const where = { OR: [{ renterId: userId }, { ownerId: userId }] };
        const [bookings, total] = yield Promise.all([
            prisma_1.prisma.booking.findMany({
                where,
                include: {
                    listing: { select: { title: true, location: true, images: true } },
                    renter: { select: { name: true, email: true } },
                    owner: { select: { name: true, email: true } },
                    messages: {
                        select: { id: true, read: true, senderId: true, receiverId: true, createdAt: true },
                        take: 1,
                        orderBy: { createdAt: "desc" },
                    },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.booking.count({ where }),
        ]);
        const processedBookings = bookings.map((booking) => {
            var _a, _b;
            if ((_b = (_a = booking.listing) === null || _a === void 0 ? void 0 : _a.images) === null || _b === void 0 ? void 0 : _b.length) {
                booking.listing.images = toPublicUrls(booking.listing.images);
            }
            return booking;
        });
        res.status(200).json({
            bookings: processedBookings,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        });
    }
    catch (error) {
        console.error("Error fetching bookings:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getMyBookings = getMyBookings;
/**
 * Get booking by listing
 */
const getBookingByListing = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const { listingId } = req.params;
        const { userId } = req.query;
        const booking = yield prisma_1.prisma.booking.findFirst({
            where: {
                listingId,
                OR: [{ renterId: String(userId) }, { ownerId: String(userId) }],
            },
            include: { listing: true },
        });
        if (!booking)
            return res.status(404).json({ error: "Booking not found" });
        if ((_b = (_a = booking.listing) === null || _a === void 0 ? void 0 : _a.images) === null || _b === void 0 ? void 0 : _b.length) {
            booking.listing.images = toPublicUrls(booking.listing.images);
        }
        res.status(200).json(booking);
    }
    catch (error) {
        console.error("Error fetching booking by listing:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getBookingByListing = getBookingByListing;
/**
 * Get booking by ID
 */
const getBookingById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    try {
        const { id } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        const booking = yield prisma_1.prisma.booking.findUnique({
            where: { id },
            include: {
                listing: {
                    include: {
                        reviews: true,
                    },
                },
                renter: true,
                owner: true,
                messages: { orderBy: { createdAt: "asc" } },
            },
        });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        if (booking.renterId !== userId && booking.ownerId !== userId)
            return res
                .status(403)
                .json({ message: "Not authorized to view this booking." });
        if ((_c = (_b = booking.listing) === null || _b === void 0 ? void 0 : _b.images) === null || _c === void 0 ? void 0 : _c.length) {
            booking.listing.images = toPublicUrls(booking.listing.images);
        }
        res.status(200).json(booking);
    }
    catch (error) {
        console.error("Error fetching booking:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getBookingById = getBookingById;
/**
 * Update booking status (owner only)
 */
const updateBookingStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        if (!status)
            return res.status(400).json({ message: "Status is required." });
        const validStatuses = Object.values(client_1.BookingStatus);
        if (!validStatuses.includes(status))
            return res.status(400).json({ message: "Invalid booking status." });
        const booking = yield prisma_1.prisma.booking.findUnique({ where: { id } });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        const isOwner = booking.ownerId === userId;
        const isRenter = booking.renterId === userId;
        if (!isOwner && !isRenter)
            return res.status(403).json({ message: "Not authorized to update this booking." });
        // Owner-only transitions: CONFIRMED, COMPLETED
        // Renter-only transition: CANCELED (from PENDING)
        // Both can cancel
        const ownerOnlyStatuses = ["CONFIRMED", "COMPLETED"];
        if (ownerOnlyStatuses.includes(status) && !isOwner)
            return res.status(403).json({ message: "Only the property owner can confirm or complete bookings." });
        if (status === "CANCELED" && !isOwner && !isRenter)
            return res.status(403).json({ message: "Not authorized to cancel this booking." });
        // Prevent confirming an already confirmed/completed booking
        if (status === "CONFIRMED" && !["PENDING"].includes(booking.status))
            return res.status(400).json({ message: `Cannot confirm a booking that is already ${booking.status}.` });
        const updatedBooking = yield prisma_1.prisma.booking.update({
            where: { id },
            data: { status },
            include: {
                listing: { select: { title: true, location: true } },
                renter: { select: { name: true, email: true } },
                owner: { select: { name: true, email: true } },
            },
        });
        // Emit update to renter
        (0, socketHelper_1.emitBookingStatusUpdate)(booking.renterId, updatedBooking.id, status);
        res.status(200).json({
            message: `Booking status updated to ${status}.`,
            booking: updatedBooking,
        });
    }
    catch (error) {
        console.error("Error updating booking status:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.updateBookingStatus = updateBookingStatus;
/**
 * Update booking dates
 */
const updateBookingDates = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        const { startDate, endDate } = req.body;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        if (!startDate || !endDate)
            return res
                .status(400)
                .json({ message: "Start and end dates are required." });
        const booking = yield prisma_1.prisma.booking.findUnique({ where: { id } });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        if (booking.renterId !== userId)
            return res.status(403).json({ message: "Not authorized to edit this booking." });
        // Cannot change dates after payment — no refund mechanism exists
        if (booking.paymentStatus === "PAID")
            return res.status(400).json({
                message: "Dates cannot be changed after payment has been made. Please contact the owner to cancel.",
            });
        if (booking.status === "COMPLETED" || booking.status === "CANCELED")
            return res.status(400).json({ message: `Cannot edit a ${booking.status.toLowerCase()} booking.` });
        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();
        if (start >= end)
            return res.status(400).json({ message: "Check-in must be before Check-out." });
        if (start <= now)
            return res.status(400).json({ message: "Check-in date must be in the future." });
        // Check overlapping bookings
        const overlapping = yield prisma_1.prisma.booking.findFirst({
            where: {
                listingId: booking.listingId,
                AND: [{ startDate: { lte: end } }, { endDate: { gte: start } }],
                status: { in: ["PENDING", "CONFIRMED"] },
                NOT: { id: booking.id }, // ignore this booking
            },
        });
        if (overlapping) {
            return res
                .status(400)
                .json({
                message: `This listing is already booked from ${overlapping.startDate.toDateString()} to ${overlapping.endDate.toDateString()}.`,
            });
        }
        // Recalculate price
        const listing = yield prisma_1.prisma.listing.findUnique({
            where: { id: booking.listingId },
        });
        if (!listing)
            return res.status(404).json({ message: "Listing not found." });
        const dayCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        const totalPrice = dayCount * listing.pricePerDay;
        const updatedBooking = yield prisma_1.prisma.booking.update({
            where: { id },
            data: { startDate: start, endDate: end, totalPrice },
            include: {
                listing: true,
                renter: true,
                owner: true,
            },
        });
        res
            .status(200)
            .json({
            message: "Booking dates updated successfully.",
            booking: updatedBooking,
        });
    }
    catch (error) {
        console.error("Error updating booking dates:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.updateBookingDates = updateBookingDates;
/**
 * Cancel a booking (owner or renter)
 */
const cancelBooking = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        const booking = yield prisma_1.prisma.booking.findUnique({ where: { id } });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        const isOwner = booking.ownerId === userId;
        const isRenter = booking.renterId === userId;
        if (!isOwner && !isRenter)
            return res.status(403).json({ message: "Not authorized to cancel this booking." });
        if (booking.status === "COMPLETED")
            return res.status(400).json({ message: "Cannot cancel a completed booking." });
        if (booking.status === "CANCELED")
            return res.status(400).json({ message: "Booking is already canceled." });
        const now = new Date();
        // Cannot cancel a paid booking after check-in date has passed — stay is in progress
        if (booking.paymentStatus === "PAID" && booking.startDate <= now)
            return res.status(400).json({
                message: "Cannot cancel a booking after check-in date has passed. Please contact support.",
            });
        // Renter cannot cancel a confirmed+paid booking (owner must handle refund manually)
        if (isRenter && !isOwner && booking.paymentStatus === "PAID" && booking.status === "CONFIRMED")
            return res.status(400).json({
                message: "This booking has been paid and confirmed. Contact the owner to arrange a cancellation.",
            });
        const updatedBooking = yield prisma_1.prisma.booking.update({
            where: { id },
            data: { status: "CANCELED" },
            include: {
                listing: { select: { title: true, location: true } },
                renter: { select: { name: true, email: true } },
                owner: { select: { name: true, email: true } },
            },
        });
        const notifyUserId = isOwner ? booking.renterId : booking.ownerId;
        (0, socketHelper_1.emitBookingStatusUpdate)(notifyUserId, id, "CANCELED");
        res.status(200).json({ message: "Booking canceled successfully.", booking: updatedBooking });
    }
    catch (error) {
        console.error("Error canceling booking:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.cancelBooking = cancelBooking;
