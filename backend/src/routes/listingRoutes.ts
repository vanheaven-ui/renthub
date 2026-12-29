import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware";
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
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

router.post("/", authenticateToken, csrfProtection, upload.array("images", 5), createListing);
router.patch("/:id/toggle-status", authenticateToken, csrfProtection, toggleListingStatus);
router.patch("/:id", authenticateToken, csrfProtection, upload.array("images", 5), editListing);
router.delete("/:id", authenticateToken, csrfProtection, deleteListing);
router.get("/", getListings);
router.get("/my-listings", authenticateToken, getMyListings);
router.get("/:id", getListingById);

export default router;
