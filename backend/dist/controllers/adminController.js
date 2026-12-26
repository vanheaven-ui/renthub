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
exports.getAllUsers = exports.deleteListing = exports.updateListingStatus = exports.getAllListings = void 0;
const prisma_1 = require("../lib/prisma");
const getAllListings = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const listings = yield prisma_1.prisma.listing.findMany({
            include: {
                owner: {
                    select: {
                        email: true,
                        name: true,
                    },
                },
            },
        });
        res.status(200).json(listings);
    }
    catch (error) {
        console.error("Error fetching listings:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getAllListings = getAllListings;
const updateListingStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const { status } = req.body;
        // ✅ Validate allowed statuses
        if (!["PENDING", "APPROVED", "SUSPENDED"].includes(status)) {
            return res
                .status(400)
                .json({ message: "Invalid listing status provided." });
        }
        const updatedListing = yield prisma_1.prisma.listing.update({
            where: { id },
            data: { status },
        });
        res.status(200).json({
            message: "Listing status updated successfully.",
            listing: updatedListing,
        });
    }
    catch (error) {
        console.error("Error updating listing status:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.updateListingStatus = updateListingStatus;
const deleteListing = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const listing = yield prisma_1.prisma.listing.findUnique({ where: { id } });
        if (!listing)
            return res.status(404).json({ message: "Listing not found." });
        yield prisma_1.prisma.listing.delete({ where: { id } });
        res.status(200).json({ message: "Listing deleted successfully." });
    }
    catch (error) {
        console.error("Error deleting listing:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.deleteListing = deleteListing;
const getAllUsers = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const users = yield prisma_1.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                createdAt: true,
                listings: {
                    select: {
                        id: true,
                        title: true,
                    },
                },
            },
        });
        res.status(200).json(users);
    }
    catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.getAllUsers = getAllUsers;
