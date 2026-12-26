"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const aiController_1 = require("../controllers/aiController");
const router = (0, express_1.Router)();
const aiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000,
    max: 30,
    keyGenerator: (req) => { var _a; return (_a = req.ip) !== null && _a !== void 0 ? _a : "unknown"; },
    message: { message: "AI request limit reached. Please wait before trying again." },
    standardHeaders: true,
    legacyHeaders: false,
});
router.post("/ask-expert", aiLimiter, aiController_1.askUgandaRentalExpert);
router.post("/generate-description", aiLimiter, aiController_1.generateListingDescription);
exports.default = router;
