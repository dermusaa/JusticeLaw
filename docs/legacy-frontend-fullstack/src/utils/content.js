// Static fallback content used until the API data is wired into pages.
import { Scale, Users, Briefcase, Gavel, Building2, Handshake, ShieldCheck, Award, Layers, Zap } from "lucide-react";

export const practiceAreaLinks = [
  { slug: "criminal-law", name: "Criminal Law", icon: Scale, summary: "Defense built on precision and discretion." },
  { slug: "family-law", name: "Family Law", icon: Users, summary: "Compassionate guidance through life's hardest moments." },
  { slug: "corporate-law", name: "Corporate Law", icon: Briefcase, summary: "Strategic counsel for companies at every stage." },
  { slug: "civil-law", name: "Civil Law", icon: Gavel, summary: "Resolving disputes with clarity and resolve." },
  { slug: "real-estate-law", name: "Real Estate Law", icon: Building2, summary: "Secure transactions and protected property rights." },
  { slug: "employment-law", name: "Employment Law", icon: Handshake, summary: "Fair outcomes for employers and employees." },
];

export const trustItems = [
  { icon: ShieldCheck, title: "Trusted & Confidential", text: "Your matters stay private." },
  { icon: Award, title: "Experienced Team", text: "Decades of combined practice." },
  { icon: Layers, title: "Wide Legal Services", text: "Six core practice areas." },
  { icon: Zap, title: "Fast & Effective", text: "Clear timelines, real progress." },
];

export const processSteps = [
  ["Consultation", "Tell us about your situation."], ["Case Evaluation", "We assess options and risks."],
  ["Legal Action", "We act decisively on your behalf."], ["Results", "We pursue the best outcome."],
];

// Fictional success stories (demo content, not real cases).
export const caseStudies = [
  { title: "Commercial Lease Dispute Resolved", area: "Civil Law", result: "Settlement reached in 6 weeks", text: "A fictional retail tenant avoided eviction and renegotiated terms after a disputed rent clause." },
  { title: "Family Mediation Agreement", area: "Family Law", result: "Agreement without trial", text: "A fictional custody arrangement was settled through mediation, protecting the children's routine." },
  { title: "Startup Incorporation & Contracts", area: "Corporate Law", result: "Launched in 3 weeks", text: "A fictional startup received incorporation, founder agreements and vendor contracts." },
  { title: "Wrongful Termination Claim", area: "Employment Law", result: "Compensation secured", text: "A fictional employee obtained fair compensation after an improper dismissal." },
];

export const aboutStats = [["15+", "Years of Experience"], ["1,200+", "Matters Handled (demo)"], ["6", "Practice Areas"], ["98%", "Client Satisfaction (demo)"]];
