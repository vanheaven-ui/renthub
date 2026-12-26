"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const reviewController_1 = require("../controllers/reviewController");
const router = (0, express_1.Router)();
router.post('/', authMiddleware_1.authenticateToken, reviewController_1.createReview);
router.get('/:listingId', reviewController_1.getListingReviews);
exports.default = router;
