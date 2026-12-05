// All data below is FICTIONAL demonstration content. No real people, cases or results.
export const practiceAreas = [
  { id: "criminal-law", name: "Criminal Law", icon: "gavel", short: "Defense and representation in criminal cases.", long: "Our demonstration criminal defense team illustrates how a firm might present investigation support, hearings, trials and appeals. This is sample text and not legal advice.", points: ["Investigation and evidence review", "Bail and pre-trial hearings", "Trial representation", "Appeals and post-conviction review"] },
  { id: "family-law", name: "Family Law", icon: "family", short: "Divorce, custody, and family legal matters.", long: "A sample description of family law services: divorce settlements, custody arrangements, support agreements and mediation. Fictional demonstration content only.", points: ["Divorce and separation", "Child custody and support", "Mediation", "Prenuptial agreements"] },
  { id: "business-law", name: "Business Law", icon: "briefcase", short: "Legal solutions for businesses and startups.", long: "Sample copy describing company formation, contracts, compliance and commercial disputes for businesses of every size. Not legal advice.", points: ["Company formation", "Commercial contracts", "Compliance and governance", "Mergers and acquisitions"] },
  { id: "real-estate-law", name: "Real Estate Law", icon: "building", short: "Property, contracts, and real estate disputes.", long: "Sample description of property transactions, lease agreements, title review and boundary disputes. Fictional demonstration content only.", points: ["Purchase and sale contracts", "Lease agreements", "Title and boundary review", "Property dispute resolution"] },
  { id: "civil-litigation", name: "Civil Litigation", icon: "scales", short: "Representation in civil disputes and claims.", long: "Sample copy about representing clients in civil disputes, from pre-action negotiation through hearings. Not legal advice.", points: ["Pre-action negotiation", "Claims and defenses", "Court hearings", "Settlement strategy"] },
  { id: "employment-law", name: "Employment Law", icon: "user", short: "Workplace rights and employment disputes.", long: "Sample description of workplace rights, contracts, dismissal disputes and employer compliance. Fictional demonstration content only.", points: ["Employment contracts", "Dismissal disputes", "Workplace policies", "Settlement agreements"] },
];

export const lawyers = [
  { id: "omar-al-hassan", name: "Omar Al-Hassan", role: "Senior Partner", spec: "Criminal Law, Litigation", years: 20, portrait: "a", email: "omar@demo.justicelaw.test", phone: "+00 000 000 0001", bio: "Fictional senior partner profile used to demonstrate how attorney biographies appear on the site. Leads the demonstration criminal defense and litigation teams." },
  { id: "lina-al-khatib", name: "Lina Al-Khatib", role: "Partner", spec: "Family Law, Civil Law", years: 14, portrait: "b", email: "lina@demo.justicelaw.test", phone: "+00 000 000 0002", bio: "Fictional partner profile. Demonstrates how family and civil law practice areas are presented alongside an attorney's experience." },
  { id: "khaled-mansour", name: "Khaled Mansour", role: "Legal Associate", spec: "Business Law, Contracts", years: 7, portrait: "c", email: "khaled@demo.justicelaw.test", phone: "+00 000 000 0003", bio: "Fictional associate profile. Demonstrates a business and contracts specialist with a focus on startups and commercial agreements." },
];

export const caseStudies = [
  { id: "high-profile-defense-case", title: "High-Profile Defense Case", category: "Criminal Law", art: "gavel", summary: "Full acquittal for our client in a complex criminal case.", body: ["This is a fictional case study created for demonstration. The client faced a multi-count charge supported by extensive documentary evidence.", "The demonstration team reviewed every exhibit, challenged the admissibility of key material and presented an alternative account at trial.", "The fictional outcome: a full acquittal on all counts. No real person or proceeding is represented."], outcome: "Full acquittal (fictional)" },
  { id: "property-dispute-resolution", title: "Property Dispute Resolution", category: "Real Estate", art: "house", summary: "Successfully resolved a major property ownership dispute.", body: ["A fictional dispute over ownership and boundaries of a residential property, used here as sample content.", "The team gathered title records, commissioned a survey and negotiated a settlement before trial.", "The fictional outcome: ownership confirmed and boundaries agreed in writing."], outcome: "Ownership confirmed (fictional)" },
  { id: "corporate-contract-case", title: "Corporate Contract Case", category: "Business Law", art: "handshake", summary: "Secured a favorable contract settlement for our client.", body: ["A fictional commercial supply contract dispute between two companies, written for demonstration purposes only.", "The team identified an ambiguity in the delivery terms and used it to open settlement talks.", "The fictional outcome: a revised agreement on terms favorable to the client."], outcome: "Favorable settlement (fictional)" },
];

export const articles = [
  { id: "understanding-commercial-contracts", title: "Understanding Commercial Contracts", category: "Business", date: "Nov 12, 2026", excerpt: "A sample introduction to the clauses that matter most.", body: ["This article is fictional demonstration content and is not legal advice.", "Commercial contracts usually define the parties, scope, price, term and how disputes are handled. Read each of these sections carefully before signing."] },
  { id: "preparing-for-a-consultation", title: "Preparing for a Legal Consultation", category: "Guidance", date: "Oct 28, 2026", excerpt: "Questions and documents to bring to a first meeting.", body: ["This article is fictional demonstration content and is not legal advice.", "Bring a short timeline of events, copies of relevant documents and a list of questions. Clear preparation makes a first meeting more useful."] },
  { id: "tenant-and-landlord-basics", title: "Tenant and Landlord Basics", category: "Real Estate", date: "Oct 05, 2026", excerpt: "Sample overview of common lease questions.", body: ["This article is fictional demonstration content and is not legal advice.", "Leases set out rent, duration, repairs and notice periods. Keep a copy and record all communication in writing."] },
];

export const clients = [
  { id: "c1", name: "Ahmad Ali", email: "ahmad@demo.justicelaw.test", phone: "+00 000 000 1001", company: "" },
  { id: "c2", name: "Rana Yassin", email: "rana@demo.justicelaw.test", phone: "+00 000 000 1002", company: "" },
  { id: "c3", name: "Tech Solutions", email: "office@techsolutions.demo.test", phone: "+00 000 000 1003", company: "Tech Solutions" },
  { id: "c4", name: "Khaled Omar", email: "khaledo@demo.justicelaw.test", phone: "+00 000 000 1004", company: "" },
];

export const cases = [
  { id: "k1", title: "Property Dispute", clientId: "c1", client: "Ahmad Ali", area: "Real Estate", status: "In Progress", date: "2026-12-01", lawyerId: "omar-al-hassan", notes: "Boundary survey ordered." },
  { id: "k2", title: "Divorce Settlement", clientId: "c2", client: "Rana Yassin", area: "Family Law", status: "Closed", date: "2026-11-28", lawyerId: "lina-al-khatib", notes: "Settlement signed." },
  { id: "k3", title: "Corporate Contract", clientId: "c3", client: "Tech Solutions", area: "Business Law", status: "In Progress", date: "2026-11-25", lawyerId: "khaled-mansour", notes: "Draft under review." },
  { id: "k4", title: "Criminal Defense", clientId: "c4", client: "Khaled Omar", area: "Criminal Law", status: "Pending", date: "2026-11-20", lawyerId: "omar-al-hassan", notes: "Awaiting hearing date." },
];

export const consultations = [
  { id: "q1", name: "Ahmad Saleh", email: "asaleh@demo.test", phone: "+00 000 000 2001", area: "Family Law", message: "Demo request about a custody question.", status: "New", createdAt: Date.now() - 2 * 3600e3 },
  { id: "q2", name: "Rana Yassin", email: "rana@demo.justicelaw.test", phone: "+00 000 000 1002", area: "Real Estate", message: "Demo request about a lease.", status: "New", createdAt: Date.now() - 4 * 3600e3 },
  { id: "q3", name: "Fadi Nabulsi", email: "fadi@demo.test", phone: "+00 000 000 2003", area: "Business Law", message: "Demo request about a contract.", status: "Contacted", createdAt: Date.now() - 5 * 3600e3 },
];

export const documents = [
  { id: "d1", caseId: "k1", clientId: "c1", name: "Title-deed-copy.pdf", size: "212 KB", date: "2026-11-30" },
  { id: "d2", caseId: "k1", clientId: "c1", name: "Survey-report.pdf", size: "1.4 MB", date: "2026-12-02" },
  { id: "d3", caseId: "k3", clientId: "c3", name: "Supply-agreement-draft.docx", size: "88 KB", date: "2026-11-26" },
];

export const messages = [
  { id: "m1", clientId: "c1", from: "lawyer", text: "Hello Ahmad, the survey has been ordered. We will update you this week.", at: "2026-12-02 10:12" },
  { id: "m2", clientId: "c1", from: "client", text: "Thank you. Do you need any other documents from me?", at: "2026-12-02 11:40" },
];

export const posts = articles.map((a) => ({ ...a, body: a.body.join("\n\n"), published: true }));

export const pages = [
  { id: "about", title: "About Us", body: "JusticeLaw is a fictional law firm created for portfolio demonstration. Every person, case, statistic and testimonial shown on this site is invented. The site shows how a premium legal practice could present its services online." },
  { id: "privacy", title: "Privacy Policy", body: "This is a demonstration website. It does not collect real personal data. Anything typed into forms stays in your own browser storage and can be cleared at any time. A production deployment would need a privacy policy reviewed by a qualified lawyer." },
  { id: "terms", title: "Terms and Conditions", body: "This website is a portfolio demonstration. Nothing on it is an offer of legal services. Do not submit real or confidential information. A production deployment would require terms drafted and reviewed by a qualified lawyer." },
  { id: "disclaimer", title: "Legal Disclaimer", body: "The content on this website is fictional and provided for demonstration only. It is not legal advice, and no attorney-client relationship is created by using it. Statistics shown on the home page are fictional and are not verified achievements." },
];

export const settings = [
  { id: "site", name: "JusticeLaw", email: "contact@demo.justicelaw.test", phone: "+00 000 000 0000", address: "100 Example Street, Demo City", heroTitle: "Professional|Legal Services|You Can Trust", heroText: "Experienced attorneys providing reliable legal solutions for individuals and businesses." },
];

export const users = [
  { id: "u-admin", email: "admin@demo.justicelaw.test", name: "Admin", role: "ADMIN" },
  { id: "u-lawyer", email: "lawyer@demo.justicelaw.test", name: "Omar Al-Hassan", role: "LAWYER", lawyerId: "omar-al-hassan" },
  { id: "u-client", email: "client@demo.justicelaw.test", name: "Ahmad Ali", role: "CLIENT", clientId: "c1" },
];
export const DEMO_PASSWORD = "demo1234";

export const chart = { months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], values: [10, 16, 24, 22, 29, 32] };
