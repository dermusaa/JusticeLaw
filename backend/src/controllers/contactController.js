import { contactSchema, consultationSchema } from "../validators/contactValidator.js";
import { createContactRequest, createConsultationRequest } from "../services/contactService.js";
import { notifyIntake } from "../services/mailService.js";

export async function submitContact(req, res, next) {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Please check the form fields.",
        fields: Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])),
      });
    }
    // Bots that fill the honeypot get a fake success and nothing is stored.
    if (parsed.data.website) return res.status(201).json({ ok: true });
    await createContactRequest(parsed.data);
    res.status(201).json({ ok: true });
    void notifyIntake();
  } catch (err) {
    next(err);
  }
}

export async function submitConsultation(req, res, next) {
  try {
    const parsed = consultationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Please check the form fields.", fields: Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])) });
    }
    if (parsed.data.website) return res.status(201).json({ ok: true });
    const saved = await createConsultationRequest(parsed.data);
    if (!saved) return res.status(400).json({ error: "Please check the form fields.", fields: { practiceArea: "Select an active practice area." } });
    res.status(201).json({ ok: true });
    void notifyIntake();
  } catch (err) {
    next(err);
  }
}
