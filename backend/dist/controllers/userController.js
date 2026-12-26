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
exports.getUserById = void 0;
const prisma_1 = require("../lib/prisma");
/**
 * @route GET /api/users/:userId
 * @desc Get public profile data for a specific user
 * @access Public (or protected if needed)
 */
const getUserById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { userId } = req.params;
    try {
        const user = yield prisma_1.prisma.user.findUnique({
            where: { id: userId },
            // Select only the public data you want to expose
            select: {
                id: true,
                name: true,
                profilePicture: true,
                role: true,
                lastSeen: true,
            },
        });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({ data: user });
    }
    catch (error) {
        console.error("Error fetching user data by ID:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
exports.getUserById = getUserById;
