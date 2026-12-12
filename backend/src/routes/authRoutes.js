import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as c from "../controllers/authController.js";
import * as v from "../validators/authValidators.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
// Brute-force protection: limits failed AND successful attempts per IP.
const strict = () => rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many attempts. Try again later." } });

router.get("/me", c.me);
router.post("/register", strict(), v.validate(v.registerSchema), c.register);
router.post("/login", strict(), v.validate(v.loginSchema), c.login);
router.post("/logout", c.logout);
router.post("/verify-email", strict(), v.validate(v.tokenSchema), c.verifyEmail);
router.post("/forgot-password", strict(), v.validate(v.forgotSchema), c.forgotPassword);
router.post("/reset-password", strict(), v.validate(v.resetSchema), c.resetPassword);
router.post("/change-password", requireAuth, strict(), v.validate(v.changePasswordSchema), c.changePassword);
router.patch("/profile", requireAuth, v.validate(v.profileSchema), c.updateProfile);
router.post("/delete-account", requireAuth, strict(), v.validate(v.deleteSchema), c.deleteAccount);
export default router;
