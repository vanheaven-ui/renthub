import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticateToken, AuthRequest } from "../middleware/authMiddleware";
import { csrfProtection } from "../middleware/csrfMiddleware";
import {
  createListing,
  getListings,
  getListingById,
  getMyListings,
  editListing,
  deleteListing,
  toggleListingStatus,
} from "../controllers/listingController";
import multer from "multer";

const router = Router();

// Rate limits
const listingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many listing requests. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

const myListingsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => (req as AuthRequest).user?.userId ?? req.ip ?? "unknown",
  message: { message: "Too many requests to your listings. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

// File upload validation
const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const imageMagicBytes = {
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/png': [0x89, 0x50, 0x4E, 0x47],
  'image/webp': [0x52, 0x49, 0x46, 0x46],
  'image/gif': [0x47, 0x49, 0x46, 0x38],
};

function validateImageExtension(filename: string): boolean {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return allowedExtensions.includes(ext);
}

function validateImageMagicBytes(buffer: Buffer, mimetype: string): boolean {
  const magicBytes = imageMagicBytes[mimetype as keyof typeof imageMagicBytes];
  if (!magicBytes) return false;
  
  for (let i = 0; i < magicBytes.length; i++) {
    if (buffer[i] !== magicBytes[i]) return false;
  }
  return true;
}

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    if (!validateImageExtension(file.originalname)) {
      return cb(new Error("Invalid file extension. Allowed: .jpg, .jpeg, .png, .webp, .gif"));
    }
    cb(null, true);
  },
});

router.post("/", authenticateToken, csrfProtection, listingLimiter, upload.array("images", 5), createListing);
router.patch("/:id/toggle-status", authenticateToken, csrfProtection, listingLimiter, toggleListingStatus);
router.patch("/:id", authenticateToken, csrfProtection, listingLimiter, upload.array("images", 5), editListing);
router.delete("/:id", authenticateToken, csrfProtection, listingLimiter, deleteListing);
router.get("/", getListings);
router.get("/my-listings", authenticateToken, myListingsLimiter, getMyListings);
router.get("/:id", getListingById);

export default router;
