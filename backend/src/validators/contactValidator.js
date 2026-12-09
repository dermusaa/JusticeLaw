import { z } from "zod";

// Server-side validation for the public contact form.
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(200).optional(), // honeypot: real users leave it empty (checked in controller)
});

// Consultation booking form. The service validates the selected area against active records.
export const consultationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().regex(/^[+\d][\d\s().-]{6,19}$/, "Please enter a valid phone number."),
  practiceArea: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(200).optional(), // honeypot
});
