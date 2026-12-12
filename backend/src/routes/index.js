// Route registry. Later phases add their routers here (auth, cases, ...).
import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as c from "../controllers/publicContentController.js";
import authRoutes from "./authRoutes.js";
import caseRoutes from "./caseRoutes.js";
import adminRoutes from "./adminRoutes.js";
import { publicSiteContent } from "./managementRoutes.js";
import officeRoutes from "./officeRoutes.js";
import documentRoutes from "./documentRoutes.js";
import portalRoutes from "./portalRoutes.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { submitContact, submitConsultation } from "../controllers/contactController.js";
import { prisma } from "../config/prisma.js";

// Stricter limit for the public form to reduce spam.
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false });

const router = Router();
router.get("/ready", async (_req, res) => {
  try {
    await prisma.siteContent.count();
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});
router.get("/site-content", publicSiteContent);
router.get("/practice-areas", c.practiceAreas);
router.get("/practice-areas/:slug", c.practiceAreaBySlug);
router.get("/testimonials", c.testimonials);
router.get("/articles", c.articles);
router.get("/articles/:slug", c.articleBySlug);
router.get("/lawyers", c.lawyers);
router.get("/lawyers/:slug", c.lawyerBySlug);
router.use("/auth", authRoutes);
router.use("/cases", requireAuth, caseRoutes);
router.use("/office", officeRoutes);
router.use("/documents", documentRoutes);
router.use("/portal", portalRoutes);
router.use("/admin", requireRole("ADMIN"), adminRoutes);
router.post("/contact", contactLimiter, submitContact);
router.post("/consultations", contactLimiter, submitConsultation);
export default router;
