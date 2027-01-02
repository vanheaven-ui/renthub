import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import http from "http";
import { randomUUID } from "crypto";
import { initSocket } from "./socket";
import authRoutes from "./routes/authRoutes";
import listingRoutes from "./routes/listingRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import reviewRoutes from "./routes/reviewRoutes";
import adminRoutes from "./routes/adminRoutes";
import messageRoutes from "./routes/messageRoutes";
import userRoutes from "./routes/userRoutes";
import aiRoutes from "./routes/aiRoutes";
import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";
import pinoHttp from "pino-http";
import { Sentry } from "./sentry";

dotenv.config();

const app = express();

// Trust proxy (important for cookies and secure headers in production, and for accurate rate limiting behind Render)
app.set("trust proxy", 1);

// Parse CORS_ORIGINS from environment
function getCorsOrigins(): string[] {
  const corsOrigins = process.env.CORS_ORIGINS;
  const frontendUrl = process.env.FRONTEND_URL;

  if (!corsOrigins) {
    return frontendUrl ? [frontendUrl] : [];
  }

  return corsOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
}

// CORS with allow-list
const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const allowedOrigins = getCorsOrigins();
    if (allowedOrigins.length === 0) {
      callback(new Error('CORS_ORIGINS or FRONTEND_URL must be set'));
      return;
    }

    if (!origin) {
      callback(null, true); // Allow requests with no origin (mobile apps, etc.)
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// Security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  frameguard: {
    action: 'deny',
  },
  xContentTypeOptions: true,
}));

// Request ID middleware
app.use((req, res, next) => {
  req.id = req.headers["x-request-id"] as string || randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
});

// Structured logging with pino-http
app.use(pinoHttp({
  logger,
  customLogLevel: (res, err) => {
    const statusCode = res.statusCode || 200;
    if (statusCode >= 500) return "error";
    if (statusCode >= 400) return "warn";
    return "info";
  },
  customProps: (req, res) => ({
    requestId: req.id,
  }),
}));

// Core middleware
app.use(express.json());
app.use(cookieParser());

// HTTP + Socket setup
const server = http.createServer(app);
const io = initSocket(server);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", messageRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ai", aiRoutes);

// Health check endpoint with database check
app.get("/health", async (req, res) => {
  try {
    // Check database connectivity with timeout
    const dbCheck = await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error("Database timeout")), 5000)),
    ]);
    
    res.status(200).json({ status: "ok" });
  } catch (error) {
    res.status(503).json({ status: "error" });
  }
});

// Root endpoint (keep existing)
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
  logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
});

// Graceful Shutdown Handling (run only once, with forced-exit timeout)
let isShuttingDown = false;
const SHUTDOWN_TIMEOUT = 10000; // 10 seconds

const shutdown = async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  logger.info("Shutting down gracefully...");
  
  // Force exit after timeout
  const forceExit = setTimeout(() => {
    logger.error("Forced exit after timeout");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  try {
    // Close Socket.io
    if (io) {
      await new Promise<void>((resolve) => {
        io.close(() => {
          logger.info("Socket.io closed");
          resolve();
        });
      });
    }

    // Close HTTP server
    await new Promise<void>((resolve) => {
      serverInstance.close(() => {
        logger.info("HTTP server closed");
        resolve();
      });
    });

    // Disconnect Prisma
    await prisma.$disconnect();
    logger.info("Prisma disconnected");

    clearTimeout(forceExit);
    process.exit(0);
  } catch (error) {
    logger.error({ error }, "Error during shutdown");
    clearTimeout(forceExit);
    process.exit(1);
  }
};

// Handle common shutdown signals
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("beforeExit", shutdown);

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  logger.error({ error }, "Uncaught exception");
  Sentry.captureException(error);
  shutdown();
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error({ reason, promise }, "Unhandled rejection");
  Sentry.captureException(reason);
});
