import { Router } from "express";
import rateLimit from "express-rate-limit";
import { askUgandaRentalExpert } from "../controllers/aiController";
import { validateRequest } from "../middleware/validationMiddleware";
import { askExpertSchema } from "../validation/schemas";

const router = Router();

// Per-IP rate limit
const aiIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // 30 requests per hour per IP
  message: { message: "AI request limit reached. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Per-user rate limit (for authenticated users)
const aiUserLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // 30 requests per hour per user
  keyGenerator: (req) => {
    const user = (req as any).user;
    return user?.id || req.ip;
  },
  message: { message: "AI request limit reached. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/ask-expert", aiIpLimiter, aiUserLimiter, validateRequest(askExpertSchema), askUgandaRentalExpert);

export default router;
