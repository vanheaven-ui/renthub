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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const http_1 = __importDefault(require("http"));
const socket_1 = require("./socket");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const listingRoutes_1 = __importDefault(require("./routes/listingRoutes"));
const bookingRoutes_1 = __importDefault(require("./routes/bookingRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
const reviewRoutes_1 = __importDefault(require("./routes/reviewRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const messageRoutes_1 = __importDefault(require("./routes/messageRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const aiRoutes_1 = __importDefault(require("./routes/aiRoutes"));
const prisma_1 = require("./lib/prisma");
dotenv_1.default.config();
const app = (0, express_1.default)();
// Trust proxy (important for cookies and secure headers in production)
app.set("trust proxy", 1);
// CORS
const corsOptions = {
    origin: process.env.FRONTEND_URL,
    credentials: true,
};
app.use((0, cors_1.default)(corsOptions));
// Core middleware
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
// HTTP + Socket setup
const server = http_1.default.createServer(app);
(0, socket_1.initSocket)(server);
// Routes
app.use("/api/auth", authRoutes_1.default);
app.use("/api/listings", listingRoutes_1.default);
app.use("/api/bookings", bookingRoutes_1.default);
app.use("/api/payments", paymentRoutes_1.default);
app.use("/api/reviews", reviewRoutes_1.default);
app.use("/api/admin", adminRoutes_1.default);
app.use("/api/bookings", messageRoutes_1.default);
app.use("/api/users", userRoutes_1.default);
app.use("/api/ai", aiRoutes_1.default);
// Health check endpoint
app.get("/", (_req, res) => {
    res.status(200).json({
        message: "RentHub API is live and running!",
        environment: process.env.NODE_ENV || "development",
        timestamp: new Date().toISOString(),
        uptime: `${process.uptime().toFixed(2)} seconds`,
        documentation: "https://renthub-docs.vercel.app",
    });
});
// Start server
const PORT = process.env.PORT || 5000;
const serverInstance = server.listen(PORT, () => {
    console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
});
//  Graceful Shutdown Handling (Centralized) ---
const shutdown = () => __awaiter(void 0, void 0, void 0, function* () {
    console.log("Shutting down gracefully...");
    yield prisma_1.prisma.$disconnect();
    serverInstance.close(() => {
        console.log("HTTP server closed.");
        process.exit(0);
    });
});
// Handle common shutdown signals
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("beforeExit", shutdown);
