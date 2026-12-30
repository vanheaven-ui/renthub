import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  askUgandaRentalExpert,
  generateListingDescription,
} from "../controllers/aiController";

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  // Default keyGenerator handles IPv6 correctly when trust proxy is enabled
  message: { message: "AI request limit reached. Please wait before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/ask-expert", aiLimiter, askUgandaRentalExpert);
router.post("/generate-description", aiLimiter, generateListingDescription);

export default router;
