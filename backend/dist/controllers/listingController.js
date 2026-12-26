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
exports.deleteListing = exports.toggleListingStatus = exports.editListing = exports.getMyListings = exports.getListingById = exports.getListings = exports.createListing = void 0;
const supabase_1 = require("../config/supabase");
const prisma_1 = require("../lib/prisma");
/**
 * Create a new listing (Owner only)
 */
const createListing = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { title, description, pricePerDay, location, category } = req.body;
        const images = Array.isArray(req.files)
            ? req.files
            : Object.values(req.files || {}).flat();
        if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId))
            return res.status(401).json({ message: "User not authenticated" });
        const user = yield prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
        });
        if (!user || user.role !== "OWNER")
            return res
                .status(403)
                .json({ message: "Only owners can create listings." });
        if (images.length === 0)
            return res
                .status(400)
                .json({ message: "At least one image is required." });
        const uploadedImages = [];
        for (const file of images) {
            const filePath = `${Date.now()}-${file.originalname}`;
            const { error: uploadError } = yield supabase_1.supabase.storage
                .from(supabase_1.supabaseBucket)
                .upload(filePath, file.buffer, { contentType: file.mimetype });
            if (uploadError)
                return res
                    .status(500)
                    .json({ message: "Image upload failed", error: uploadError.message });
            uploadedImages.push(filePath);
        }
        const newListing = yield prisma_1.prisma.listing.create({
            data: {
                title,
                description,
                pricePerDay: Number(pricePerDay),
                location,
                images: uploadedImages,
                ownerId: req.user.userId,
                category,
                status: "APPROVED", // Auto-approve; admin can suspend via admin panel
            },
            include: { owner: true, bookings: true },
        });
        res
            .status(201)
            .json({ message: "Listing created successfully", listing: newListing });
    }
    catch (error) {
        console.error("Error in createListing:", error);
        res
            .status(500)
            .json({
            message: "Internal server error",
            error: error.message,
        });
    }
});
exports.createListing = createListing;
/**
 * Construct deterministic public URLs without an API call.
 * Supabase public URLs follow a fixed pattern — no round-trip needed.
 */
const SUPABASE_PUBLIC_BASE = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET_NAME || "listings"}`;
const toPublicUrls = (filePaths) => filePaths.map((p) => p.startsWith("http") ? p : `${SUPABASE_PUBLIC_BASE}/${p}`);
/**
 * Get all listings with optional filters and public URLs
 */
const getListings = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { search, category, minPrice, maxPrice, location } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const skip = (page - 1) * limit;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        const where = { status: "APPROVED" };
        if (search)
            where.OR = [
                { title: { contains: String(search), mode: "insensitive" } },
                { description: { contains: String(search), mode: "insensitive" } },
            ];
        if (category)
            where.category = { equals: String(category), mode: "insensitive" };
        if (location)
            where.location = { contains: String(location), mode: "insensitive" };
        if (minPrice || maxPrice) {
            where.pricePerDay = {};
            if (minPrice)
                where.pricePerDay.gte = Number(minPrice);
            if (maxPrice)
                where.pricePerDay.lte = Number(maxPrice);
        }
        const [listings, total] = yield Promise.all([
            prisma_1.prisma.listing.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    owner: { select: { id: true, name: true, profilePicture: true } },
                    bookings: { select: { renterId: true, status: true } },
                },
            }),
            prisma_1.prisma.listing.count({ where }),
        ]);
        let bookedListingIds = [];
        if (userId) {
            const myBookings = yield prisma_1.prisma.booking.findMany({
                where: { renterId: userId, status: { in: ["CONFIRMED", "PENDING"] } },
                select: { listingId: true },
            });
            bookedListingIds = myBookings.map((b) => b.listingId);
        }
        const listingsWithUrls = listings.map((listing) => (Object.assign(Object.assign({}, listing), { images: toPublicUrls(listing.images), alreadyBooked: bookedListingIds.includes(listing.id) })));
        res.status(200).json({
            listings: listingsWithUrls,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        });
    }
    catch (error) {
        console.error("Error in getListings:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});
exports.getListings = getListings;
/**
 * Get listing by ID with public URLs
 */
const getListingById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!id)
            return res.status(400).json({ message: "Listing ID is required" });
        const listing = yield prisma_1.prisma.listing.findUnique({
            where: { id },
            include: {
                owner: { select: { id: true, name: true, profilePicture: true } },
                bookings: { select: { renterId: true, status: true, startDate: true, endDate: true } },
            },
        });
        if (!listing)
            return res.status(404).json({ message: "Listing not found" });
        const alreadyBooked = userId &&
            listing.bookings.some((b) => b.renterId === userId &&
                ["CONFIRMED", "PENDING"].includes(b.status));
        res
            .status(200)
            .json(Object.assign(Object.assign({}, listing), { images: toPublicUrls(listing.images), alreadyBooked }));
    }
    catch (error) {
        console.error("Error in getListingById:", error);
        res
            .status(500)
            .json({
            message: "Internal server error",
            error: error.message,
        });
    }
});
exports.getListingById = getListingById;
/**
 * Get listings owned by the currently logged-in user
 */
const getMyListings = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated" });
        const myListings = yield prisma_1.prisma.listing.findMany({
            where: { ownerId: userId },
            orderBy: { createdAt: "desc" },
            include: {
                owner: { select: { id: true, name: true, profilePicture: true } },
                bookings: { select: { renterId: true, status: true, createdAt: true, paymentStatus: true, totalPrice: true } },
            },
        });
        const listingsWithUrls = myListings.map((listing) => (Object.assign(Object.assign({}, listing), { images: toPublicUrls(listing.images) })));
        res.status(200).json(listingsWithUrls);
    }
    catch (error) {
        console.error("Error in getMyListings:", error);
        res
            .status(500)
            .json({
            message: "Internal server error",
            error: error.message,
        });
    }
});
exports.getMyListings = getMyListings;
/**
 * Edit a listing (Owner only)
 */
const editListing = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        const { title, description, pricePerDay, location, category, removeImages, } = req.body;
        if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId))
            return res.status(401).json({ message: "User not authenticated" });
        const listing = yield prisma_1.prisma.listing.findUnique({ where: { id } });
        if (!listing)
            return res.status(404).json({ message: "Listing not found" });
        if (listing.ownerId !== req.user.userId)
            return res.status(403).json({ message: "Unauthorized: Not the owner" });
        const images = Array.isArray(req.files)
            ? req.files
            : Object.values(req.files || {}).flat();
        let updatedImages = [...listing.images];
        // Remove images if requested
        if (removeImages) {
            const imagesToRemove = Array.isArray(removeImages)
                ? removeImages
                : JSON.parse(removeImages);
            for (const imgPath of imagesToRemove) {
                yield supabase_1.supabase.storage.from(supabase_1.supabaseBucket).remove([imgPath]);
                updatedImages = updatedImages.filter((img) => img !== imgPath);
            }
        }
        // Upload new images
        if (images.length > 0) {
            for (const file of images) {
                const filePath = `${Date.now()}-${file.originalname}`;
                const { error: uploadError } = yield supabase_1.supabase.storage
                    .from(supabase_1.supabaseBucket)
                    .upload(filePath, file.buffer, { contentType: file.mimetype });
                if (uploadError)
                    return res
                        .status(500)
                        .json({
                        message: "Image upload failed",
                        error: uploadError.message,
                    });
                updatedImages.push(filePath);
            }
        }
        const updatedListing = yield prisma_1.prisma.listing.update({
            where: { id },
            data: {
                title: title !== null && title !== void 0 ? title : listing.title,
                description: description !== null && description !== void 0 ? description : listing.description,
                pricePerDay: pricePerDay ? Number(pricePerDay) : listing.pricePerDay,
                location: location !== null && location !== void 0 ? location : listing.location,
                category: category !== null && category !== void 0 ? category : listing.category,
                images: updatedImages,
            },
        });
        res
            .status(200)
            .json({
            message: "Listing updated successfully",
            listing: updatedListing,
        });
    }
    catch (error) {
        console.error("Error in editListing:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});
exports.editListing = editListing;
/**
 * Toggle listing status between APPROVED and SUSPENDED (Owner only)
 */
const toggleListingStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId))
            return res.status(401).json({ message: "User not authenticated" });
        const listing = yield prisma_1.prisma.listing.findUnique({ where: { id } });
        if (!listing)
            return res.status(404).json({ message: "Listing not found" });
        if (listing.ownerId !== req.user.userId)
            return res.status(403).json({ message: "Unauthorized: Not the owner" });
        const newStatus = listing.status === "APPROVED" ? "SUSPENDED" : "APPROVED";
        const updated = yield prisma_1.prisma.listing.update({
            where: { id },
            data: { status: newStatus },
        });
        res.status(200).json({ message: `Listing ${newStatus.toLowerCase()}`, listing: updated });
    }
    catch (error) {
        console.error("Error in toggleListingStatus:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
exports.toggleListingStatus = toggleListingStatus;
/**
 * Delete a listing (Owner only)
 */
const deleteListing = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { id } = req.params;
        if (!((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId))
            return res.status(401).json({ message: "User not authenticated" });
        const listing = yield prisma_1.prisma.listing.findUnique({ where: { id } });
        if (!listing)
            return res.status(404).json({ message: "Listing not found" });
        if (listing.ownerId !== req.user.userId)
            return res.status(403).json({ message: "Unauthorized: Not the owner" });
        // Remove images from Supabase
        if (listing.images.length > 0) {
            yield supabase_1.supabase.storage.from(supabase_1.supabaseBucket).remove(listing.images);
        }
        yield prisma_1.prisma.listing.delete({ where: { id } });
        res.status(200).json({ message: "Listing deleted successfully" });
    }
    catch (error) {
        console.error("Error in deleteListing:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});
exports.deleteListing = deleteListing;
