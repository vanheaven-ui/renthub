"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const adminAuthMiddleware_1 = require("../middleware/adminAuthMiddleware");
const adminController_1 = require("../controllers/adminController");
const router = (0, express_1.Router)();
// Protect all admin routes with both middleware
router.use(authMiddleware_1.authenticateToken, adminAuthMiddleware_1.authenticateAdmin);
router.get('/listings', adminController_1.getAllListings);
router.put('/listings/:id', adminController_1.updateListingStatus);
router.delete('/listings/:id', adminController_1.deleteListing);
router.get('/users', adminController_1.getAllUsers);
exports.default = router;
