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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const globalForPrisma = global;
exports.prisma = (_a = globalForPrisma.prisma) !== null && _a !== void 0 ? _a : new client_1.PrismaClient({
    log: process.env.NODE_ENV === "production"
        ? ["warn", "error"]
        : ["warn", "error"],
    errorFormat: "pretty", // Human-readable errors
});
// Retry connection on init (helps with cold starts/DB lag)
let retryCount = 0;
const maxRetries = 5;
const connectWithRetry = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield exports.prisma.$connect();
        console.log("✅ Prisma connected successfully");
    }
    catch (err) {
        if (retryCount < maxRetries) {
            retryCount++;
            console.warn(`⚠️ Prisma connection failed (attempt ${retryCount}/${maxRetries}):`, err);
            setTimeout(connectWithRetry, 2000 * retryCount); // Exponential backoff
        }
        else {
            console.error("❌ Prisma connection failed after retries:", err);
            process.exit(1);
        }
    }
});
if (process.env.NODE_ENV !== "production")
    globalForPrisma.prisma = exports.prisma;
// Auto-connect on import (non-blocking)
connectWithRetry().catch(console.error);
