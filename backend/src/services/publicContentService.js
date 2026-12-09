// Database access for public site content. Controllers never touch Prisma directly.
import { prisma } from "../config/prisma.js";

export const listPracticeAreas = () =>
  prisma.practiceArea.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });

export const getPracticeAreaBySlug = (slug) => prisma.practiceArea.findFirst({ where: { slug, isActive: true } });

export const listTestimonials = () =>
  prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: { createdAt: "desc" } });

export const listArticles = () =>
  prisma.article.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
    select: { id: true, slug: true, title: true, excerpt: true, body: true, category: true, publishedAt: true },
  });

export const getArticleBySlug = (slug) => prisma.article.findFirst({ where: { slug, isPublished: true } });

const lawyerSelect = {
  slug: true, title: true, bio: true, yearsExperience: true,
  user: { select: { firstName: true, lastName: true } },
  practiceAreas: { select: { name: true, slug: true } },
};
export const listLawyers = () => prisma.lawyerProfile.findMany({ where: { isPublic: true, user: { isActive: true } }, select: lawyerSelect });
export const getLawyerBySlug = (slug) => prisma.lawyerProfile.findFirst({ where: { slug, isPublic: true, user: { isActive: true } }, select: lawyerSelect });
