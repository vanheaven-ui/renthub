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
exports.getListingReviews = exports.createReview = void 0;
const prisma_1 = require("../lib/prisma");
const createReview = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { listingId, rating, comment } = req.body;
        const reviewerId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!reviewerId) {
            return res.status(401).json({ message: "User not authenticated." });
        }
        if (!listingId || !rating || !comment) {
            return res
                .status(400)
                .json({ message: "Please provide a listingId, rating, and comment." });
        }
        const ratingNum = Number(rating);
        if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            return res.status(400).json({ message: "Rating must be a whole number between 1 and 5." });
        }
        // 1. Check if the user has a completed booking for this listing
        const completedBooking = yield prisma_1.prisma.booking.findFirst({
            where: {
                renterId: reviewerId,
                listingId: listingId,
                paymentStatus: "PAID",
            },
        });
        if (!completedBooking) {
            return res.status(403).json({
                message: "You can only review listings you have successfully rented.",
            });
        }
        // 2. Check if the user has already reviewed this listing
        const existingReview = yield prisma_1.prisma.review.findFirst({
            where: {
                authorId: reviewerId,
                listingId: listingId,
            },
        });
        if (existingReview) {
            return res.status(409).json({
                message: "You have already reviewed this listing.",
            });
        }
        // 3. Create the new review in the database
        const newReview = yield prisma_1.prisma.review.create({
            data: {
                listingId: listingId,
                rating: Number(rating),
                comment: comment,
                authorId: reviewerId,
            },
        });
        res.status(201).json({
            message: "Review submitted successfully.",
            review: newReview,
        });
    }
    catch (error) {
        console.error("Error creating review:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.createReview = createReview;
const getListingReviews = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { listingId } = req.params;
        const reviews = yield prisma_1.prisma.review.findMany({
            where: {
                listingId: listingId,
            },
            // You can also include the reviewer's name
            include: {
                author: {
                    select: {
                        name: true,
                    },
                },
            },
        });
        res.status(200).json(reviews);
    }
    catch (error) {
        console.error("Error fetching reviews:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getListingReviews = getListingReviews;
