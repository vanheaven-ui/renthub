"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const router = (0, express_1.Router)();
// Public route to get a user's profile by ID
router.get("/:userId", userController_1.getUserById);
exports.default = router;
