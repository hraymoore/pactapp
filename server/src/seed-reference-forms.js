// Common government/tax forms that come up alongside the kinds of
// contracts Pact already covers (hiring a contractor, bringing on an
// employee, forming a business). Deliberately a short, curated list rather
// than "every IRS form" — these are the ones that actually pair with a
// Pact contract. Each one links straight to the issuing agency's own
// current page rather than a copy Pact hosts, since these forms are
// revised on the agency's own schedule (see db.js's reference_forms
// comment for why that matters).
const REFERENCE_FORM_SEED = [
  {
    name: "Form W-9 — Request for Taxpayer Identification Number and Certification",
    agency: "IRS",
    category: "Hiring an independent contractor",
    description: "Collect this from a freelancer or contractor before you pay them — it gives you the Tax ID/SSN you'll need to file their 1099 at year-end. Pair it with a Freelance Services Agreement or Consulting & Advisory Agreement.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-w-9",
    keywords: "w9 w-9 contractor tin ssn taxpayer id freelance",
  },
  {
    name: "Form 1099-NEC — Nonemployee Compensation",
    agency: "IRS",
    category: "Paying a contractor",
    description: "File this for any independent contractor you paid $600 or more during the year. This is the form that replaced using 1099-MISC for contractor pay.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-1099-nec",
    keywords: "1099 1099nec nonemployee compensation contractor payment",
  },
  {
    name: "Form 1099-MISC — Miscellaneous Information",
    agency: "IRS",
    category: "Paying a contractor",
    description: "Still used for rent, prizes and awards, attorney payments, and other miscellaneous payments that aren't contractor compensation (that's 1099-NEC instead).",
    official_url: "https://www.irs.gov/forms-pubs/about-form-1099-misc",
    keywords: "1099 1099misc rent prize award attorney payment",
  },
  {
    name: "Form 1099-K — Payment Card and Third Party Network Transactions",
    agency: "IRS",
    category: "Paying a contractor",
    description: "Issued by payment processors and marketplaces (not usually something you file yourself) when card or third-party network payments to one person cross the reporting threshold.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-1099-k",
    keywords: "1099 1099k payment processor marketplace card network",
  },
  {
    name: "Form I-9 — Employment Eligibility Verification",
    agency: "USCIS",
    category: "Hiring an employee",
    description: "Required for every new employee (not contractors) within 3 days of their start date, to verify identity and work authorization. Keep it on file — it isn't filed with the government, but it must be produced if requested.",
    official_url: "https://www.uscis.gov/i-9",
    keywords: "i9 i-9 employment eligibility verification employee hire",
  },
  {
    name: "Form W-4 — Employee's Withholding Certificate",
    agency: "IRS",
    category: "Hiring an employee",
    description: "A new employee fills this out so you know how much federal income tax to withhold from their paycheck. For employees (W-2), not contractors.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-w-4",
    keywords: "w4 w-4 withholding employee payroll",
  },
  {
    name: "Form W-2 — Wage and Tax Statement",
    agency: "IRS",
    category: "Paying an employee",
    description: "What you issue to each employee (and file with the SSA) after the year ends, reporting their wages and the taxes withheld.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-w-2",
    keywords: "w2 w-2 wage tax statement employee",
  },
  {
    name: "Form SS-4 — Application for Employer Identification Number (EIN)",
    agency: "IRS",
    category: "Forming a business",
    description: "Apply for the EIN your business needs before it can hire anyone, open a business bank account, or file its own tax returns. Pair it with your Articles of Organization / Operating Agreement.",
    official_url: "https://www.irs.gov/forms-pubs/about-form-ss-4",
    keywords: "ss4 ss-4 ein employer identification number ein application",
  },
];

function seedReferenceForms(db) {
  const { count } = db.prepare("SELECT COUNT(*) as count FROM reference_forms").get();
  if (count > 0) return;
  const insert = db.prepare(
    "INSERT INTO reference_forms (name, agency, category, description, official_url, keywords) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const f of REFERENCE_FORM_SEED) {
    insert.run(f.name, f.agency, f.category, f.description, f.official_url, f.keywords);
  }
  console.log(`[pact] seeded ${REFERENCE_FORM_SEED.length} reference forms`);
}

module.exports = { seedReferenceForms, REFERENCE_FORM_SEED };
