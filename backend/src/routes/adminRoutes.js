import { Router } from "express";
import { ContactStatus } from "@prisma/client";
import { z } from "zod";
import * as c from "../controllers/adminController.js";
import { validate, idParam } from "../validators/authValidators.js";
import { activeSchema, contactStatusSchema } from "../validators/caseValidators.js";
import managementRoutes from "./managementRoutes.js";
import records from "./recordRoutes.js";
import appointmentRoutes from "./appointmentRoutes.js";

const router = Router(); // mounted behind requireRole("ADMIN")
router.get("/stats", c.stats);
router.get("/users", c.users);
router.patch("/users/:id/active", idParam, validate(activeSchema), c.setUserActive);
router.get("/contact-requests", c.contacts);
router.patch("/contact-requests/:id", idParam, validate(contactStatusSchema), c.setContactStatus);
router.get("/consultations", c.consultations);
router.patch("/consultations/:id", idParam, validate(z.object({ status: z.enum(ContactStatus) })), c.setConsultationStatus);
router.get("/audit-logs", c.auditLogs);
router.use(records);
router.use(managementRoutes);
router.use(appointmentRoutes);
export default router;
