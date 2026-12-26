"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const bookingController_1 = require("../controllers/bookingController");
const router = (0, express_1.Router)();
const createBookingLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000,
    max: 20,
    keyGenerator: (req) => { var _a, _b, _c; return (_c = (_b = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId) !== null && _b !== void 0 ? _b : req.ip) !== null && _c !== void 0 ? _c : "unknown"; },
    message: { message: "Too many booking requests. Please wait before trying again." },
    standardHeaders: true,
    legacyHeaders: false,
});
router.post("/", authMiddleware_1.authenticateToken, createBookingLimiter, bookingController_1.createBooking);
router.get("/my-bookings", authMiddleware_1.authenticateToken, bookingController_1.getMyBookings);
router.get("/by-listing/:listingId", authMiddleware_1.authenticateToken, bookingController_1.getBookingByListing);
router.get("/:id", authMiddleware_1.authenticateToken, bookingController_1.getBookingById);
router.patch("/:id/status", authMiddleware_1.authenticateToken, bookingController_1.updateBookingStatus);
router.patch("/:id/dates", authMiddleware_1.authenticateToken, bookingController_1.updateBookingDates);
router.delete("/:id", authMiddleware_1.authenticateToken, bookingController_1.cancelBooking);
exports.default = router;
