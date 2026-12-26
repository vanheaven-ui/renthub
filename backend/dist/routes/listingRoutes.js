"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const listingController_1 = require("../controllers/listingController");
const multer_1 = __importDefault(require("multer"));
const router = (0, express_1.Router)();
const storage = multer_1.default.memoryStorage();
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Only image files are allowed"));
        }
        cb(null, true);
    },
});
router.post("/", authMiddleware_1.authenticateToken, upload.array("images", 5), listingController_1.createListing);
router.patch("/:id/toggle-status", authMiddleware_1.authenticateToken, listingController_1.toggleListingStatus);
router.patch("/:id", authMiddleware_1.authenticateToken, upload.array("images", 5), listingController_1.editListing);
router.delete("/:id", authMiddleware_1.authenticateToken, listingController_1.deleteListing);
router.get("/", listingController_1.getListings);
router.get("/my-listings", authMiddleware_1.authenticateToken, listingController_1.getMyListings);
router.get("/:id", listingController_1.getListingById);
exports.default = router;
