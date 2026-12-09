import { Router } from "express";
import * as c from "../controllers/caseController.js";
import { validate, idParam } from "../validators/authValidators.js";
import { updateSchema, noteSchema, statusSchema } from "../validators/caseValidators.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();
const staff = requireRole("LAWYER", "ADMIN");
router.get("/", c.list);
router.get("/:id", idParam, c.get);
router.post("/:id/updates", staff, idParam, validate(updateSchema), c.addUpdate);
router.post("/:id/notes", staff, idParam, validate(noteSchema), c.addNote);
router.patch("/:id/status", staff, idParam, validate(statusSchema), c.setStatus);
export default router;
