import { asyncHandler } from "../utils/asyncHandler.js";
import * as admin from "../services/adminService.js";

export const stats = asyncHandler(async (_req, res) => res.json(await admin.stats()));
export const users = asyncHandler(async (_req, res) => res.json(await admin.listUsers()));
export const setUserActive = asyncHandler(async (req, res) => res.json(await admin.setUserActive(req.user.id, req.params.id, req.body.isActive, req.ip)));
export const contacts = asyncHandler(async (_req, res) => res.json(await admin.listContactRequests()));
export const setContactStatus = asyncHandler(async (req, res) => res.json(await admin.setContactStatus(req.user.id, req.params.id, req.body.status, req.ip)));
export const auditLogs = asyncHandler(async (_req, res) => res.json(await admin.listAuditLogs()));
export const consultations = asyncHandler(async (_req, res) => res.json(await admin.listConsultations()));
export const setConsultationStatus = asyncHandler(async (req, res) => res.json(await admin.setConsultationStatus(req.user.id, req.params.id, req.body.status, req.ip)));
