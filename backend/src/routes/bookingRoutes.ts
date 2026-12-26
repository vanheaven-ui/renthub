import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticateToken, AuthRequest } from "../middleware/authMiddleware";
import {
  createBooking,
  getMyBookings,
  getBookingByListing,
  updateBookingStatus,
  getBookingById,
  updateBookingDates,
  cancelBooking,
} from "../controllers/bookingController";

const router = Router();

const createBookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many booking requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", authenticateToken, createBookingLimiter, createBooking);
router.get("/my-bookings", authenticateToken, getMyBookings);
router.get("/by-listing/:listingId", authenticateToken, getBookingByListing);
router.get("/:id", authenticateToken, getBookingById);

router.patch("/:id/status", authenticateToken, updateBookingStatus);
router.patch("/:id/dates", authenticateToken, updateBookingDates);
router.delete("/:id", authenticateToken, cancelBooking);

export default router;
