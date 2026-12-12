import { z } from "zod";
import { HttpError } from "../utils/asyncHandler.js";

export async function messageHistory(model, scope, query) {
  const parsed = z.object({ q: z.string().trim().max(200).optional(), before: z.string().min(1).max(40).optional() }).safeParse(query);
  if (!parsed.success) throw new HttpError(400, "Invalid history query.");
  const { q, before } = parsed.data;
  const where = { ...scope };
  if (q) where.body = { contains: q, mode: "insensitive" };
  if (before) {
    const cursor = await model.findFirst({ where: { ...where, id: before }, select: { createdAt: true } });
    if (!cursor) throw new HttpError(404, "Message unavailable.");
    where.OR = [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: before } }];
  }
  return model.findMany({
    where, select: { id: true, body: true, createdAt: true, senderId: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50,
  });
}
