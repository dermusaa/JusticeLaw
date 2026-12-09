import { prisma } from "../config/prisma.js";

export const createContactRequest = ({ name, email, subject, message }) =>
  prisma.contactRequest.create({ data: { name, email, subject, message } });

export async function createConsultationRequest({ name, email, phone, practiceArea, message }) {
  const area = await prisma.practiceArea.findFirst({ where: { name: practiceArea, isActive: true }, select: { name: true } });
  if (!area) return null;
  return prisma.consultationRequest.create({ data: { name, email, phone, practiceArea: area.name, message } });
}
