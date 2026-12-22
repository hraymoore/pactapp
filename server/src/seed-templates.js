// Template catalog. `keywords` are extra search terms a user might type
// that don't appear in the name/genre/description verbatim (e.g. "car"
// should find "Vehicle Bill of Sale", "lawyer" should find "Legal
// Services" templates) — see routes/templates.js for how search matches
// against name + genre + description + keywords.
const TEMPLATE_SEED = [
  // ---- Freelance & Gig ----
  {
    name: "Freelance Services Agreement",
    genre: "Freelance & Gig",
    tier: "starter",
    desc: "Scope, deliverables, payment schedule and IP assignment for independent contractors, with the usual revisions, confidentiality and termination terms spelled out.",
    keywords: "gig contractor freelancer scope of work",
    body: [
      "FREELANCE SERVICES AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [CLIENT NAME] (\"Client\") and [FREELANCER " +
        "NAME] (\"Freelancer\").",
      "",
      "1. SERVICES",
      "Freelancer will provide the following services: [DESCRIBE SERVICES / DELIVERABLES]. Detailed " +
        "specifications may be attached as Exhibit A.",
      "",
      "2. TIMELINE",
      "Work will begin on [START DATE]. The deliverables above are due on or before [DUE DATE(S)], subject to " +
        "any delay caused by Client's late feedback or late provision of materials Freelancer needs.",
      "",
      "3. PAYMENT",
      "Client will pay Freelancer [CHOOSE ONE: a flat fee of $[AMOUNT] / an hourly rate of $[AMOUNT]/hour], " +
        "payable [SCHEDULE — e.g., 50% upfront and 50% on delivery, or monthly]. Invoices not paid within " +
        "[NUMBER] days of the due date accrue a late fee of [PERCENTAGE]% per month.",
      "",
      "4. REVISIONS",
      "This engagement includes up to [NUMBER] rounds of revisions on each deliverable. Additional revisions, or " +
        "work outside the scope described in Section 1, will be billed at $[RATE] or require a written change " +
        "order before Freelancer begins the additional work.",
      "",
      "5. INDEPENDENT CONTRACTOR STATUS",
      "Freelancer is an independent contractor, not an employee of Client. Freelancer is responsible for their " +
        "own taxes, insurance, and equipment, and is not entitled to employee benefits.",
      "",
      "6. OWNERSHIP OF WORK PRODUCT",
      "Upon full payment, Client owns all rights to the final deliverables. Freelancer retains ownership of any " +
        "pre-existing tools, templates, or materials used to create the deliverables, and may use non-confidential " +
        "work from this engagement in their own portfolio unless the parties agree otherwise in writing.",
      "",
      "7. CONFIDENTIALITY",
      "Each party agrees to keep the other's confidential business information private, except as required by " +
        "law, both during and after this engagement.",
      "",
      "8. TERMINATION",
      "Either party may terminate this Agreement with [NOTICE PERIOD] written notice. Client will pay Freelancer " +
        "for all work completed up to the termination date.",
      "",
      "9. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "10. SIGNATURES",
      "By signing below (or electronically consenting), both parties agree to be bound by the terms of this " +
        "Agreement.",
      "",
      "[This is a starting-point draft, not legal advice. Review your state's independent-contractor " +
        "classification rules before relying on Section 5, and have counsel review before use in a high-stakes " +
        "engagement.]",
    ].join("\n"),
  },
  { name: "Independent Contractor Agreement", genre: "Freelance & Gig", tier: "starter", desc: "Classifies work relationship, sets milestones and termination terms.", keywords: "1099 contractor gig" },

  // ---- Real Estate ----
  {
    name: "Residential Lease Agreement",
    genre: "Real Estate",
    tier: "starter",
    desc: "Rent, security deposit, utilities, occupants and maintenance terms for a residential rental — general-purpose; see the Arkansas and Texas versions below for state-specific deposit/notice rules.",
    keywords: "rent apartment tenant landlord house lease",
    body: [
      "RESIDENTIAL LEASE AGREEMENT",
      "",
      "This Lease is entered into as of [DATE] by and between [LANDLORD NAME] (\"Landlord\") and [TENANT NAME] " +
        "(\"Tenant\") for the property located at [PROPERTY ADDRESS] (the \"Property\").",
      "",
      "1. TERM",
      "This Lease begins on [START DATE] and ends on [END DATE], or continues month-to-month thereafter unless " +
        "either party gives notice as described in Section 6.",
      "",
      "2. RENT",
      "Tenant agrees to pay $[AMOUNT] per month, due on the [DAY] of each month, payable by [PAYMENT METHOD]. A " +
        "late fee of $[AMOUNT] applies to rent received more than [NUMBER] days after it is due.",
      "",
      "3. SECURITY DEPOSIT",
      "Tenant will pay a security deposit of $[AMOUNT] before move-in. Landlord will return the deposit, less " +
        "any lawful deductions for unpaid rent or damage beyond normal wear and tear, within the time period " +
        "required under the law of [STATE], along with an itemized list of any deductions.",
      "",
      "4. UTILITIES & OCCUPANTS",
      "Tenant is responsible for the following utilities: [LIST, e.g., electricity, gas, internet]. Landlord is " +
        "responsible for: [LIST, e.g., water, trash, sewer]. Only the following persons may reside at the " +
        "Property: [LIST OCCUPANTS]. [Pets are / are not] permitted, subject to: [PET TERMS, if any].",
      "",
      "5. MAINTENANCE & REPAIRS",
      "Landlord is responsible for maintaining the Property in a habitable condition and making necessary " +
        "repairs within a reasonable time of notice. Tenant is responsible for damage beyond normal wear and " +
        "tear and for promptly reporting needed repairs.",
      "",
      "6. TERMINATION & NOTICE",
      "Either party must provide written notice as required under [STATE]'s residential landlord-tenant law " +
        "before ending a month-to-month tenancy, and before either party may act on a material breach of this " +
        "Lease.",
      "",
      "7. GOVERNING LAW",
      "This Lease is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "8. SIGNATURES",
      "By signing below (or electronically consenting), both parties agree to be bound by the terms of this Lease.",
      "",
      "[This is a starting-point draft, not legal advice. Landlord-tenant rules — deposit limits, return " +
        "deadlines, and required notice periods — vary significantly by state and sometimes by city; have " +
        "counsel review before use.]",
    ].join("\n"),
  },
  { name: "Commercial Lease Agreement", genre: "Real Estate", tier: "everyday", desc: "Build-out clauses, CAM charges and renewal options for commercial space.", keywords: "office retail space landlord tenant" },
  { name: "Property Sale Agreement", genre: "Real Estate", tier: "everyday", desc: "Purchase price, contingencies and closing timeline for property sales.", keywords: "house home buy sell closing" },

  // ---- HR & Employment ----
  { name: "Employment Offer Letter", genre: "HR & Employment", tier: "starter", desc: "Title, compensation, start date and at-will terms.", keywords: "job hire offer new employee" },
  {
    name: "Non-Disclosure Agreement (Mutual)",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Two-way confidentiality protection for hiring and partnership talks — standard definitions, exclusions and survival period.",
    keywords: "nda confidentiality secrecy mutual",
    body: [
      "MUTUAL NON-DISCLOSURE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, " +
        "the \"Parties\") in connection with [DESCRIBE PURPOSE — e.g., a potential business relationship, job " +
        "interview, or partnership discussion] (the \"Purpose\").",
      "",
      "1. CONFIDENTIAL INFORMATION",
      "\"Confidential Information\" means any non-public information disclosed by either Party, in any form, " +
        "that is identified as confidential or that a reasonable person would understand to be confidential, " +
        "including business plans, financials, product designs, and customer or technical information.",
      "",
      "2. EXCLUSIONS",
      "Confidential Information does not include information that: (a) is or becomes publicly available through " +
        "no fault of the receiving Party; (b) was already known to the receiving Party before disclosure; (c) is " +
        "independently developed without use of the disclosing Party's Confidential Information; or (d) is " +
        "required to be disclosed by law or court order, provided notice is given where legally permitted.",
      "",
      "3. OBLIGATIONS",
      "Each Party agrees to: (a) use the other Party's Confidential Information only for the Purpose; (b) not " +
        "disclose it to any third party without prior written consent, except to employees or advisors who need " +
        "to know it for the Purpose and are bound by confidentiality obligations at least as strict as these; " +
        "and (c) protect it with the same degree of care used for its own confidential information, and no less " +
        "than reasonable care.",
      "",
      "4. NO LICENSE",
      "Nothing in this Agreement grants either Party any license or rights to the other's Confidential " +
        "Information beyond what is needed for the Purpose.",
      "",
      "5. TERM",
      "This Agreement's confidentiality obligations continue for [NUMBER] years from the date of disclosure of " +
        "the relevant Confidential Information, even if the Parties' discussions regarding the Purpose end " +
        "sooner.",
      "",
      "6. RETURN OF MATERIALS",
      "Upon written request, each Party will promptly return or destroy all materials containing the other " +
        "Party's Confidential Information, except for one archival copy retained solely for legal-compliance " +
        "purposes.",
      "",
      "7. REMEDIES",
      "Each Party acknowledges that a breach of this Agreement may cause irreparable harm for which monetary " +
        "damages alone would be inadequate, entitling the non-breaching Party to seek injunctive relief in " +
        "addition to any other available remedy.",
      "",
      "8. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "9. SIGNATURES",
      "By signing below (or electronically consenting), both Parties agree to be bound by the terms of this " +
        "Agreement.",
      "",
      "[This is a starting-point draft, not legal advice. Customize the term length and scope of Confidential " +
        "Information for your situation, and have counsel review before signing anything high-stakes.]",
    ].join("\n"),
  },
  { name: "Employee Non-Compete Agreement", genre: "HR & Employment", tier: "everyday", desc: "Restricts post-employment competition within defined scope and duration.", keywords: "noncompete restrictive covenant" },
  { name: "Severance Agreement", genre: "HR & Employment", tier: "everyday", desc: "Separation terms, release of claims and final compensation.", keywords: "layoff termination separation" },
  {
    name: "Direct Deposit Authorization",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Employee authorization to pay wages by direct deposit instead of a paper check, with bank account details and a revocation process.",
    keywords: "direct deposit ach bank account payroll routing",
    body: [
      "DIRECT DEPOSIT AUTHORIZATION",
      "",
      "This authorization is given by [EMPLOYEE NAME] (\"Employee\") to [EMPLOYER NAME] (\"Employer\") to pay " +
        "Employee's wages by direct deposit (ACH) instead of a paper check.",
      "",
      "1. ACCOUNT INFORMATION",
      "Employee authorizes Employer to deposit net pay into the following account:",
      "Bank name: [BANK NAME]",
      "Account type: [CHECKING / SAVINGS]",
      "Routing number: [ROUTING NUMBER]",
      "Account number: [ACCOUNT NUMBER]",
      "Employee should attach a voided check or a bank-issued direct deposit form confirming these numbers.",
      "",
      "2. SPLIT DEPOSITS (OPTIONAL)",
      "To split pay across more than one account, list each account and the amount or percentage for each: " +
        "[ADDITIONAL ACCOUNTS / SPLIT INSTRUCTIONS].",
      "",
      "3. EFFECTIVE DATE",
      "This authorization takes effect on [DATE] or as soon as administratively possible, and applies to each " +
        "pay period until changed or revoked.",
      "",
      "4. CHANGES AND REVOCATION",
      "Employee may change or cancel this authorization at any time by submitting a new signed form to " +
        "Employer. Employer will act on a change within a reasonable time, typically before the next full pay " +
        "cycle.",
      "",
      "5. ERRORS",
      "If a deposit goes to the wrong account because of incorrect information Employee provided, Employee is " +
        "responsible for recovering those funds; Employer will assist in good faith but does not guarantee " +
        "recovery.",
      "",
      "6. SIGNATURES",
      "By signing below (or electronically consenting), Employee authorizes Employer to make deposits as " +
        "described above.",
      "",
      "[This form collects a bank routing and account number — sensitive financial information. Limit access " +
        "to payroll staff and store it the same way you would any other financial record.]",
    ].join("\n"),
  },
  {
    name: "Employee Handbook Acknowledgment",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Employee confirmation of receiving the handbook, that it isn't a contract, and that at-will employment and policy changes still apply.",
    keywords: "handbook acknowledgment policy at-will employee receipt",
    body: [
      "EMPLOYEE HANDBOOK ACKNOWLEDGMENT",
      "",
      "I, [EMPLOYEE NAME], acknowledge that I have received a copy of [COMPANY NAME]'s Employee Handbook, dated " +
        "[HANDBOOK DATE / VERSION].",
      "",
      "1. REVIEW",
      "I understand it is my responsibility to read the Handbook and to ask [HR CONTACT / MANAGER NAME] about " +
        "anything I don't understand.",
      "",
      "2. NOT A CONTRACT",
      "I understand the Handbook is a set of guidelines, not an employment contract, and does not guarantee " +
        "employment for any specific length of time. Unless a separate written agreement says otherwise, my " +
        "employment is at-will: either I or [COMPANY NAME] may end it at any time, for any lawful reason.",
      "",
      "3. CHANGES",
      "I understand [COMPANY NAME] may change, add to, or discontinue any policy in the Handbook at any time, " +
        "with or without notice, except where a change would violate a specific written agreement I have with " +
        "[COMPANY NAME] or applicable law.",
      "",
      "4. RELATED POLICIES",
      "I understand the Handbook may reference other policies (such as a code of conduct, safety rules, or " +
        "benefits summaries) that I am also responsible for following.",
      "",
      "5. SIGNATURE",
      "By signing below (or electronically consenting), I confirm I received the Handbook described above and " +
        "understand the terms of this Acknowledgment.",
      "",
      "[This is a starting-point draft. If your handbook includes state-specific policies (e.g., sick leave, " +
        "meal/rest breaks), have counsel confirm this acknowledgment fits your state's requirements before use.]",
    ].join("\n"),
  },

  // Three templates meant to be used together as one tuition-assistance
  // packet (see data-static/packets.json's "tuition-reimbursement" def):
  // pre-approve a class before enrolling, request reimbursement after
  // it's done, and -- for an employer that fronts the money as a loan
  // rather than reimbursing after the fact -- the loan/wage-assignment
  // paperwork for that. Each stands on its own too; nothing requires
  // using all three.
  {
    name: "Tuition Reimbursement Pre-Approval Request",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Employee request to pre-approve a class or program before enrolling, so it's confirmed to qualify for reimbursement before any money is spent.",
    keywords: "tuition reimbursement pre-approval education assistance course student",
    body: [
      "TUITION REIMBURSEMENT PRE-APPROVAL REQUEST",
      "",
      "WHEN TO USE THIS: Submit this before enrolling in a class, so Employee knows in advance whether it " +
        "will qualify for reimbursement under [COMPANY NAME]'s tuition assistance program, rather than finding " +
        "out after paying. Submit the companion Tuition Reimbursement Request only after the class is complete " +
        "and only for a course pre-approved here, if your program requires pre-approval at all.",
      "",
      "Employee Name: [EMPLOYEE NAME]",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Department: [DEPARTMENT]",
      "Date of Hire: [DATE OF HIRE]",
      "",
      "1. SCHOOL AND PROGRAM",
      "University or College Attending: [SCHOOL NAME]",
      "Is this an accredited institution? [YES / NO]",
      "Desired Degree or Certificate: [DEGREE OR CERTIFICATE]",
      "Anticipated Completion Date: [DATE]",
      "",
      "2. OTHER FINANCIAL ASSISTANCE",
      "Have you received, or will you receive, any other non-loan form of financial assistance (e.g., " +
        "scholarship, grant, veterans' education benefits) for the class(es) below? [YES / NO]",
      "If yes, describe the type and total dollar amount of that assistance: [DESCRIBE TYPE AND AMOUNT]",
      "",
      "3. COURSE(S) FOR WHICH PRE-APPROVAL IS REQUESTED",
      "(Most full-time programs run 12-15 credit hours a semester, which is typically 4-5 courses -- room for " +
        "up to five is provided below. Leave any unused course blank, or attach a continuation sheet for more " +
        "than five.)",
      "Course 1 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 1 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 2 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 2 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 3 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 3 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 4 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 4 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 5 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 5 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "",
      "4. ESTIMATED COST",
      "Estimated Tuition: [AMOUNT]",
      "Estimated Books and Fees: [AMOUNT]",
      "Estimated Total Cost: [AMOUNT]",
      "",
      "5. MINIMUM GRADE REQUIREMENT",
      "To qualify for reimbursement, Employee must earn a grade of [MINIMUM GRADE, e.g., \"C\" or better, or " +
        "\"Pass\" for a pass/fail course] in each course listed above, unless [COMPANY NAME] waives this " +
        "requirement in writing.",
      "",
      "6. ACKNOWLEDGMENT",
      "Employee understands that pre-approval under this Request does not by itself guarantee reimbursement. " +
        "Reimbursement is paid only after Employee submits a completed Tuition Reimbursement Request with the " +
        "required documentation, meets the grade requirement above, and otherwise satisfies the terms of " +
        "[COMPANY NAME]'s tuition assistance program, including any continued-employment requirement in that " +
        "program.",
      "",
      "7. SIGNATURES",
      "By signing below (or electronically consenting), Employee certifies the information above is accurate, " +
        "and [COMPANY NAME] confirms this course (or these courses) is pre-approved subject to the terms above.",
      "",
      "Employee Signature: _______________________  Date: _______________",
      "[COMPANY NAME] Representative Signature: _______________________  Date: _______________",
      "",
      "[This is a starting-point draft of an internal approval form, not legal advice or tax advice. If your " +
        "tuition assistance program is meant to qualify for tax-free treatment under IRS Section 127, confirm " +
        "the current annual cap and eligibility rules at IRS.gov before relying on this form.]",
    ].join("\n"),
  },
  {
    name: "Tuition Reimbursement Pre-Approval Request (Generic Terms)",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Same pre-approval form as the standard Tuition Reimbursement Pre-Approval Request, but with the grade requirement left as an open blank instead of a suggested example.",
    keywords: "tuition reimbursement pre-approval education assistance course student custom generic open terms",
    body: [
      "TUITION REIMBURSEMENT PRE-APPROVAL REQUEST (GENERIC TERMS)",
      "",
      "WHEN TO USE THIS: Use this instead of the standard Tuition Reimbursement Pre-Approval Request when " +
        "[COMPANY NAME] wants to write its own minimum-grade (or other completion) requirement from scratch, " +
        "rather than start from a suggested example. Everything else about the two versions is identical.",
      "",
      "Employee Name: [EMPLOYEE NAME]",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Department: [DEPARTMENT]",
      "Date of Hire: [DATE OF HIRE]",
      "",
      "1. SCHOOL AND PROGRAM",
      "University or College Attending: [SCHOOL NAME]",
      "Is this an accredited institution? [YES / NO]",
      "Desired Degree or Certificate: [DEGREE OR CERTIFICATE]",
      "Anticipated Completion Date: [DATE]",
      "",
      "2. OTHER FINANCIAL ASSISTANCE",
      "Have you received, or will you receive, any other non-loan form of financial assistance (e.g., " +
        "scholarship, grant, veterans' education benefits) for the class(es) below? [YES / NO]",
      "If yes, describe the type and total dollar amount of that assistance: [DESCRIBE TYPE AND AMOUNT]",
      "",
      "3. COURSE(S) FOR WHICH PRE-APPROVAL IS REQUESTED",
      "(Most full-time programs run 12-15 credit hours a semester, which is typically 4-5 courses -- room for " +
        "up to five is provided below. Leave any unused course blank, or attach a continuation sheet for more " +
        "than five.)",
      "Course 1 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 1 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 2 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 2 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 3 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 3 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 4 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 4 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "Course 5 Title: [COURSE TITLE]  |  Credit Hours: [CREDIT HOURS]  |  Dates: [START DATE] to [END DATE]",
      "How Course 5 relates to Employee's role or a degree/certificate program: [DESCRIPTION]",
      "",
      "4. ESTIMATED COST",
      "Estimated Tuition: [AMOUNT]",
      "Estimated Books and Fees: [AMOUNT]",
      "Estimated Total Cost: [AMOUNT]",
      "",
      "5. COMPLETION REQUIREMENT",
      "To qualify for reimbursement, Employee must meet the following requirement in each course listed above: " +
        "[DESCRIBE YOUR MINIMUM GRADE OR OTHER COMPLETION REQUIREMENT, IF ANY], unless [COMPANY NAME] waives " +
        "this requirement in writing.",
      "",
      "6. ACKNOWLEDGMENT",
      "Employee understands that pre-approval under this Request does not by itself guarantee reimbursement. " +
        "Reimbursement is paid only after Employee submits a completed Tuition Reimbursement Request with the " +
        "required documentation, meets the completion requirement above, and otherwise satisfies the terms of " +
        "[COMPANY NAME]'s tuition assistance program, including any continued-employment requirement in that " +
        "program.",
      "",
      "7. SIGNATURES",
      "By signing below (or electronically consenting), Employee certifies the information above is accurate, " +
        "and [COMPANY NAME] confirms this course (or these courses) is pre-approved subject to the terms above.",
      "",
      "Employee Signature: _______________________  Date: _______________",
      "[COMPANY NAME] Representative Signature: _______________________  Date: _______________",
      "",
      "[This is a starting-point draft of an internal approval form, not legal advice or tax advice. If your " +
        "tuition assistance program is meant to qualify for tax-free treatment under IRS Section 127, confirm " +
        "the current annual cap and eligibility rules at IRS.gov before relying on this form.]",
    ].join("\n"),
  },
  {
    name: "Tuition Reimbursement Request",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Employee request for reimbursement of tuition, books and fees after completing a class, with required documentation and the reimbursement math spelled out.",
    keywords: "tuition reimbursement education assistance request receipt bursar transcript",
    body: [
      "TUITION REIMBURSEMENT REQUEST",
      "",
      "WHEN TO USE THIS: Submit this after completing a class to request reimbursement. If [COMPANY NAME] " +
        "requires pre-approval before enrolling, submit the companion Tuition Reimbursement Pre-Approval " +
        "Request first -- this form is for reimbursement after the class is done.",
      "",
      "Employee Name: [EMPLOYEE NAME]",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Department: [DEPARTMENT]",
      "Pre-Approval Request Date, if applicable: [DATE]",
      "",
      "1. SCHOOL AND PROGRAM",
      "University or College Attended: [SCHOOL NAME]",
      "Desired Degree or Certificate: [DEGREE OR CERTIFICATE]",
      "Where should the reimbursement be sent? [MAILING ADDRESS, OR \"DIRECT DEPOSIT ACCOUNT ON FILE\"]",
      "",
      "2. OTHER FINANCIAL ASSISTANCE",
      "Have you received any other non-loan form of financial assistance for the class(es) being reimbursed? " +
        "[YES / NO]",
      "If yes, describe the type and total dollar amount of that assistance: [DESCRIBE TYPE AND AMOUNT]",
      "",
      "3. COURSE(S) COMPLETED",
      "(Most full-time programs run 12-15 credit hours a semester, which is typically 4-5 courses -- room for " +
        "up to five is provided below. Leave any unused course blank, or attach a continuation sheet for more " +
        "than five.)",
      "Course 1 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 2 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 3 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 4 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 5 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "",
      "4. REQUIRED DOCUMENTATION ATTACHED",
      "[ ] Copy of grade report or transcript",
      "[ ] Copy of official bursar account statement or paid tuition invoice",
      "[ ] Copy of receipt(s) for required textbooks purchased",
      "[ ] [ADD ANY OTHER DOCUMENTATION YOUR PROGRAM REQUIRES]",
      "",
      "5. REIMBURSEMENT CALCULATION",
      "Cost of Tuition:                                                    + [AMOUNT]",
      "Cost of Books ([BOOK REIMBURSEMENT PERCENTAGE, e.g., 50]% of):      + [AMOUNT]",
      "Cost of Fees:                                                       + [AMOUNT]",
      "Total dollar amount of other financial assistance received:        - [AMOUNT]",
      "Total amount of requested reimbursement:                           = [AMOUNT]",
      "",
      "As of this template's drafting, an employer can pay up to $5,250 per calendar year toward an employee's " +
        "education tax-free under IRS Section 127 -- confirm that figure is still current at IRS.gov, and " +
        "confirm [COMPANY NAME]'s own annual cap, which may be lower: (Not to exceed [COMPANY'S ANNUAL CAP, " +
        "e.g., $5,250] in a calendar year.)",
      "",
      "6. GRADE REQUIREMENT AND CONDITIONS",
      "Employee confirms the grade(s) above meet [COMPANY NAME]'s minimum requirement of [MINIMUM GRADE] and " +
        "that this reimbursement is subject to [COMPANY NAME]'s tuition assistance policy, including any " +
        "requirement that Employee remain employed for [RETENTION PERIOD, IF ANY] after reimbursement is paid.",
      "",
      "7. SIGNATURE",
      "My signature validates the accuracy and completeness of the above information. Any errors or omission " +
        "are cause for disciplinary action and forfeiture of future tuition reimbursement benefits.",
      "",
      "Employee Signature: _______________________  Date: _______________",
      "",
      "CHECK REQUEST INFORMATION ([COMPANY NAME] HR/Payroll use only -- not part of what Employee signs above)",
      "Requested by: [NAME]                      Date Requested: [DATE]",
      "Amount Approved: [AMOUNT]",
      "Account Number: [ACCOUNT NUMBER]          Department Number: [DEPARTMENT NUMBER]",
      "Payment method and destination: [CHECK MAILED TO / DIRECT DEPOSIT]",
      "Date payment issued: [DATE]",
      "",
      "[COMPANY NAME] Representative Signature (approval): _______________________  Date: _______________",
      "",
      "[This is a starting-point draft, not legal or tax advice. Confirm the current IRS Section 127 cap and " +
        "your own program's terms with your accountant or counsel before relying on this form.]",
    ].join("\n"),
  },
  {
    name: "Tuition Reimbursement Request (Generic Terms)",
    genre: "HR & Employment",
    tier: "starter",
    desc: "Same reimbursement form as the standard Tuition Reimbursement Request, but with the books reimbursement rate and annual cap left as open blanks instead of suggested examples.",
    keywords: "tuition reimbursement education assistance request receipt bursar transcript custom generic open terms",
    body: [
      "TUITION REIMBURSEMENT REQUEST (GENERIC TERMS)",
      "",
      "WHEN TO USE THIS: Use this instead of the standard Tuition Reimbursement Request when [COMPANY NAME] " +
        "wants to write its own books-reimbursement rate and annual cap from scratch, rather than start from " +
        "a suggested example. Everything else about the two versions is identical.",
      "",
      "Employee Name: [EMPLOYEE NAME]",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Department: [DEPARTMENT]",
      "Pre-Approval Request Date, if applicable: [DATE]",
      "",
      "1. SCHOOL AND PROGRAM",
      "University or College Attended: [SCHOOL NAME]",
      "Desired Degree or Certificate: [DEGREE OR CERTIFICATE]",
      "Where should the reimbursement be sent? [MAILING ADDRESS, OR \"DIRECT DEPOSIT ACCOUNT ON FILE\"]",
      "",
      "2. OTHER FINANCIAL ASSISTANCE",
      "Have you received any other non-loan form of financial assistance for the class(es) being reimbursed? " +
        "[YES / NO]",
      "If yes, describe the type and total dollar amount of that assistance: [DESCRIBE TYPE AND AMOUNT]",
      "",
      "3. COURSE(S) COMPLETED",
      "(Most full-time programs run 12-15 credit hours a semester, which is typically 4-5 courses -- room for " +
        "up to five is provided below. Leave any unused course blank, or attach a continuation sheet for more " +
        "than five.)",
      "Course 1 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 2 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 3 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 4 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "Course 5 Title: [COURSE TITLE]  |  Grade Earned: [GRADE]  |  Credit Hours: [CREDIT HOURS]",
      "",
      "4. REQUIRED DOCUMENTATION ATTACHED",
      "[ ] Copy of grade report or transcript",
      "[ ] Copy of official bursar account statement or paid tuition invoice",
      "[ ] Copy of receipt(s) for required textbooks purchased",
      "[ ] [ADD ANY OTHER DOCUMENTATION YOUR PROGRAM REQUIRES]",
      "",
      "5. REIMBURSEMENT CALCULATION",
      "Cost of Tuition:                                                    + [AMOUNT]",
      "Cost of Books ([DESCRIBE YOUR BOOKS REIMBURSEMENT RATE, IF ANY] of):+ [AMOUNT]",
      "Cost of Fees:                                                       + [AMOUNT]",
      "Total dollar amount of other financial assistance received:        - [AMOUNT]",
      "Total amount of requested reimbursement:                           = [AMOUNT]",
      "",
      "If this program is meant to qualify for tax-free treatment under IRS Section 127, confirm the current " +
        "annual cap at IRS.gov before setting your own: (Not to exceed [DESCRIBE YOUR COMPANY'S ANNUAL CAP, " +
        "IF ANY] in a calendar year.)",
      "",
      "6. COMPLETION REQUIREMENT AND CONDITIONS",
      "Employee confirms the result(s) above meet [COMPANY NAME]'s requirement of [DESCRIBE YOUR MINIMUM " +
        "GRADE OR OTHER COMPLETION REQUIREMENT, IF ANY] and that this reimbursement is subject to [COMPANY " +
        "NAME]'s tuition assistance policy, including any requirement that Employee remain employed for " +
        "[DESCRIBE YOUR RETENTION PERIOD, IF ANY] after reimbursement is paid.",
      "",
      "7. SIGNATURE",
      "My signature validates the accuracy and completeness of the above information. Any errors or omission " +
        "are cause for disciplinary action and forfeiture of future tuition reimbursement benefits.",
      "",
      "Employee Signature: _______________________  Date: _______________",
      "",
      "CHECK REQUEST INFORMATION ([COMPANY NAME] HR/Payroll use only -- not part of what Employee signs above)",
      "Requested by: [NAME]                      Date Requested: [DATE]",
      "Amount Approved: [AMOUNT]",
      "Account Number: [ACCOUNT NUMBER]          Department Number: [DEPARTMENT NUMBER]",
      "Payment method and destination: [CHECK MAILED TO / DIRECT DEPOSIT]",
      "Date payment issued: [DATE]",
      "",
      "[COMPANY NAME] Representative Signature (approval): _______________________  Date: _______________",
      "",
      "[This is a starting-point draft, not legal or tax advice. Confirm the current IRS Section 127 cap and " +
        "your own program's terms with your accountant or counsel before relying on this form.]",
    ].join("\n"),
  },
  {
    name: "Educational Loan Agreement and Wage Assignment",
    genre: "HR & Employment",
    tier: "everyday",
    desc: "Agreement for an employer that reimburses tuition as a forgivable loan rather than a no-strings-attached payment: forgiveness tied to continued employment, with a wage-assignment authorization to recover any unforgiven balance if employment ends.",
    keywords: "educational loan wage assignment tuition advance forgivable payroll deduction satisfactory completion",
    body: [
      "EDUCATIONAL LOAN AGREEMENT AND WAGE ASSIGNMENT",
      "",
      "WHEN TO USE THIS: Use this when [COMPANY NAME] reimburses tuition, books, and fees as a conditional " +
        "loan -- forgiven over continued employment, repayable if Employee leaves early or doesn't complete " +
        "the course -- rather than a plain, no-strings reimbursement. Pair this with the Tuition Reimbursement " +
        "Pre-Approval Request and Tuition Reimbursement Request if your program also tracks course-level " +
        "approval and documentation separately from the loan itself.",
      "",
      "This Educational Loan Agreement and Wage Assignment (\"Agreement\") is entered into this ____ day of " +
        "____________, 20__, by and between [EMPLOYER NAME] (\"Employer\"), on its own behalf and/or that of " +
        "its subsidiary companies, and [EMPLOYEE NAME] (\"Employee\"), for the purpose of addressing issues " +
        "related to reimbursement of educational expenses.",
      "",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "",
      "RECITALS",
      "A. Employee is a full-time employee of Employer.",
      "B. Employee is or will be enrolled in an educational course or program designed to improve Employee's " +
        "knowledge and skill.",
      "C. Employee has requested that Employer assist Employee with payment of certain educational expenses " +
        "associated with said course or program, and Employer desires to do so pursuant to its Employee " +
        "Assistance Program.",
      "",
      "THEREFORE, in consideration of the mutual promises set forth below, the receipt and sufficiency of " +
        "which is hereby acknowledged, the parties agree as follows:",
      "",
      "AGREEMENT",
      "",
      "1. DEFINITIONS",
      "1.1 Educational Expenses. Direct expenses incurred by Employee for the payment of tuition, principal " +
        "text books, or fees required for a Course. Tuition and fees will be covered at " +
        "[TUITION/FEES REIMBURSEMENT RATE, e.g., one hundred percent (100%)] and books at " +
        "[BOOKS REIMBURSEMENT RATE, e.g., fifty percent (50%)]. Educational Expenses does not include amounts " +
        "Employee receives through scholarships, grants, or other offsets of tuition, fees, or other expenses " +
        "of any nature.",
      "1.2 Course. Undergraduate college or graduate level courses approved in advance which, in Employer's " +
        "sole discretion, are determined primarily to deal with subjects and topics directly applicable to " +
        "Employee's current employment at Employer or any employment at Employer that Employee reasonably " +
        "might be anticipated to obtain in the future.",
      "1.3 Satisfactory Completion. Completion of a Course with a grade of [MINIMUM GRADE, e.g., \"C\"] or " +
        "higher. For pass/fail courses, the pass grade is satisfactory.",
      "",
      "2. REIMBURSEMENT AND LOAN AGREEMENT",
      "2.1 Reimbursement of Employee. Employer agrees to reimburse Employee an amount sufficient to cover all " +
        "Educational Expenses incurred by Employee; provided, however, the amount of said reimbursement shall " +
        "not exceed [ANNUAL REIMBURSEMENT CAP, e.g., Five Thousand Two Hundred Fifty Dollars ($5,250)] in a " +
        "twelve (12) month calendar year. (As of this template's drafting, $5,250 per calendar year is the " +
        "IRS Section 127 cap for tax-free employer-provided educational assistance -- confirm that figure is " +
        "still current at IRS.gov, and that it's still the cap you want to use, before relying on it.)",
      "2.2 Status as a Loan. All amounts reimbursed to Employee for Educational Expenses pursuant to Section " +
        "2.1 are and shall be considered a loan to Employee (the \"Loan\").",
      "",
      "3. EMPLOYEE REPAYMENT OF LOAN",
      "3.1 Forgiveness of Loan. The Loan for reimbursement of Educational Expenses set forth in Sections 2.1 " +
        "and 2.2 shall be forgiven in its entirety if Employee remains an Employer employee at least " +
        "[FORGIVENESS RATE, e.g., one (1) month for every Three Hundred Dollars ($300.00)] reimbursed to " +
        "Employee pursuant to Section 2.1. Said term(s) shall commence on the first calendar day of the month " +
        "following Satisfactory Completion of the Course.",
      "3.2 Repayment of Reimbursement. Employee agrees that Employee automatically will become ineligible for " +
        "reimbursement of Educational Expenses for a Course and shall be required to repay any Educational " +
        "Expenses previously reimbursed to Employee upon the occurrence of: (1) Employee's failure to achieve " +
        "Satisfactory Completion of the Course; and/or (2) voluntary or involuntary termination of Employee's " +
        "employment with Employer at any time or for any reason prior to Employee's completion of the term of " +
        "service required under Section 3.1.",
      "3.3 Wage Assignment and Manner of Repayment. Employee authorizes Employer to effect any repayment " +
        "authorized under Section 3.2 or otherwise by deducting from each of Employee's regular paychecks an " +
        "amount not to exceed [MAXIMUM PAYCHECK DEDUCTION, e.g., ten (10) percent] of Employee's gross base " +
        "earnings beginning with the first regular paycheck following reimbursement. Further, if Employee's " +
        "employment with Employer ends for any reason and Employee has not completed the term of service " +
        "required under Section 3.1, Employee authorizes Employer to withhold from any final paycheck any " +
        "remainder of Employee's indebtedness up to and including the entire loan balance to the maximum " +
        "extent permitted by law. If the unpaid loan balance exceeds the amount of such legally authorized " +
        "deduction from Employee's final paycheck, then the remaining unpaid loan amount shall be due and " +
        "owing to Employer on Employee's final day of employment, and Employee agrees that Employee is still " +
        "obligated to repay Employer any remaining unpaid loan balance. This wage assignment is revocable at " +
        "any time. However, Employee understands that the foregoing deductions shall be made unless Employee " +
        "notifies Employer in writing that this wage deduction authorization and assignment provision is " +
        "revoked, in which case this wage assignment and deduction authorization shall be revoked but " +
        "Employee's obligations to repay the Loan shall continue.",
      "",
      "4. MISCELLANEOUS",
      "4.1 No Employment Contract. Employee agrees and acknowledges that Employer employs Employee on an " +
        "at-will basis and nothing contained within this Agreement alters or modifies that at-will status or " +
        "the right of Employer to terminate Employee's employment with or without notice, for any reason or " +
        "no reason.",
      "4.2 Severability. The terms, provisions, and covenants of this Agreement and portions thereof shall be " +
        "deemed separable and severable, and the invalidity or unenforceability of any of them shall in no " +
        "manner affect or impair the validity or enforceability of the remaining provisions.",
      "4.3 Waiver. No waiver by either party of any provision or condition of the Agreement shall be construed " +
        "or deemed to be a waiver of any other provision or condition of this Agreement or waiver of a " +
        "subsequent breach of the same provision or condition.",
      "4.4 Governing Law. The validity, interpretation, and performance of this Agreement and the legal " +
        "relations of the parties shall be governed by and construed in accordance with the laws of the State " +
        "of [STATE].",
      "4.5 Entire Agreement. This Agreement constitutes the entire agreement between the parties with respect " +
        "to the matters addressed herein and supersedes all prior negotiations, representations, or agreements " +
        "relating thereto, whether written or oral, except to the extent that they are expressly incorporated " +
        "herein. Unless otherwise provided for herein, no amendments, changes, alterations, or modifications " +
        "of this Agreement shall be effective unless in writing signed by both parties.",
      "4.6 Attorneys' Fees. Should either party bring an action to enforce this Agreement and prevail, such " +
        "prevailing party shall be entitled to recover reasonable attorneys' fees and costs incurred in the " +
        "action from the other party.",
      "",
      "IN WITNESS WHEREOF, the parties have caused this Agreement to be executed by their duly authorized " +
        "representative as of the date written below.",
      "",
      "Employee                                           [EMPLOYER NAME]",
      "",
      "/s/ _______________________                        By _______________________",
      "Printed Name: _______________________               (Title) _______________________",
      "Dated: _______________________                      Dated: _______________________",
      "",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Desired Degree: [DEGREE OR CERTIFICATE]",
      "University Attending: [SCHOOL NAME]",
      "",
      "[This is a starting-point draft, not legal advice. Wage deduction and wage-assignment law varies " +
        "significantly by state -- some states ban or tightly restrict deducting a loan balance from a final " +
        "paycheck even with the employee's written authorization, and some require a separate, specifically " +
        "worded wage-assignment form. Have counsel confirm this Agreement, especially Section 3, complies " +
        "with your state's wage-and-hour law before using it.]",
    ].join("\n"),
  },
  {
    name: "Educational Loan Agreement and Wage Assignment (Generic Terms)",
    genre: "HR & Employment",
    tier: "everyday",
    desc: "Same loan-and-wage-assignment structure as the standard Educational Loan Agreement, but with every rate, cap, and schedule left as an open blank instead of a suggested figure -- for a business that wants to write its own reimbursement, forgiveness, and repayment terms from scratch.",
    keywords: "educational loan wage assignment tuition advance forgivable payroll deduction custom generic open terms",
    body: [
      "EDUCATIONAL LOAN AGREEMENT AND WAGE ASSIGNMENT (GENERIC TERMS)",
      "",
      "WHEN TO USE THIS: Use this instead of the standard Educational Loan Agreement and Wage Assignment when " +
        "[COMPANY NAME] wants to write its own reimbursement rate, forgiveness schedule, and repayment terms " +
        "from scratch, rather than start from a suggested figure. The legal structure (loan status, wage " +
        "assignment, miscellaneous boilerplate) is the same either way -- only the business terms below are " +
        "left blank instead of pre-filled with an example.",
      "",
      "This Educational Loan Agreement and Wage Assignment (\"Agreement\") is entered into this ____ day of " +
        "____________, 20__, by and between [EMPLOYER NAME] (\"Employer\"), on its own behalf and/or that of " +
        "its subsidiary companies, and [EMPLOYEE NAME] (\"Employee\"), for the purpose of addressing issues " +
        "related to reimbursement of educational expenses.",
      "",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "",
      "RECITALS",
      "A. Employee is a full-time employee of Employer.",
      "B. Employee is or will be enrolled in an educational course or program designed to improve Employee's " +
        "knowledge and skill.",
      "C. Employee has requested that Employer assist Employee with payment of certain educational expenses " +
        "associated with said course or program, and Employer desires to do so pursuant to its Employee " +
        "Assistance Program.",
      "",
      "THEREFORE, in consideration of the mutual promises set forth below, the receipt and sufficiency of " +
        "which is hereby acknowledged, the parties agree as follows:",
      "",
      "AGREEMENT",
      "",
      "1. DEFINITIONS",
      "1.1 Educational Expenses. Direct expenses incurred by Employee for the payment of tuition, principal " +
        "text books, or fees required for a Course. [DESCRIBE WHAT PORTION OF TUITION, BOOKS, AND FEES " +
        "EMPLOYER WILL COVER -- e.g., a flat percentage of each, a flat dollar cap, or full coverage up to a " +
        "cap.] Educational Expenses does not include amounts Employee receives through scholarships, grants, " +
        "or other offsets of tuition, fees, or other expenses of any nature.",
      "1.2 Course. Undergraduate college or graduate level courses approved in advance which, in Employer's " +
        "sole discretion, are determined primarily to deal with subjects and topics directly applicable to " +
        "Employee's current employment at Employer or any employment at Employer that Employee reasonably " +
        "might be anticipated to obtain in the future.",
      "1.3 Satisfactory Completion. [DESCRIBE THE MINIMUM GRADE OR OUTCOME REQUIRED, e.g., a letter grade, a " +
        "pass/fail result, or a certificate of completion.]",
      "",
      "2. REIMBURSEMENT AND LOAN AGREEMENT",
      "2.1 Reimbursement of Employee. Employer agrees to reimburse Employee an amount sufficient to cover all " +
        "Educational Expenses incurred by Employee; provided, however, the amount of said reimbursement shall " +
        "not exceed [DESCRIBE YOUR ANNUAL OR PER-COURSE REIMBURSEMENT CAP, IF ANY]. (If this program is meant " +
        "to qualify for tax-free treatment under IRS Section 127, confirm the current annual cap and " +
        "eligibility rules at IRS.gov before setting this figure.)",
      "2.2 Status as a Loan. All amounts reimbursed to Employee for Educational Expenses pursuant to Section " +
        "2.1 are and shall be considered a loan to Employee (the \"Loan\").",
      "",
      "3. EMPLOYEE REPAYMENT OF LOAN",
      "3.1 Forgiveness of Loan. [DESCRIBE YOUR FORGIVENESS SCHEDULE IN FULL -- e.g., forgiven entirely after a " +
        "flat period of continued employment, forgiven in installments over time, forgiven at a rate tied to " +
        "the amount reimbursed, or not forgiven at all until a single fixed date. State clearly when the " +
        "forgiveness period begins.]",
      "3.2 Repayment of Reimbursement. Employee agrees that Employee automatically will become ineligible for " +
        "reimbursement of Educational Expenses for a Course and shall be required to repay any Educational " +
        "Expenses previously reimbursed to Employee upon the occurrence of: [DESCRIBE THE EVENTS THAT TRIGGER " +
        "REPAYMENT -- e.g., failing to complete the course, voluntary resignation, or termination for cause, " +
        "and whether each trigger applies the same way].",
      "3.3 Wage Assignment and Manner of Repayment. Employee authorizes Employer to effect any repayment " +
        "authorized under Section 3.2 or otherwise by deducting from each of Employee's regular paychecks an " +
        "amount not to exceed [DESCRIBE YOUR MAXIMUM PER-PAYCHECK DEDUCTION, e.g., a flat dollar amount or a " +
        "percentage of gross pay] beginning with [DESCRIBE WHEN DEDUCTIONS BEGIN]. Further, if Employee's " +
        "employment with Employer ends for any reason and Employee has not completed the term of service " +
        "required under Section 3.1, Employee authorizes Employer to withhold from any final paycheck any " +
        "remainder of Employee's indebtedness up to and including the entire loan balance to the maximum " +
        "extent permitted by law. If the unpaid loan balance exceeds the amount of such legally authorized " +
        "deduction from Employee's final paycheck, then the remaining unpaid loan amount shall be due and " +
        "owing to Employer on Employee's final day of employment, and Employee agrees that Employee is still " +
        "obligated to repay Employer any remaining unpaid loan balance. This wage assignment is revocable at " +
        "any time. However, Employee understands that the foregoing deductions shall be made unless Employee " +
        "notifies Employer in writing that this wage deduction authorization and assignment provision is " +
        "revoked, in which case this wage assignment and deduction authorization shall be revoked but " +
        "Employee's obligations to repay the Loan shall continue.",
      "",
      "4. MISCELLANEOUS",
      "4.1 No Employment Contract. Employee agrees and acknowledges that Employer employs Employee on an " +
        "at-will basis and nothing contained within this Agreement alters or modifies that at-will status or " +
        "the right of Employer to terminate Employee's employment with or without notice, for any reason or " +
        "no reason.",
      "4.2 Severability. The terms, provisions, and covenants of this Agreement and portions thereof shall be " +
        "deemed separable and severable, and the invalidity or unenforceability of any of them shall in no " +
        "manner affect or impair the validity or enforceability of the remaining provisions.",
      "4.3 Waiver. No waiver by either party of any provision or condition of the Agreement shall be construed " +
        "or deemed to be a waiver of any other provision or condition of this Agreement or waiver of a " +
        "subsequent breach of the same provision or condition.",
      "4.4 Governing Law. The validity, interpretation, and performance of this Agreement and the legal " +
        "relations of the parties shall be governed by and construed in accordance with the laws of the State " +
        "of [STATE].",
      "4.5 Entire Agreement. This Agreement constitutes the entire agreement between the parties with respect " +
        "to the matters addressed herein and supersedes all prior negotiations, representations, or agreements " +
        "relating thereto, whether written or oral, except to the extent that they are expressly incorporated " +
        "herein. Unless otherwise provided for herein, no amendments, changes, alterations, or modifications " +
        "of this Agreement shall be effective unless in writing signed by both parties.",
      "4.6 Attorneys' Fees. Should either party bring an action to enforce this Agreement and prevail, such " +
        "prevailing party shall be entitled to recover reasonable attorneys' fees and costs incurred in the " +
        "action from the other party.",
      "",
      "IN WITNESS WHEREOF, the parties have caused this Agreement to be executed by their duly authorized " +
        "representative as of the date written below.",
      "",
      "Employee                                           [EMPLOYER NAME]",
      "",
      "/s/ _______________________                        By _______________________",
      "Printed Name: _______________________               (Title) _______________________",
      "Dated: _______________________                      Dated: _______________________",
      "",
      "Employee ID / Student ID: [EMPLOYEE ID / STUDENT ID]",
      "Desired Degree: [DEGREE OR CERTIFICATE]",
      "University Attending: [SCHOOL NAME]",
      "",
      "[This is a starting-point draft, not legal advice. Every bracketed term above is a business decision, " +
        "not a legal one -- but once you've filled them in, especially Section 3's repayment and wage-" +
        "deduction mechanics, have counsel confirm they comply with your state's wage-and-hour law. Wage " +
        "deduction and wage-assignment law varies significantly by state, and some states ban or tightly " +
        "restrict deducting a loan balance from a final paycheck even with the employee's written " +
        "authorization.]",
    ].join("\n"),
  },

  // These two also happen to be the templates Pact itself uses to engage
  // its own contractors (see the Careers page) -- public library entries
  // like everything else here, not hidden from customers, since the
  // clause set (IP assignment, security obligations, confidentiality) is
  // generically useful to anyone hiring a contractor, not Pact-specific.
  // Internal note, never shown on the public site: have an attorney
  // review both before Pact itself signs the first real one.
  {
    name: "Contractor Services Agreement",
    genre: "HR & Employment",
    tier: "starter",
    desc: "A more detailed independent-contractor agreement than the basic version -- adds IP assignment, security obligations and confidentiality for engineering, design and writing work.",
    keywords: "contractor services agreement freelance ip assignment nda security",
    body: [
      "CONTRACTOR SERVICES AGREEMENT",
      "",
      "This Contractor Services Agreement (\"Agreement\") is entered into as of [DATE] by and between [CLIENT NAME] " +
        "(\"Client\") and [CONTRACTOR NAME] (\"Contractor\"), together the \"Parties.\"",
      "",
      "1. SCOPE AND DELIVERABLES",
      "Contractor will perform the services and deliver the work product described in one or more Statements of " +
        "Work (\"SOW\") signed by both Parties and incorporated into this Agreement by reference. Each SOW " +
        "describes the specific deliverables, milestones and timeline for that engagement. [DESCRIBE INITIAL " +
        "SCOPE, IF ANY.]",
      "",
      "2. FEE AND PAYMENT SCHEDULE",
      "Client will pay Contractor the fee set out in the applicable SOW, on the schedule stated there (e.g., " +
        "hourly, per milestone, or a fixed monthly retainer). Contractor submits invoices for amounts due; " +
        "Client will pay approved invoices within [PAYMENT TERMS, e.g., 15] days of approval. Late payments may " +
        "accrue interest as permitted by law.",
      "",
      "3. INDEPENDENT CONTRACTOR STATUS",
      "Contractor is an independent contractor, not an employee, partner or agent of Client. Contractor chooses " +
        "how and when to perform the work, uses Contractor's own equipment, and is free to perform services for " +
        "others, subject to Section 4. Nothing in this Agreement creates an employment relationship, and " +
        "Contractor is solely responsible for Contractor's own taxes, insurance and benefits. Client will issue " +
        "an IRS Form 1099-NEC where required and will collect a completed Form W-9 from Contractor before the " +
        "first payment.",
      "",
      "4. CONFIDENTIALITY",
      "Contractor will keep confidential all non-public information disclosed by Client in connection with this " +
        "Agreement, and will use it only to perform the services. This obligation survives termination of this " +
        "Agreement. Contractor will not share login credentials, API keys or other access Client grants with " +
        "anyone else.",
      "",
      "5. WORK PRODUCT AND INTELLECTUAL PROPERTY ASSIGNMENT",
      "All work product Contractor creates under this Agreement or any SOW -- including code, designs, written " +
        "content and any other deliverable -- is \"work made for hire\" to the extent permitted by law, and to " +
        "the extent it is not, Contractor assigns to Client all right, title and interest in it, including all " +
        "intellectual property rights, upon creation or payment in full, whichever is later. Contractor retains " +
        "no license to use the work product for any other client without Client's written consent. This section " +
        "does not apply to Contractor's own pre-existing tools, libraries or know-how used to perform the work, " +
        "which Contractor may continue to use and license to others.",
      "",
      "6. SECURITY OBLIGATIONS",
      "Where Contractor is granted access to Client's systems or accounts, Contractor will: enable multi-factor " +
        "authentication on every account with access to Client systems; never share login credentials with " +
        "anyone, including other contractors or Client employees; use Contractor's own equipment, kept " +
        "reasonably secure and up to date; and report any suspected security incident, unauthorized access, or " +
        "lost/stolen device to Client within 24 hours of discovery.",
      "",
      "7. TERM AND TERMINATION",
      "This Agreement begins on [START DATE] and continues until terminated by either Party with [NOTICE PERIOD, " +
        "e.g., 14 days] written notice, or as otherwise stated in a SOW. Client may terminate immediately for " +
        "Contractor's material breach, including a breach of Section 6. On termination, Contractor will return " +
        "or destroy Client's confidential information and stop using any access Client granted; Client will pay " +
        "for all work properly performed and accepted through the termination date.",
      "",
      "8. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law " +
        "principles.",
      "",
      "9. ENTIRE AGREEMENT",
      "This Agreement, together with any SOW signed under it, is the entire understanding between the Parties " +
        "regarding its subject matter and supersedes all prior discussions.",
      "",
      "10. SIGNATURES",
      "By signing below (or electronically consenting), both Parties agree to be bound by the terms of this " +
        "Agreement.",
      "",
      "[This is a starting-point draft, not legal advice. Have counsel review before using it for a real " +
        "engagement, especially the independent-contractor classification in Section 3 -- misclassification " +
        "rules vary by state and by role.]",
    ].join("\n"),
  },
  // No separate "Statement of Work" template for contractors -- the existing
  // generic "Statement of Work" template below (Lifecycle & Amendments) already
  // covers exactly this (deliverables/timeline/acceptance under a master
  // agreement) and is what Contractor Services Agreement Section 1 points to.

  // ---- Business Formation ----
  { name: "Business Partnership Agreement", genre: "Business Formation", tier: "everyday", desc: "Equity split, roles, profit distribution and exit terms for co-founders.", keywords: "cofounder partner startup" },
  { name: "LLC Operating Agreement", genre: "Business Formation", tier: "everyday", desc: "Governance, member contributions and voting rights for an LLC.", keywords: "llc members startup" },
  { name: "Shareholder Agreement", genre: "Business Formation", tier: "pro", desc: "Share transfer restrictions, drag-along/tag-along and board composition.", keywords: "equity stock corporation" },

  // ---- Commerce & Retail ----
  { name: "Vendor & Supply Agreement", genre: "Commerce & Retail", tier: "starter", desc: "Purchase terms, delivery SLAs and quality standards for suppliers.", keywords: "supplier procurement wholesale" },
  { name: "Sales & Distribution Agreement", genre: "Commerce & Retail", tier: "everyday", desc: "Territory rights, minimum order volumes and channel exclusivity.", keywords: "distributor reseller channel" },
  { name: "Terms of Sale / Retail Purchase", genre: "Commerce & Retail", tier: "starter", desc: "Consumer-facing sale terms, returns and warranty language.", keywords: "retail store purchase returns" },
  {
    name: "Equipment Rental Agreement",
    genre: "Commerce & Retail",
    tier: "starter",
    desc: "Rental period, fees, deposit and damage liability for renting out tools, gear, or other equipment.",
    keywords: "equipment rental lease tool gear deposit damage",
    body: [
      "EQUIPMENT RENTAL AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [OWNER NAME] (\"Owner\") and [RENTER NAME] " +
        "(\"Renter\") for the rental of the equipment described below.",
      "",
      "1. EQUIPMENT",
      "Description: [EQUIPMENT DESCRIPTION — make/model]   Serial/Asset No.: [SERIAL NUMBER]",
      "Accessories included: [LIST ACCESSORIES]",
      "",
      "2. RENTAL PERIOD",
      "The rental period runs from [START DATE/TIME] to [END DATE/TIME]. Renter will return the equipment to " +
        "[RETURN LOCATION] by the end of the rental period.",
      "",
      "3. FEES & DEPOSIT",
      "Rental fee: $[AMOUNT] for the rental period, payable [WHEN]. Security deposit: $[AMOUNT], refundable " +
        "within [NUMBER] days of return if the equipment is returned on time and in the condition described in " +
        "Section 5. A late return fee of $[AMOUNT] per day applies after the rental period ends.",
      "",
      "4. CONDITION AT PICKUP",
      "Renter inspected the equipment before taking possession and confirms it was in the following condition: " +
        "[DESCRIBE CONDITION / NOTE ANY EXISTING DAMAGE].",
      "",
      "5. RENTER'S RESPONSIBILITIES",
      "Renter will use the equipment only for its intended purpose, follow any safety instructions provided by " +
        "Owner, and return it in the same condition noted at pickup, normal wear and tear excepted. Renter is " +
        "responsible for the cost of repair or, if the equipment is lost or damaged beyond repair, its " +
        "replacement cost of $[REPLACEMENT VALUE].",
      "",
      "6. PROHIBITED USE",
      "Renter may not sublease, lend, or transfer possession of the equipment to anyone else without Owner's " +
        "written consent, or use it outside [GEOGRAPHIC/USE RESTRICTIONS, if any].",
      "",
      "7. INSURANCE",
      "[Renter is responsible for carrying insurance covering loss of or damage to the equipment during the " +
        "rental period. / No insurance is required under this Agreement.]",
      "",
      "8. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "9. SIGNATURES",
      "By signing below (or electronically consenting), both parties agree to be bound by the terms of this " +
        "Agreement.",
      "",
      "[This is a starting-point draft, not legal advice. For high-value or specialized equipment, consider " +
        "requiring proof of insurance and have counsel review the liability and replacement-value terms.]",
    ].join("\n"),
  },

  // ---- Technology ----
  { name: "Software License Agreement (SaaS)", genre: "Technology", tier: "everyday", desc: "Usage rights, uptime SLA, data handling and license fees for SaaS products.", keywords: "software saas license" },
  { name: "Master Service Agreement (MSA)", genre: "Technology", tier: "pro", desc: "Umbrella terms governing all future statements of work with a client.", keywords: "msa consulting it services" },
  { name: "Data Processing Agreement (DPA)", genre: "Technology", tier: "pro", desc: "GDPR/CCPA-aligned terms for processing personal data on a client's behalf.", keywords: "gdpr privacy data protection" },
  { name: "API / Platform Usage Agreement", genre: "Technology", tier: "everyday", desc: "Rate limits, acceptable use and liability for third-party API access.", keywords: "api developer platform" },

  // ---- Construction & Trades ----
  { name: "Construction Contract", genre: "Construction & Trades", tier: "everyday", desc: "Project scope, change-order process and payment milestones.", keywords: "builder contractor project" },
  { name: "Subcontractor Agreement", genre: "Construction & Trades", tier: "starter", desc: "Defines subcontractor scope, insurance requirements and lien waivers.", keywords: "subcontractor trade" },
  { name: "Home Renovation Agreement", genre: "Construction & Trades", tier: "starter", desc: "Materials, timeline and warranty terms for residential renovation work.", keywords: "remodel contractor home improvement" },

  // ---- Creative & Media ----
  { name: "Photography / Videography Contract", genre: "Creative & Media", tier: "starter", desc: "Usage rights, delivery timeline and model release terms.", keywords: "photographer videographer shoot" },
  { name: "Talent & Influencer Agreement", genre: "Creative & Media", tier: "everyday", desc: "Deliverables, usage windows, exclusivity and disclosure requirements.", keywords: "influencer social media sponsorship" },
  { name: "Publishing / Author Agreement", genre: "Creative & Media", tier: "everyday", desc: "Rights granted, royalty rate and reversion terms for authors.", keywords: "book author writer publisher" },
  {
    name: "Model Release Agreement",
    genre: "Creative & Media",
    tier: "starter",
    desc: "A standard model/subject release granting a photographer or videographer the right to use someone's image or likeness.",
    keywords: "model release photography photo likeness image consent subject",
    body: [
      "MODEL RELEASE AGREEMENT",
      "",
      "This Release is given as of [DATE] by [MODEL/SUBJECT NAME] (\"Subject\") to [PHOTOGRAPHER/VIDEOGRAPHER " +
        "NAME] (\"Producer\") in connection with photographs and/or video recorded on or around [SHOOT DATE] at " +
        "[LOCATION] (the \"Materials\").",
      "",
      "1. GRANT OF RIGHTS",
      "Subject grants Producer an irrevocable, worldwide, royalty-free right to use, reproduce, edit, and " +
        "publish the Materials — including Subject's name, image, and likeness as they appear in them — for the " +
        "following purposes: [CHOOSE ALL THAT APPLY: portfolio / editorial / advertising and commercial use / " +
        "social media / other: ___________].",
      "",
      "2. COMPENSATION",
      "In exchange for this Release, Subject [CHOOSE ONE: has received $[AMOUNT] / has received the following " +
        "non-cash consideration: [DESCRIBE] / is giving this Release without compensation], receipt of which is " +
        "acknowledged.",
      "",
      "3. NO FURTHER APPROVAL",
      "Subject acknowledges that Producer is not required to have Subject review or approve the final use of the " +
        "Materials, unless the parties have separately agreed otherwise in writing.",
      "",
      "4. SUBJECT'S CAPACITY",
      "Subject represents that they are at least 18 years old, [OR, IF A MINOR:] that the undersigned parent or " +
        "legal guardian consents to this Release on the minor Subject's behalf: Parent/Guardian Name: [NAME].",
      "",
      "5. RELEASE OF CLAIMS",
      "Subject releases Producer, and anyone Producer licenses the Materials to, from any claim arising from use " +
        "of the Materials as permitted above, including any claim for defamation, invasion of privacy, or right " +
        "of publicity, except for uses that are unlawful or materially misrepresent Subject.",
      "",
      "6. GOVERNING LAW",
      "This Release is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "7. SIGNATURE",
      "By signing below (or electronically consenting), Subject confirms they have read and agree to this Release.",
      "",
      "[This is a starting-point draft, not legal advice. Commercial/advertising use of someone's likeness " +
        "carries more legal exposure than editorial use — have counsel review before relying on this Release for " +
        "a paid ad campaign.]",
    ].join("\n"),
  },

  // ---- Music & Entertainment ----
  { name: "Music Licensing Agreement", genre: "Music & Entertainment", tier: "pro", desc: "Sync rights, royalty splits and territory for licensed music use.", keywords: "song music sync license" },
  { name: "Recording Artist Agreement", genre: "Music & Entertainment", tier: "pro", desc: "Recording obligations, advances, royalty splits and rights ownership between an artist and label or producer.", keywords: "song music record label artist" },
  { name: "Band Member / Music Group Partnership Agreement", genre: "Music & Entertainment", tier: "everyday", desc: "Ownership splits, decision-making and departure terms among members of a band or group.", keywords: "band music group song" },
  { name: "Live Performance / Booking Agreement", genre: "Music & Entertainment", tier: "starter", desc: "Performance fee, rider terms, cancellation policy for a live show or gig booking.", keywords: "concert gig show booking music" },
  {
    name: "Songwriter Split Sheet Agreement",
    genre: "Music & Entertainment",
    tier: "starter",
    desc: "Records each songwriter's percentage ownership of a song's composition, PRO affiliation and publisher — the standard split-sheet format labels use before registering a song.",
    keywords: "song music royalty split writer split sheet percentage pro ascap bmi sesac",
    body: [
      "SONGWRITER SPLIT SHEET",
      "",
      "This Split Sheet records the ownership shares of the musical composition titled \"[SONG TITLE]\" (the " +
        "\"Composition\"), as agreed by its writers as of [DATE].",
      "",
      "1. WRITERS & OWNERSHIP SHARES",
      "Each person below contributed to the Composition and is credited with the ownership percentage shown. " +
        "The percentages must total 100%.",
      "",
      "WRITER 1",
      "Name: [NAME]   Role (e.g. lyrics, music, topline, production): [ROLE]   Email: [EMAIL]",
      "PRO Affiliation (ASCAP / BMI / SESAC / GMR / none): [PRO]   Publisher (if any): [PUBLISHER]",
      "Ownership Share: [ ]%",
      "",
      "WRITER 2",
      "Name: [NAME]   Role: [ROLE]   Email: [EMAIL]",
      "PRO Affiliation: [PRO]   Publisher (if any): [PUBLISHER]",
      "Ownership Share: [ ]%",
      "",
      "WRITER 3",
      "Name: [NAME]   Role: [ROLE]   Email: [EMAIL]",
      "PRO Affiliation: [PRO]   Publisher (if any): [PUBLISHER]",
      "Ownership Share: [ ]%",
      "",
      "(Add an additional writer block for each further contributor. Shares must total 100%.)",
      "",
      "2. WHAT THIS COVERS",
      "This Split Sheet applies only to ownership of the musical composition (the underlying melody and lyrics) " +
        "and the royalties that flow from it — mechanical, performance, and print royalties. It does not, by " +
        "itself, address ownership of any sound recording (master) made of the Composition; master ownership is " +
        "a separate agreement unless this document is amended to include it.",
      "",
      "3. REGISTRATION",
      "Each writer is responsible for registering their share with their own Performing Rights Organization, if " +
        "any, and the Composition should be registered with the applicable PRO(s) and, if co-published, with " +
        "each publisher of record.",
      "",
      "4. SAMPLES, INTERPOLATIONS & PRIOR WORKS",
      "If the Composition contains a sample, interpolation, or material from a prior work, the writers listed " +
        "above confirm that all necessary clearances have been obtained or disclosed separately — this Split " +
        "Sheet does not itself clear or license any pre-existing material.",
      "",
      "5. CHANGES",
      "This Split Sheet may only be amended in writing, signed by every writer listed above.",
      "",
      "6. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "7. SIGNATURES",
      "By signing below (or electronically consenting), each writer confirms the accuracy of their contribution " +
        "and ownership share.",
      "",
      "[This is a starting-point draft, not legal advice. If a producer, sample, or interpolation is involved, " +
        "additional rights holders may need their own share or clearance before the Composition is registered " +
        "or released.]",
    ].join("\n"),
  },
  {
    name: "Beat Lease Agreement",
    genre: "Music & Entertainment",
    tier: "starter",
    desc: "Non-exclusive or exclusive beat licensing terms — usage limits, credit requirements and the upgrade path to a full buyout.",
    keywords: "beat lease producer instrumental license type exclusive non-exclusive",
    body: [
      "BEAT LEASE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [PRODUCER NAME] (\"Producer\"), owner of the " +
        "musical instrumental titled/tagged \"[BEAT TITLE / ID]\" (the \"Beat\"), and [ARTIST NAME] (\"Lessee\").",
      "",
      "1. LICENSE TYPE",
      "Producer grants Lessee a [NON-EXCLUSIVE / EXCLUSIVE] license to use the Beat as set out below. Under a " +
        "non-exclusive lease, Producer may continue to license the same Beat to other artists; under an " +
        "exclusive license, Producer will not license the Beat to anyone else once this Agreement takes effect.",
      "",
      "2. PERMITTED USE",
      "Lessee may use the Beat to record and release one (1) song, subject to the following limits under a " +
        "non-exclusive lease (leave blank or mark N/A if this is an exclusive license):",
      "- Up to [NUMBER] total audio/video streams across all platforms",
      "- Up to [NUMBER] copies sold or distributed (physical and digital combined)",
      "- Monetized use on video platforms up to [NUMBER] views",
      "Exceeding these limits requires upgrading to a higher-tier lease or an exclusive license from Producer.",
      "",
      "3. FEE",
      "Lessee agrees to pay a one-time fee of $[AMOUNT], payable [BEFORE DELIVERY / ON DELIVERY] of the Beat's " +
        "audio file(s).",
      "",
      "4. PRODUCER CREDIT & TAG",
      "Lessee will credit Producer as \"prod. by [PRODUCER NAME]\" in the song's title, liner notes, and " +
        "streaming-platform metadata wherever the platform allows it. [If the leased file includes an audible " +
        "producer tag, it may not be removed, pitched out, or otherwise edited to be inaudible.]",
      "",
      "5. OWNERSHIP",
      "Producer retains all ownership of the Beat itself, including the right to continue licensing it to others " +
        "under a non-exclusive lease. This Agreement licenses use of the Beat only — it does not transfer " +
        "copyright in the instrumental to Lessee.",
      "",
      "6. PROHIBITED USES",
      "Lessee may not resell, re-lease, or redistribute the Beat itself (as opposed to the finished song), claim " +
        "authorship of the instrumental, or use the Beat in a way that exceeds the permitted use above without " +
        "Producer's written consent.",
      "",
      "7. TERM",
      "This license continues for the life of copyright in the Beat unless Lessee exceeds the permitted use " +
        "above without upgrading, or either party terminates for uncured material breach with [NOTICE PERIOD] " +
        "written notice.",
      "",
      "8. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "[This is a starting-point draft, not legal advice. If the Beat itself contains an uncleared sample, " +
        "Producer's own rights to license it may be limited — confirm before relying on this license for a " +
        "commercial release.]",
    ].join("\n"),
  },
  {
    name: "Collaboration / Feature Agreement",
    genre: "Music & Entertainment",
    tier: "starter",
    desc: "Credit, compensation and ownership split between a lead artist and a featured artist or collaborator on a song.",
    keywords: "feature collaboration song music artist credit verse hook",
    body: [
      "COLLABORATION / FEATURE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [LEAD ARTIST NAME] (\"Lead Artist\") and " +
        "[FEATURED ARTIST NAME] (\"Featured Artist\") regarding the song titled \"[SONG TITLE]\" (the \"Song\").",
      "",
      "1. CONTRIBUTION",
      "Featured Artist will contribute [DESCRIBE CONTRIBUTION — e.g., one verse, a hook, background vocals, " +
        "production] to the Song.",
      "",
      "2. COMPENSATION",
      "In exchange for the contribution above, Lead Artist will pay Featured Artist [CHOOSE ONE: a flat fee of " +
        "$[AMOUNT] / a [ ]% share of the Song's composition / a [ ]% share of the Song's master recording / a " +
        "combination as described: ___________], payable [SCHEDULE].",
      "",
      "3. CREDIT",
      "The Song will be credited as \"[LEAD ARTIST NAME] feat. [FEATURED ARTIST NAME]\" (or as otherwise agreed: " +
        "[CREDIT LANGUAGE]) in all releases, metadata, and promotional materials where practicable.",
      "",
      "4. APPROVAL BEFORE RELEASE",
      "Lead Artist will share a final mix of the Song with Featured Artist for approval before public release. " +
        "Approval may not be unreasonably withheld, and is deemed given if Featured Artist does not respond " +
        "within [NUMBER] days of receiving the final mix.",
      "",
      "5. OWNERSHIP",
      "Except as expressly granted in Section 2, Featured Artist does not acquire any ownership interest in the " +
        "Song's composition or master recording. [If a composition or master percentage was agreed above, state " +
        "it again here for clarity: ___________.]",
      "",
      "6. CLEARANCE & CONFLICTS",
      "Featured Artist confirms that their contribution does not conflict with any exclusive recording or " +
        "publishing agreement they are already bound by, and that they have the right to contribute to the Song.",
      "",
      "7. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
      "",
      "[This is a starting-point draft, not legal advice. If Featured Artist is signed to a label or publisher, " +
        "that company's consent may be required before this collaboration can be released.]",
    ].join("\n"),
  },

  // ---- Hospitality & Events ----
  { name: "Catering Services Agreement", genre: "Hospitality & Events", tier: "starter", desc: "Guest count, menu, deposit schedule and cancellation policy.", keywords: "caterer event food" },
  { name: "Event Venue Rental Agreement", genre: "Hospitality & Events", tier: "starter", desc: "Rental period, damage deposit and liability terms for venue use.", keywords: "venue rental party event" },
  { name: "Wedding & Event Planner Agreement", genre: "Hospitality & Events", tier: "everyday", desc: "Scope of planning services, fees and vendor coordination terms.", keywords: "wedding planner event" },

  // ---- Healthcare ----
  { name: "Healthcare Services Agreement", genre: "Healthcare", tier: "pro", desc: "HIPAA-aware terms for patient services and billing arrangements.", keywords: "doctor patient medical clinic" },
  { name: "Business Associate Agreement (BAA)", genre: "Healthcare", tier: "pro", desc: "HIPAA-required terms for vendors handling protected health information.", keywords: "hipaa medical vendor" },
  { name: "Telehealth Consent & Services Agreement", genre: "Healthcare", tier: "everyday", desc: "Consent, privacy and service terms for remote care delivery.", keywords: "doctor patient telemedicine virtual visit" },
  { name: "Patient Care Agreement (Doctor–Patient)", genre: "Healthcare", tier: "everyday", desc: "Establishes the direct treatment relationship, fees and responsibilities between a doctor and patient.", keywords: "doctor patient physician clinic" },
  { name: "Informed Consent for Treatment", genre: "Healthcare", tier: "starter", desc: "Documents a patient's informed consent to a specific medical procedure or treatment plan.", keywords: "doctor patient medical consent procedure" },

  // ---- Finance & Lending ----
  { name: "Loan Agreement (Personal/Business)", genre: "Finance & Lending", tier: "everyday", desc: "Principal, interest rate, repayment schedule and default terms.", keywords: "loan money lender borrower" },
  { name: "Investment / SAFE Agreement", genre: "Finance & Lending", tier: "pro", desc: "Convertible investment terms for early-stage fundraising.", keywords: "startup investor fundraising equity" },
  { name: "Consulting & Advisory Agreement", genre: "Finance & Lending", tier: "everyday", desc: "Advisory scope, equity or cash compensation and confidentiality.", keywords: "advisor consultant" },
  {
    name: "Letter of Inducement",
    genre: "Finance & Lending",
    tier: "everyday",
    desc: "Written representations given to induce a lender, buyer, or counterparty to proceed with a closing, loan, or deal — paired with an indemnity if those representations turn out false.",
    keywords: "inducement indemnity closing lender title lien representation warranty",
    body: [
      "LETTER OF INDUCEMENT",
      "",
      "This Letter of Inducement (\"Letter\") is given as of [DATE] by [INDUCING PARTY NAME], of [ADDRESS] " +
        "(\"Inducing Party\") to [RECIPIENT NAME], of [ADDRESS] (\"Recipient\"), to induce Recipient to " +
        "[DESCRIBE THE ACTION BEING INDUCED — e.g., close on the purchase of the property at [PROPERTY ADDRESS], " +
        "extend the loan described below, or enter into the [NAME OF AGREEMENT] dated [DATE]].",
      "",
      "1. BACKGROUND",
      "[DESCRIBE THE UNDERLYING TRANSACTION AND WHY THIS LETTER IS NEEDED — e.g., \"Recipient has agreed to " +
        "[fund a loan to / purchase property from / enter into a contract with] Inducing Party, conditioned on " +
        "the assurances in this Letter regarding [DESCRIBE THE SPECIFIC ISSUE — a pending lien, an open permit, " +
        "a title exception, an unresolved dispute, etc.].\"]",
      "",
      "2. REPRESENTATIONS",
      "To induce Recipient to proceed, Inducing Party represents and warrants that:",
      "(a) [REPRESENTATION 1 — e.g., \"the lien described above will be satisfied and released within [NUMBER] " +
        "days of closing\"];",
      "(b) [REPRESENTATION 2];",
      "(c) [REPRESENTATION 3]; and",
      "(d) Inducing Party has full right and authority to make these representations.",
      "",
      "3. INDEMNIFICATION",
      "Inducing Party agrees to indemnify, defend and hold Recipient harmless from any loss, cost, claim or " +
        "expense (including reasonable attorneys' fees) arising from any representation in Section 2 proving " +
        "false, or from Inducing Party's failure to perform as represented.",
      "",
      "4. RELIANCE",
      "Inducing Party acknowledges that Recipient is relying on this Letter in deciding to proceed with the " +
        "transaction described above, and would not do so without it.",
      "",
      "5. NO WAIVER OF OTHER RIGHTS",
      "This Letter does not replace, limit, or waive any right or remedy Recipient has under the underlying " +
        "transaction documents — it is an additional assurance, not a substitute for them.",
      "",
      "6. GOVERNING LAW",
      "This Letter is governed by the laws of the State of [STATE], without regard to conflict-of-law " +
        "principles.",
      "",
      "7. SIGNATURE",
      "By signing below (or electronically consenting), Inducing Party confirms the truth of the representations " +
        "above and agrees to the indemnification terms stated.",
      "",
      "[This is a starting-point draft, not legal advice. A letter of inducement is often tied to a specific " +
        "closing, loan, or title requirement with its own required language (a title company, for example, " +
        "frequently has its own mandatory indemnity form) — have this reviewed by a licensed attorney before " +
        "relying on it, especially in a real estate or lending closing.]",
    ].join("\n"),
  },

  // ---- Legal Services ----
  { name: "Attorney-Client Engagement Agreement", genre: "Legal Services", tier: "everyday", desc: "Scope of representation, fees and responsibilities between a lawyer and an individual client.", keywords: "lawyer attorney client legal counsel" },
  { name: "Outside Counsel / Business Legal Services Agreement", genre: "Legal Services", tier: "pro", desc: "Ongoing legal services scope, billing arrangement and confidentiality between a lawyer/firm and a business client.", keywords: "lawyer attorney business counsel firm" },
  { name: "Contingency Fee Agreement", genre: "Legal Services", tier: "pro", desc: "Attorney fee structure based on a percentage of case recovery, with cost-advance terms.", keywords: "lawyer attorney litigation case fee" },
  { name: "Legal Retainer Agreement", genre: "Legal Services", tier: "everyday", desc: "Upfront retainer amount, billing rate and how unused funds are handled.", keywords: "lawyer attorney retainer legal" },

  // ---- Automotive & Vehicle ----
  {
    name: "Vehicle Bill of Sale",
    genre: "Automotive & Vehicle",
    tier: "starter",
    desc: "Records the sale of a car, truck or other vehicle between buyer and seller — vehicle details, price, as-is terms and odometer disclosure.",
    keywords: "car auto vehicle sale buy sell truck bill of sale",
    body: [
      "VEHICLE BILL OF SALE",
      "",
      "This Bill of Sale is entered into as of [DATE] by and between [SELLER NAME], of [SELLER ADDRESS] " +
        "(\"Seller\"), and [BUYER NAME], of [BUYER ADDRESS] (\"Buyer\"), for the sale of the vehicle described " +
        "below.",
      "",
      "1. VEHICLE",
      "Year: [YEAR]   Make: [MAKE]   Model: [MODEL]   Body Style: [BODY STYLE]   Color: [COLOR]",
      "VIN: [VEHICLE IDENTIFICATION NUMBER]   License Plate No.: [PLATE NUMBER / STATE]",
      "Odometer Reading at Time of Sale: [MILEAGE] miles",
      "",
      "2. ODOMETER DISCLOSURE",
      "Seller certifies that, to the best of their knowledge, the odometer reading above reflects the actual " +
        "mileage of the vehicle, [CHOOSE ONE: unless marked otherwise: / except that it reflects mileage in " +
        "excess of its mechanical limits / except that the odometer reading is NOT the actual mileage and should " +
        "not be relied upon]. Federal and state law require accurate odometer disclosure on transfer of ownership.",
      "",
      "3. PURCHASE PRICE",
      "Buyer agrees to pay Seller $[AMOUNT] for the vehicle, payable by [PAYMENT METHOD] [upon signing / upon " +
        "transfer of title].",
      "",
      "4. CONDITION — SOLD AS-IS",
      "Unless otherwise stated here, the vehicle is sold \"AS-IS, WHERE-IS,\" with no warranty, express or " +
        "implied, as to its condition, merchantability, or fitness for a particular purpose. [DESCRIBE ANY KNOWN " +
        "DEFECTS OR EXCEPTIONS, if any: ___________.]",
      "",
      "5. TITLE & REGISTRATION",
      "Seller will provide Buyer with the vehicle's title, properly signed over, at the time of this sale. Buyer " +
        "is responsible for transferring title and registering the vehicle with the Department of Motor " +
        "Vehicles (or equivalent agency) in [STATE] within the time required by state law.",
      "",
      "6. GOVERNING LAW",
      "This Bill of Sale is governed by the laws of the State of [STATE], without regard to conflict-of-law " +
        "principles.",
      "",
      "7. SIGNATURES",
      "By signing below (or electronically consenting), Seller transfers ownership of the vehicle to Buyer as " +
        "described above, and Buyer accepts the vehicle on the terms stated.",
      "",
      "[This is a starting-point draft, not legal advice. Some states require a separate, state-specific bill-of-" +
        "sale or title-transfer form, or notarization — confirm your state's DMV requirements before relying on " +
        "this document alone.]",
    ].join("\n"),
  },
  { name: "Vehicle Lease Agreement", genre: "Automotive & Vehicle", tier: "starter", desc: "Lease term, mileage limits, insurance requirements and end-of-lease terms for a vehicle.", keywords: "car auto vehicle lease truck" },
  { name: "Auto Repair / Service Work Order", genre: "Automotive & Vehicle", tier: "starter", desc: "Authorizes specific repair or maintenance work on a vehicle, with parts, labor cost and warranty terms.", keywords: "car auto vehicle mechanic repair shop truck" },
  { name: "Fleet Vehicle Maintenance Agreement", genre: "Automotive & Vehicle", tier: "everyday", desc: "Ongoing maintenance scope and service levels for a business's vehicle fleet.", keywords: "car auto vehicle fleet truck business" },

  // ---- Education & Training ----
  { name: "Tutoring Services Agreement", genre: "Education & Training", tier: "starter", desc: "Session schedule, rate and cancellation policy between a tutor and student or parent.", keywords: "tutor teacher lessons education" },
  { name: "Coaching / Mentorship Agreement", genre: "Education & Training", tier: "starter", desc: "Scope of coaching sessions, goals and fees between a coach and client.", keywords: "coach mentor training" },
  { name: "Online Course Licensing Agreement", genre: "Education & Training", tier: "everyday", desc: "Terms for licensing a course or curriculum to a platform or another business.", keywords: "online course education curriculum" },
  { name: "Corporate Training Services Agreement", genre: "Education & Training", tier: "everyday", desc: "Scope, delivery format and fees for training services delivered to a business.", keywords: "corporate training education business" },

  // ---- Personal & Family ----
  {
    name: "Roommate Agreement",
    genre: "Personal & Family",
    tier: "starter",
    desc: "Splits rent and expenses, house rules and move-out notice between roommates — separate from, and doesn't replace, any lease with the landlord.",
    keywords: "roommate housemate shared housing rent split",
    body: [
      "ROOMMATE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between the following roommates sharing the residence " +
        "at [PROPERTY ADDRESS] (the \"Residence\"):",
      "Roommate 1: [NAME]   Roommate 2: [NAME]   Roommate 3: [NAME] (add more as needed)",
      "",
      "This Agreement is between the roommates only. It does not modify, and is not a substitute for, any lease " +
        "the roommates (or one of them) may have signed with a landlord.",
      "",
      "1. RENT & EXPENSE SPLIT",
      "Total monthly rent of $[TOTAL RENT] is split as follows: [NAME]: $[AMOUNT] ([PERCENT]%); [NAME]: " +
        "$[AMOUNT] ([PERCENT]%); [NAME]: $[AMOUNT] ([PERCENT]%). Shared utilities and other recurring costs " +
        "(internet, streaming, cleaning supplies, etc.) are split: [DESCRIBE SPLIT — e.g., equally / by usage].",
      "",
      "2. SECURITY DEPOSIT (BETWEEN ROOMMATES)",
      "If one roommate paid the landlord's security deposit on behalf of the group, the other roommates will " +
        "reimburse that roommate $[AMOUNT] each. When the deposit is returned by the landlord, it will be " +
        "divided among the roommates in the same proportion, less any amount a specific roommate caused to be " +
        "withheld (e.g., damage to their own room).",
      "",
      "3. HOUSE RULES",
      "The roommates agree to the following house rules: guests staying longer than [NUMBER] nights require the " +
        "other roommates' advance notice/consent; quiet hours are [TIME RANGE]; shared spaces are cleaned on the " +
        "following schedule: [DESCRIBE]; [ADD ANY OTHER RULES — e.g., pets, smoking, shared groceries].",
      "",
      "4. MOVE-OUT NOTICE",
      "A roommate who wants to move out before the end of the underlying lease term will give the other " +
        "roommates at least [NUMBER] days' written notice, and remains responsible for their share of rent " +
        "through the end of that notice period or until a replacement roommate is found and approved by the " +
        "remaining roommates and (if required) the landlord, whichever comes first.",
      "",
      "5. DISPUTES",
      "The roommates will attempt to resolve disagreements about this Agreement directly before involving the " +
        "landlord or any third party, except where the landlord's involvement is legally required.",
      "",
      "6. SIGNATURES",
      "By signing below (or electronically consenting), each roommate agrees to be bound by the terms of this " +
        "Agreement.",
      "",
      "[This is a starting-point draft, not legal advice. This Agreement is between roommates only — check the " +
        "actual lease for whether adding, removing, or replacing a roommate also requires the landlord's " +
        "consent.]",
    ].join("\n"),
  },
  { name: "Pet Boarding / Care Agreement", genre: "Personal & Family", tier: "starter", desc: "Care instructions, fees and liability terms for boarding or pet-sitting.", keywords: "pet dog cat boarding sitter" },
  { name: "Personal Loan Agreement", genre: "Personal & Family", tier: "starter", desc: "Repayment terms for a loan directly between two individuals (not a business lender).", keywords: "loan money friend family personal" },
  { name: "Cohabitation Agreement", genre: "Personal & Family", tier: "everyday", desc: "Property, expense-sharing and separation terms for unmarried partners living together.", keywords: "partner living together relationship" },

  // ---- Enterprise ----
  { name: "Franchise Agreement", genre: "Enterprise", tier: "business", desc: "Territory rights, brand standards, royalties and renewal terms.", keywords: "franchise brand" },
  { name: "Enterprise Master Agreement", genre: "Enterprise", tier: "business", desc: "Multi-entity governing terms with custom legal review workflows.", keywords: "enterprise corporate master" },
  { name: "Mergers & Acquisition Term Sheet", genre: "Enterprise", tier: "business", desc: "Non-binding deal terms for valuation, structure and diligence.", keywords: "m&a acquisition merger deal" },
  { name: "International Distribution Agreement", genre: "Enterprise", tier: "business", desc: "Cross-border terms covering compliance, currency and export control.", keywords: "international export global" },

  // ---- Other (catch-all) ----
  { name: "General / Custom Agreement", genre: "Other", tier: "starter", desc: "A minimal, general-purpose agreement structure for anything that doesn't fit a more specific category — customize freely.", keywords: "custom general misc other blank" },

  // ---- Home & Personal Services (generic; deep AR/TX coverage below) ----
  { name: "Home & Personal Services Agreement", genre: "Home & Personal Services", tier: "starter", desc: "Recurring service terms for lawn care, cleaning, or similar home services — scope, schedule and cancellation policy.", keywords: "lawn care landscaping cleaning handyman home service recurring" },

  // ---- Family Law (informational only — see ai_restricted below) ----
  {
    name: "Marital Settlement Agreement — Informational Overview",
    genre: "Family Law",
    tier: "starter",
    desc: "An informational overview of what a marital settlement agreement typically covers — not a fillable contract.",
    keywords: "divorce marital settlement family law spouse separation",
    aiRestricted: true,
    body: [
      "MARITAL SETTLEMENT AGREEMENT — INFORMATIONAL OVERVIEW",
      "",
      "This document is informational only. It is not a contract, is not filled in with your details, and is " +
        "not something Pact AI will draft or customize for you.",
      "",
      "WHAT A MARITAL SETTLEMENT AGREEMENT TYPICALLY ADDRESSES",
      "- Division of marital property and debts",
      "- Spousal support (alimony), if any, and its duration",
      "- Child custody, visitation/parenting time, and child support, if applicable",
      "- Health insurance and tax-filing arrangements during the transition",
      "",
      "WHY PACT DOESN'T AUTO-GENERATE THIS ONE",
      "Divorce settlements are typically filed with and reviewed by a court, vary significantly by state, and " +
        "carry consequences (support obligations, custody terms, property division) that are highly fact-specific. " +
        "Pact AI will not draft or suggest terms for this category — it will only point you to this overview.",
      "",
      "NEXT STEPS",
      "Consult a licensed family-law attorney in your state, and check your local court's self-help or family-law " +
        "facilitator resources for the forms your jurisdiction actually requires.",
      "",
      "This is not legal advice. Review with a licensed attorney before taking any action based on this overview.",
    ].join("\n"),
  },
  {
    name: "Child Custody & Visitation Info Sheet",
    genre: "Family Law",
    tier: "starter",
    desc: "General information about how custody and visitation/parenting-time arrangements are typically structured.",
    keywords: "custody visitation parenting plan child family law divorce",
    aiRestricted: true,
    body: [
      "CHILD CUSTODY & VISITATION — INFORMATIONAL SHEET",
      "",
      "This document is informational only. It is not a contract or parenting plan, and Pact AI will not draft or " +
        "customize custody or visitation terms.",
      "",
      "TERMS YOU'LL COMMONLY SEE",
      "- Legal custody (who makes major decisions) vs. physical custody (where the child primarily lives)",
      "- Parenting time / visitation schedules, including holidays and school breaks",
      "- Child support, calculated under your state's guidelines",
      "",
      "WHY PACT DOESN'T AUTO-GENERATE THIS ONE",
      "Custody and visitation terms are almost always subject to court approval and the child's best interests as " +
        "your state defines them — an AI-suggested arrangement could conflict with local guidelines or a judge's " +
        "expectations. Pact AI will not finalize or suggest custody terms.",
      "",
      "NEXT STEPS",
      "Work with a licensed family-law attorney, and check your local family court for required parenting-plan forms.",
      "",
      "This is not legal advice. Review with a licensed attorney before taking any action based on this overview.",
    ].join("\n"),
  },
  {
    name: "Uncontested Divorce Filing Checklist",
    genre: "Family Law",
    tier: "starter",
    desc: "A general checklist of what an uncontested divorce filing usually involves — informational only.",
    keywords: "divorce filing checklist uncontested family law court",
    aiRestricted: true,
    body: [
      "UNCONTESTED DIVORCE — GENERAL FILING CHECKLIST",
      "",
      "This is a general, informational checklist, not a legal filing and not customized to your situation. " +
        "Pact AI will not draft divorce petitions or related filings.",
      "",
      "TYPICALLY INVOLVED",
      "- Meeting your state's residency requirement before filing",
      "- Filing a petition with the appropriate family/circuit court",
      "- Serving your spouse (or filing jointly, where allowed)",
      "- A settlement agreement covering property, support and custody (see the Marital Settlement Agreement " +
        "overview and Child Custody & Visitation info sheet in this category)",
      "- A waiting/cooling-off period before the divorce is finalized, which varies by state",
      "",
      "WHY THIS STAYS INFORMATIONAL",
      "Divorce is a court proceeding. Filing requirements, forms and waiting periods vary by state and by county, " +
        "and getting them wrong can delay or jeopardize your case — this is exactly the kind of situation where " +
        "Pact AI defers instead of guessing.",
      "",
      "NEXT STEPS",
      "Contact your local family/circuit court clerk for the exact forms required, and consult a licensed " +
        "family-law attorney, especially if children, property or support are involved.",
      "",
      "This is not legal advice. Review with a licensed attorney before taking any action based on this checklist.",
    ].join("\n"),
  },

  // ---- Deep state coverage: Arkansas & Texas ----
  // MVP prioritizes real depth in two states across three categories over
  // shallow, generic coverage everywhere — every other state still gets a
  // usable contract via the generic ('ALL') templates above, with the
  // governing-law clause auto-filled to that state at creation time.
  {
    name: "Arkansas Lawn Care & Landscaping Service Agreement",
    genre: "Home & Personal Services",
    tier: "starter",
    state: "AR",
    desc: "Recurring lawn care/landscaping terms written for Arkansas, including a standard cancellation policy.",
    keywords: "lawn care landscaping arkansas home service recurring",
    body: [
      "ARKANSAS LAWN CARE & LANDSCAPING SERVICE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [SERVICE PROVIDER NAME] (\"Provider\") and " +
        "[CUSTOMER NAME] (\"Customer\") for lawn care and/or landscaping services at [SERVICE ADDRESS], Arkansas.",
      "",
      "1. SERVICES & SCHEDULE",
      "Provider will perform [DESCRIBE SERVICES — e.g., weekly mowing, edging, seasonal cleanup] beginning " +
        "[START DATE] through [END DATE], on a [WEEKLY/BI-WEEKLY/MONTHLY] schedule, weather permitting.",
      "",
      "2. FEES & PAYMENT",
      "Customer agrees to pay $[AMOUNT] per [VISIT/MONTH], due [PAYMENT TERMS, e.g., within 10 days of service].",
      "",
      "3. CANCELLATION POLICY",
      "Either party may cancel a scheduled visit with at least [NOTICE PERIOD, e.g., 24 hours] notice. Either " +
        "party may terminate this Agreement entirely with [NOTICE PERIOD, e.g., 14 days] written notice.",
      "",
      "4. PROPERTY ACCESS & LIABILITY",
      "Customer authorizes Provider to access the property described above during scheduled service windows. " +
        "Provider is responsible for damage directly caused by its negligence; Customer should disclose known " +
        "hazards (irrigation lines, invisible fencing, uneven terrain) before service begins.",
      "",
      "5. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of Arkansas, without regard to conflict-of-law " +
        "principles.",
      "",
      "6. ENTIRE AGREEMENT",
      "This Agreement constitutes the entire understanding between the parties regarding these services.",
      "",
      "[This is a starting-point draft, not legal advice. Customize every bracketed term and have counsel review " +
        "before use in a high-value or long-term arrangement.]",
    ].join("\n"),
  },
  {
    name: "Texas Lawn Care & Landscaping Service Agreement",
    genre: "Home & Personal Services",
    tier: "starter",
    state: "TX",
    desc: "Recurring lawn care/landscaping terms written for Texas, including a standard cancellation policy.",
    keywords: "lawn care landscaping texas home service recurring",
    body: [
      "TEXAS LAWN CARE & LANDSCAPING SERVICE AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [SERVICE PROVIDER NAME] (\"Provider\") and " +
        "[CUSTOMER NAME] (\"Customer\") for lawn care and/or landscaping services at [SERVICE ADDRESS], Texas.",
      "",
      "1. SERVICES & SCHEDULE",
      "Provider will perform [DESCRIBE SERVICES — e.g., weekly mowing, edging, seasonal cleanup] beginning " +
        "[START DATE] through [END DATE], on a [WEEKLY/BI-WEEKLY/MONTHLY] schedule, weather permitting.",
      "",
      "2. FEES & PAYMENT",
      "Customer agrees to pay $[AMOUNT] per [VISIT/MONTH], due [PAYMENT TERMS, e.g., within 10 days of service]. " +
        "Provider is responsible for any Texas sales tax due on taxable landscaping services under state law.",
      "",
      "3. CANCELLATION POLICY",
      "Either party may cancel a scheduled visit with at least [NOTICE PERIOD, e.g., 24 hours] notice. Either " +
        "party may terminate this Agreement entirely with [NOTICE PERIOD, e.g., 14 days] written notice.",
      "",
      "4. PROPERTY ACCESS & LIABILITY",
      "Customer authorizes Provider to access the property described above during scheduled service windows. " +
        "Provider is responsible for damage directly caused by its negligence; Customer should disclose known " +
        "hazards (irrigation lines, invisible fencing, uneven terrain) before service begins.",
      "",
      "5. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of Texas, without regard to conflict-of-law principles.",
      "",
      "6. ENTIRE AGREEMENT",
      "This Agreement constitutes the entire understanding between the parties regarding these services.",
      "",
      "[This is a starting-point draft, not legal advice. Customize every bracketed term and have counsel review " +
        "before use in a high-value or long-term arrangement.]",
    ].join("\n"),
  },
  {
    name: "Arkansas Residential Lease Agreement",
    genre: "Real Estate",
    tier: "starter",
    state: "AR",
    desc: "A residential lease written for Arkansas, including deposit-handling terms consistent with state practice.",
    keywords: "rent apartment lease arkansas tenant landlord house",
    body: [
      "ARKANSAS RESIDENTIAL LEASE AGREEMENT",
      "",
      "This Lease is entered into as of [DATE] by and between [LANDLORD NAME] (\"Landlord\") and [TENANT NAME] " +
        "(\"Tenant\") for the property located at [PROPERTY ADDRESS], Arkansas.",
      "",
      "1. TERM",
      "This Lease begins on [START DATE] and ends on [END DATE], unless renewed or terminated as provided herein.",
      "",
      "2. RENT",
      "Tenant agrees to pay $[AMOUNT] per month, due on the [DAY] of each month, payable to [PAYMENT METHOD].",
      "",
      "3. SECURITY DEPOSIT",
      "Tenant will pay a security deposit of $[AMOUNT]. Under Arkansas law, Landlord must return the deposit " +
        "(less lawful deductions) within 60 days of Tenant vacating, along with an itemized list of any " +
        "deductions if the deposit exceeds $50 or is charged to more than one tenant.",
      "",
      "4. MAINTENANCE & REPAIRS",
      "Landlord is responsible for maintaining the property in a habitable condition; Tenant is responsible for " +
        "damage beyond normal wear and tear and for promptly reporting needed repairs.",
      "",
      "5. TERMINATION & NOTICE",
      "Either party must provide written notice as required under Arkansas's residential landlord-tenant rules " +
        "before ending a month-to-month tenancy or before either party may act on a material breach.",
      "",
      "6. GOVERNING LAW",
      "This Lease is governed by the laws of the State of Arkansas, without regard to conflict-of-law principles.",
      "",
      "[This is a starting-point draft, not legal advice. Landlord-tenant rules change; have counsel review before " +
        "use, especially for deposit handling and eviction notice periods.]",
    ].join("\n"),
  },
  {
    name: "Texas Residential Lease Agreement",
    genre: "Real Estate",
    tier: "starter",
    state: "TX",
    desc: "A residential lease written for Texas, including deposit-handling terms consistent with the Texas Property Code.",
    keywords: "rent apartment lease texas tenant landlord house",
    body: [
      "TEXAS RESIDENTIAL LEASE AGREEMENT",
      "",
      "This Lease is entered into as of [DATE] by and between [LANDLORD NAME] (\"Landlord\") and [TENANT NAME] " +
        "(\"Tenant\") for the property located at [PROPERTY ADDRESS], Texas.",
      "",
      "1. TERM",
      "This Lease begins on [START DATE] and ends on [END DATE], unless renewed or terminated as provided herein.",
      "",
      "2. RENT",
      "Tenant agrees to pay $[AMOUNT] per month, due on the [DAY] of each month, payable to [PAYMENT METHOD].",
      "",
      "3. SECURITY DEPOSIT",
      "Tenant will pay a security deposit of $[AMOUNT]. Under Texas Property Code Chapter 92, Landlord must " +
        "return the deposit (less lawful deductions) within 30 days of Tenant surrendering the property and " +
        "providing a forwarding address.",
      "",
      "4. MAINTENANCE & REPAIRS",
      "Landlord is responsible for maintaining the property in a habitable condition and must repair conditions " +
        "materially affecting health/safety within a reasonable time after written notice from Tenant.",
      "",
      "5. TERMINATION & NOTICE",
      "Either party must provide written notice as required under Texas law before ending a month-to-month " +
        "tenancy or before either party may act on a material breach.",
      "",
      "6. GOVERNING LAW",
      "This Lease is governed by the laws of the State of Texas, without regard to conflict-of-law principles.",
      "",
      "[This is a starting-point draft, not legal advice. Landlord-tenant rules change; have counsel review before " +
        "use, especially for deposit handling and eviction notice periods.]",
    ].join("\n"),
  },
  {
    name: "Arkansas Music Licensing Agreement",
    genre: "Music & Entertainment",
    tier: "pro",
    state: "AR",
    desc: "Sync/use rights and royalty terms for licensed music use, written for Arkansas.",
    keywords: "song music sync license arkansas",
    body: [
      "ARKANSAS MUSIC LICENSING AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [LICENSOR NAME] (\"Licensor\"), the rights " +
        "holder of the musical work \"[SONG TITLE]\" (\"Work\"), and [LICENSEE NAME] (\"Licensee\").",
      "",
      "1. GRANT OF RIGHTS",
      "Licensor grants Licensee a [EXCLUSIVE/NON-EXCLUSIVE] license to use the Work for [DESCRIBE USE — e.g., " +
        "film, advertising, streaming] within the territory of [TERRITORY], for the term of [TERM].",
      "",
      "2. ROYALTIES & FEES",
      "Licensee agrees to pay a [FLAT FEE/ROYALTY RATE] of $[AMOUNT] / [PERCENTAGE]%, payable [SCHEDULE].",
      "",
      "3. CREDIT",
      "Licensee will credit Licensor as [CREDIT LANGUAGE] wherever the Work is used, where practicable.",
      "",
      "4. TERMINATION",
      "Either party may terminate this Agreement for uncured material breach with [NOTICE PERIOD] written notice.",
      "",
      "5. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of Arkansas, without regard to conflict-of-law " +
        "principles.",
      "",
      "[This is a starting-point draft, not legal advice. Music rights (mechanical, performance, sync) can " +
        "involve multiple rights holders — confirm Licensor actually controls the rights being licensed, and " +
        "have counsel review before use.]",
    ].join("\n"),
  },
  {
    name: "Texas Music Licensing Agreement",
    genre: "Music & Entertainment",
    tier: "pro",
    state: "TX",
    desc: "Sync/use rights and royalty terms for licensed music use, written for Texas.",
    keywords: "song music sync license texas",
    body: [
      "TEXAS MUSIC LICENSING AGREEMENT",
      "",
      "This Agreement is entered into as of [DATE] by and between [LICENSOR NAME] (\"Licensor\"), the rights " +
        "holder of the musical work \"[SONG TITLE]\" (\"Work\"), and [LICENSEE NAME] (\"Licensee\").",
      "",
      "1. GRANT OF RIGHTS",
      "Licensor grants Licensee a [EXCLUSIVE/NON-EXCLUSIVE] license to use the Work for [DESCRIBE USE — e.g., " +
        "film, advertising, streaming] within the territory of [TERRITORY], for the term of [TERM].",
      "",
      "2. ROYALTIES & FEES",
      "Licensee agrees to pay a [FLAT FEE/ROYALTY RATE] of $[AMOUNT] / [PERCENTAGE]%, payable [SCHEDULE].",
      "",
      "3. CREDIT",
      "Licensee will credit Licensor as [CREDIT LANGUAGE] wherever the Work is used, where practicable.",
      "",
      "4. TERMINATION",
      "Either party may terminate this Agreement for uncured material breach with [NOTICE PERIOD] written notice.",
      "",
      "5. GOVERNING LAW",
      "This Agreement is governed by the laws of the State of Texas, without regard to conflict-of-law principles.",
      "",
      "[This is a starting-point draft, not legal advice. Music rights (mechanical, performance, sync) can " +
        "involve multiple rights holders — confirm Licensor actually controls the rights being licensed, and " +
        "have counsel review before use.]",
    ].join("\n"),
  },

  // ---- Lifecycle & Amendments ----
  {
    name: "Amendment to Agreement", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Changes specific terms of an existing agreement while leaving everything else in force.",
    keywords: "amendment modify change existing contract terms",
    body: `AMENDMENT TO AGREEMENT

This document is for changing one or more specific terms of a contract you've already signed — without redoing the whole thing. Only the sections you list below change; every other part of the original agreement stays exactly as written.

WHEN TO USE THIS: Use this when you and the other party agree to change specific terms (price, dates, scope, etc.) in an existing signed contract. WHEN NOT TO USE THIS: If you're adding brand-new terms or exhibits without changing existing ones, use an Addendum instead; if you're replacing one of the parties entirely, use an Assignment and Assumption Agreement or a Novation Agreement.

This Amendment is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), amending the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Original Agreement").

1. BACKGROUND
The Parties entered into the Original Agreement on the date above. The Parties now wish to amend certain terms of the Original Agreement as set out below.

2. CHANGES
The following section(s) of the Original Agreement are amended as follows:
[SECTION NUMBER/NAME] is deleted in its entirety and replaced with: [NEW LANGUAGE].
[Repeat as needed for each changed section.]

3. EFFECT ON REMAINING TERMS
Except as expressly amended by this document, all other terms of the Original Agreement remain in full force and effect and are not otherwise modified.

4. EFFECTIVE DATE
This Amendment takes effect on [EFFECTIVE DATE].

5. [OPTIONAL] CONSIDERATION FOR AMENDMENT
(Include this section only if one party is giving something of value in exchange for this change.) In exchange for this Amendment, [PARTY NAME] will [DESCRIBE CONSIDERATION — e.g., pay an additional fee, extend a deadline].

6. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Amendment, which forms part of the Original Agreement.

[This is a starting-point draft, not legal advice. Make sure the changed section numbers match your actual original agreement, and have counsel review before amending a high-stakes contract.]`,
  },
  {
    name: "Addendum to Agreement", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Adds new terms, exhibits, or provisions to an existing agreement without changing what's already there.",
    keywords: "addendum additional terms exhibit attachment contract",
    body: `ADDENDUM TO AGREEMENT

This document adds something new to a contract you've already signed — an extra exhibit, a new provision, or additional terms — without touching anything that's already there.

WHEN TO USE THIS: Use this when you need to add new terms, an exhibit, or a schedule to an existing agreement, and nothing already written needs to change. WHEN NOT TO USE THIS: If you're changing or removing an existing term, use an Amendment instead.

This Addendum is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), and is made part of the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Original Agreement").

1. PURPOSE
The Parties wish to add the following terms to the Original Agreement, without changing any term already in it.

2. ADDED TERMS
The following is added to the Original Agreement: [DESCRIBE NEW TERMS, EXHIBIT, OR SCHEDULE BEING ADDED].

3. RELATIONSHIP TO ORIGINAL AGREEMENT
This Addendum is incorporated into and made part of the Original Agreement. If anything in this Addendum conflicts with the Original Agreement, [THIS ADDENDUM / THE ORIGINAL AGREEMENT] controls as to the conflicting point only.

4. EFFECTIVE DATE
This Addendum takes effect on [EFFECTIVE DATE].

5. [OPTIONAL] ADDITIONAL COMPENSATION
(Include this section only if the added terms come with additional payment.) In connection with the terms added here, [PARTY NAME] will pay [AMOUNT] on [SCHEDULE].

6. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Addendum, which forms part of the Original Agreement.

[This is a starting-point draft, not legal advice. Attach any referenced exhibit or schedule directly to this document, and have counsel review before adding high-stakes terms.]`,
  },
  {
    name: "Extension / Renewal Agreement", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Extends or renews an existing agreement's term, with or without updated terms.",
    keywords: "extension renewal term extend renew contract",
    body: `EXTENSION / RENEWAL AGREEMENT

This document keeps an existing contract going past its original end date — either on the exact same terms or with a few terms updated for the new period.

WHEN TO USE THIS: Use this when a contract's term is ending and both sides want to continue it, whether unchanged or with minor updates (like a new price or end date). WHEN NOT TO USE THIS: If the terms are changing substantially, or the relationship itself is different now, consider a brand-new agreement instead of stretching an old one.

This Extension / Renewal Agreement is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), extending the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Original Agreement"), which is currently set to end on [CURRENT END DATE].

1. EXTENDED TERM
The term of the Original Agreement is extended through [NEW END DATE].

2. UPDATED TERMS
[CHOOSE ONE: All other terms of the Original Agreement remain unchanged. / The following terms of the Original Agreement are updated for this renewed term: DESCRIBE CHANGES.]

3. CONTINUITY
Except as stated above, the Original Agreement continues to govern the relationship between the Parties without interruption.

4. [OPTIONAL] FURTHER RENEWAL OPTION
(Include this section only if the Parties want to pre-agree on future renewals.) This Agreement may be renewed again for an additional [PERIOD] on the same process described above, by written agreement of both Parties no later than [NOTICE PERIOD] before the new end date above.

5. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Extension / Renewal Agreement.

[This is a starting-point draft, not legal advice. Confirm the new end date and any updated terms match what both sides actually agreed to, and have counsel review before renewing a high-stakes contract.]`,
  },
  {
    name: "Waiver", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "One party knowingly gives up a specific right or excuses a specific breach, without giving up future rights.",
    keywords: "waiver waive right breach excuse forbearance",
    body: `WAIVER

This document lets one party formally give up a specific right, or excuse a specific past breach, under an existing agreement — without giving up any other rights or excusing any future breach.

WHEN TO USE THIS: Use this when you want to let a specific missed deadline, late payment, or other one-time issue go, while keeping every other right under your contract intact. WHEN NOT TO USE THIS: If you're giving up a right permanently and for all future situations, say so explicitly in the terms below — don't rely on this document to imply more than it says.

This Waiver is given as of [DATE] by [WAIVING PARTY NAME] ("Waiving Party") to [OTHER PARTY NAME] ("Other Party"), in connection with the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Agreement").

1. WHAT IS BEING WAIVED
Waiving Party waives [DESCRIBE THE SPECIFIC RIGHT OR BREACH BEING WAIVED — e.g., "the late-payment fee that would otherwise apply to the payment due on [DATE]"].

2. LIMITED SCOPE
This Waiver applies only to the specific matter described above. It does not waive any other right, term, or condition of the Agreement, and does not waive Waiving Party's right to enforce the Agreement — including the same type of right or condition — in the future.

3. NO MODIFICATION OF AGREEMENT
Except for the specific matter waived above, the Agreement remains unchanged and in full force.

4. [OPTIONAL] CONDITIONS ON THIS WAIVER
(Include this section only if the waiver comes with strings attached.) This Waiver is conditioned on: [DESCRIBE ANY CONDITION — e.g., "Other Party bringing all future payments current by DATE"]. If that condition is not met, this Waiver is void.

5. SIGNATURES
By signing below (or electronically consenting), Waiving Party confirms this Waiver is given knowingly and voluntarily, and Other Party acknowledges its limited scope.

[This is a starting-point draft, not legal advice. Be specific about exactly what is and isn't being waived — vague waivers are a common source of later disputes — and have counsel review before waiving a high-value right.]`,
  },
  {
    name: "Assignment and Assumption Agreement", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: false,
    desc: "Transfers one party's rights and obligations under a contract to a new party, who assumes them.",
    keywords: "assignment assumption transfer contract rights obligations",
    body: `ASSIGNMENT AND ASSUMPTION AGREEMENT

This document transfers one party's rights and duties under an existing contract to a new party. The new party steps into the old party's shoes going forward.

WHEN TO USE THIS: Use this when one party to a contract wants to hand off its role (rights and obligations) to a new party — for example, when a business is sold or a vendor relationship is transferred. WHEN NOT TO USE THIS: If you want the original party fully released from liability going forward (not just replaced), use a Novation Agreement instead — an assignment alone doesn't automatically release the original party unless the other party agrees to that separately, as in Section 4 below.

This Assignment and Assumption Agreement is entered into as of [DATE] by and among [ASSIGNOR NAME] ("Assignor"), [ASSIGNEE NAME] ("Assignee"), and [COUNTERPARTY NAME] ("Counterparty"), in connection with the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Original Agreement") between Assignor and Counterparty.

1. ASSIGNMENT
Assignor assigns to Assignee all of Assignor's rights, title, and interest in the Original Agreement, effective as of [EFFECTIVE DATE] (the "Effective Date").

2. ASSUMPTION
Assignee accepts the assignment and assumes all of Assignor's obligations under the Original Agreement arising from and after the Effective Date.

3. CONSENT OF COUNTERPARTY
Counterparty consents to this assignment and agrees to recognize Assignee as a party to the Original Agreement in place of Assignor, effective as of the Effective Date.

4. [OPTIONAL] RELEASE OF ASSIGNOR
(Include this section only if Counterparty agrees to fully release Assignor — without it, Assignor may remain responsible if Assignee fails to perform.) Counterparty releases Assignor from all obligations under the Original Agreement arising from and after the Effective Date, and will look solely to Assignee for performance going forward.

5. REPRESENTATIONS
Assignor represents that it has not previously assigned its rights under the Original Agreement to anyone else, and that the Original Agreement is in full force as of the Effective Date.

6. SIGNATURES
By signing below (or electronically consenting), Assignor, Assignee, and Counterparty each agree to be bound by the terms of this Assignment and Assumption Agreement.

[This is a starting-point draft, not legal advice. Check the Original Agreement itself for any clause that restricts or conditions assignment before relying on this document, and have counsel review before assigning a high-value contract.]`,
  },
  {
    name: "Novation Agreement", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: false,
    desc: "Substitutes a new party for an old party in a contract, fully releasing the original party.",
    keywords: "novation substitution replace party release contract",
    body: `NOVATION AGREEMENT

This document fully substitutes a new party for an existing party in a contract. Unlike a simple assignment, the original party is completely released — the new party takes over as if it had been part of the contract from the start.

WHEN TO USE THIS: Use this when all three parties — the outgoing party, the incoming party, and the remaining counterparty — agree that the outgoing party should be fully released and replaced. WHEN NOT TO USE THIS: If the outgoing party is comfortable staying on the hook as a backup in case the new party doesn't perform, an Assignment and Assumption Agreement (without a release) may fit better.

This Novation Agreement is entered into as of [DATE] by and among [OUTGOING PARTY NAME] ("Outgoing Party"), [INCOMING PARTY NAME] ("Incoming Party"), and [REMAINING PARTY NAME] ("Remaining Party"), in connection with the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Original Agreement") between Outgoing Party and Remaining Party.

1. SUBSTITUTION
Effective as of [EFFECTIVE DATE] (the "Effective Date"), Incoming Party is substituted for Outgoing Party as a party to the Original Agreement, and takes on all of Outgoing Party's rights and obligations under it from that date forward.

2. RELEASE OF OUTGOING PARTY
As of the Effective Date, Remaining Party fully and completely releases Outgoing Party from all obligations under the Original Agreement, and will look solely to Incoming Party for performance going forward. Outgoing Party remains responsible only for obligations that arose before the Effective Date.

3. INCOMING PARTY'S AGREEMENT TO BE BOUND
Incoming Party agrees to perform all obligations under the Original Agreement from the Effective Date forward, as if Incoming Party had been an original party to it.

4. CONTINUITY OF TERMS
Except for the substitution of parties described above, the terms of the Original Agreement remain unchanged.

5. [OPTIONAL] PAYMENT BETWEEN OUTGOING AND INCOMING PARTY
(Include this section only if Outgoing and Incoming Party are exchanging payment as part of this substitution.) In connection with this substitution, [INCOMING / OUTGOING PARTY NAME] will pay [AMOUNT] to [THE OTHER PARTY] on [DATE/SCHEDULE].

6. SIGNATURES
By signing below (or electronically consenting), Outgoing Party, Incoming Party, and Remaining Party each agree to be bound by the terms of this Novation Agreement.

[This is a starting-point draft, not legal advice. A novation requires all three parties' agreement to be effective — make sure every party actually signs — and have counsel review before releasing a party from a high-value contract.]`,
  },
  {
    name: "Notice of Termination", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Formal written notice ending a contract according to its own terms.",
    keywords: "notice termination end contract cancel terminate",
    body: `NOTICE OF TERMINATION

This document formally notifies the other party that a contract is being ended, as allowed under that contract's own terms.

WHEN TO USE THIS: Use this to formally end a contract when you have the right to terminate it — whether for convenience, at the end of its term, or because the contract's termination clause allows it. WHEN NOT TO USE THIS: If you're ending the contract specifically because the other party did something wrong, and you want to document that and give them a chance to fix it first, use a Notice of Breach and Opportunity to Cure instead (or use it before this one).

This Notice of Termination is given as of [DATE] by [TERMINATING PARTY NAME] ("Terminating Party") to [OTHER PARTY NAME] ("Other Party"), regarding the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Agreement").

1. NOTICE OF TERMINATION
Terminating Party notifies Other Party that the Agreement is terminated, effective as of [TERMINATION DATE] (the "Termination Date"), pursuant to [SECTION/PROVISION OF THE AGREEMENT ALLOWING THIS TERMINATION, OR "the Agreement's termination-for-convenience provision"].

2. OUTSTANDING OBLIGATIONS
Through the Termination Date, both parties remain responsible for obligations that arose before that date, including [ANY PAYMENT, DELIVERY, OR OTHER OBLIGATION STILL OWED]. Obligations that by their nature are meant to survive termination (such as confidentiality) continue under the terms of the Agreement.

3. WIND-DOWN
[DESCRIBE ANY WIND-DOWN STEPS — e.g., "Other Party will return all Terminating Party property and confidential materials within NUMBER days of the Termination Date."]

4. [OPTIONAL] FINAL PAYMENT
(Include this section only if a specific final payment is due as part of ending the contract.) Terminating Party will pay Other Party [AMOUNT] for work/goods delivered through the Termination Date, due within [NUMBER] days of that date.

5. SIGNATURES
This is a formal notice rather than a new agreement to sign, but recording acknowledgment of receipt is good practice: by signing below (or electronically consenting), Other Party acknowledges receipt of this Notice of Termination.

[This is a starting-point draft, not legal advice. Check the Agreement's own termination clause for required notice periods and delivery methods before sending this, and have counsel review before terminating a high-value contract.]`,
  },
  {
    name: "Notice of Breach and Opportunity to Cure", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: true,
    desc: "Formally notifies the other party of a specific breach and gives them a stated period to fix it.",
    keywords: "notice breach cure default opportunity fix",
    body: `NOTICE OF BREACH AND OPPORTUNITY TO CURE

This document formally tells the other party to a contract that they've breached it, describes exactly what's wrong, and gives them a specific amount of time to fix it before you take further action.

WHEN TO USE THIS: Use this when the other party has failed to do something the contract requires, and you want to document the problem clearly and give them a real chance to correct it — often a required first step before terminating for cause or pursuing other remedies. WHEN NOT TO USE THIS: If you're simply ending the contract under a no-fault termination right (not because of a breach), use a Notice of Termination instead.

This Notice of Breach and Opportunity to Cure is given as of [DATE] by [NOTIFYING PARTY NAME] ("Notifying Party") to [BREACHING PARTY NAME] ("Breaching Party"), regarding the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Agreement").

1. DESCRIPTION OF BREACH
Notifying Party asserts that Breaching Party has breached the Agreement by [DESCRIBE SPECIFICALLY WHAT WAS DONE OR NOT DONE, AND WHICH SECTION OF THE AGREEMENT IT VIOLATES].

2. OPPORTUNITY TO CURE
Breaching Party has [NUMBER] days from the date of this Notice (the "Cure Period") to fully correct the breach described above.

3. CONSEQUENCES IF NOT CURED
If the breach is not fully corrected by the end of the Cure Period, Notifying Party may [DESCRIBE NEXT STEPS — e.g., terminate the Agreement, pursue damages, or any remedy the Agreement allows], without further notice.

4. RESERVATION OF RIGHTS
Nothing in this Notice waives any other right or remedy Notifying Party has under the Agreement or applicable law, all of which are expressly reserved.

5. [OPTIONAL] INTERIM MEASURES
(Include this section only if you want the other party to take some immediate step during the Cure Period.) During the Cure Period, Breaching Party will also [DESCRIBE ANY INTERIM STEP REQUIRED — e.g., "provide weekly written status updates"].

6. SIGNATURES
This is a formal notice rather than a new agreement to sign, but recording acknowledgment of receipt is good practice: by signing below (or electronically consenting), Breaching Party acknowledges receipt of this Notice.

[This is a starting-point draft, not legal advice. Many contracts and some state laws set their own required cure periods and notice procedures for a valid breach notice — confirm yours before sending this, and have counsel review before taking any next step.]`,
  },
  {
    name: "Mutual Release", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: true,
    desc: "Both parties release each other from claims arising out of a specified relationship or dispute.",
    keywords: "mutual release claims dispute waive both parties",
    body: `MUTUAL RELEASE

This document lets two parties each give up any claims they might have against the other, arising out of a specific relationship or dispute — so both sides can move on without the risk of a future lawsuit over the same issue.

WHEN TO USE THIS: Use this when both parties are willing to walk away from a relationship or dispute without either side owing the other anything further, or as part of wrapping up a settlement where both sides are releasing claims. WHEN NOT TO USE THIS: If only one party is giving up claims (the other isn't), use a General Release instead; if money or specific action is still changing hands as part of resolving a dispute, use a Settlement Agreement instead (which can include a mutual release within it).

This Mutual Release is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), in connection with [DESCRIBE THE RELATIONSHIP, CONTRACT, OR DISPUTE BEING RESOLVED] (the "Matter").

1. MUTUAL RELEASE OF CLAIMS
Each Party releases and forever discharges the other Party, and its officers, employees, and agents, from any and all claims, demands, and causes of action — known or unknown — arising out of or related to the Matter, up to the date of this Release.

2. [OPTIONAL] CARVE-OUTS FROM RELEASE
(Include this section only if certain claims are NOT being released.) This Release does not cover: [DESCRIBE ANY EXCLUDED CLAIM — e.g., "claims arising from fraud" or "obligations under a separate confidentiality agreement between the Parties"].

3. NO ADMISSION
This Release is not an admission of liability or wrongdoing by either Party, and shall not be used as evidence of fault in any proceeding.

4. UNKNOWN CLAIMS
This Release covers claims the Parties know about now and claims they don't yet know about or suspect exist, to the fullest extent a general release can apply to unknown claims under applicable law.

5. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Mutual Release.

[This is a starting-point draft, not legal advice. Several states (including California, under Civil Code Section 1542) require specific language for a release to validly cover unknown claims — have counsel confirm your state's requirements before relying on Section 4 above.]`,
  },
  {
    name: "General Release", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: true,
    desc: "One party releases another from all claims related to a specific matter, one-directionally.",
    keywords: "general release claims waive one-sided discharge",
    body: `GENERAL RELEASE

This document lets one party give up any claims it might have against another party, arising out of a specific matter — a one-directional release, rather than both sides releasing each other.

WHEN TO USE THIS: Use this when only one party is giving up its claims — for example, a customer releasing a business after an incident, in exchange for some resolution. WHEN NOT TO USE THIS: If both parties are releasing each other, use a Mutual Release instead; if this release is part of a larger negotiated resolution involving payment or other action, use a Settlement Agreement instead (which can include a release within it).

This General Release is given as of [DATE] by [RELEASING PARTY NAME] ("Releasing Party") in favor of [RELEASED PARTY NAME] ("Released Party"), in connection with [DESCRIBE THE MATTER BEING RELEASED] (the "Matter").

1. RELEASE OF CLAIMS
Releasing Party releases and forever discharges Released Party, and its officers, employees, and agents, from any and all claims, demands, and causes of action — known or unknown — arising out of or related to the Matter, up to the date of this Release.

2. [OPTIONAL] CONSIDERATION FOR THIS RELEASE
(Include this section only if Released Party is giving something in exchange for this release.) In exchange for this Release, Released Party will [DESCRIBE WHAT IS BEING GIVEN — e.g., "pay Releasing Party AMOUNT" or "provide SPECIFIC ACTION"].

3. NO ADMISSION
This Release is not an admission of liability or wrongdoing by Released Party, and shall not be used as evidence of fault in any proceeding.

4. UNKNOWN CLAIMS
This Release covers claims Releasing Party knows about now and claims it doesn't yet know about or suspect exist, to the fullest extent a general release can apply to unknown claims under applicable law.

5. SIGNATURES
By signing below (or electronically consenting), Releasing Party agrees to be bound by the terms of this General Release.

[This is a starting-point draft, not legal advice. Several states (including California, under Civil Code Section 1542) require specific language for a release to validly cover unknown claims — have counsel confirm your state's requirements before relying on Section 4 above, especially if any payment is involved.]`,
  },
  {
    name: "Settlement Agreement", genre: "Lifecycle & Amendments", tier: "everyday", reviewNeeded: true,
    desc: "Resolves a specific dispute between parties with agreed settlement terms and a release of claims.",
    keywords: "settlement agreement dispute resolve release claims",
    body: `SETTLEMENT AGREEMENT

This document resolves a specific dispute between two parties — spelling out what each side will do (often a payment) and releasing the claims involved, so the dispute is fully and finally closed.

WHEN TO USE THIS: Use this to formally close out a dispute where the parties have agreed on specific terms to resolve it (such as a payment, an action, or both), together with a release of the claims involved. WHEN NOT TO USE THIS: If no payment or specific action is involved and the parties simply want to release each other, a Mutual Release or General Release alone may be simpler. This is not a substitute for a court-filed settlement in active litigation — check with the court or counsel if a lawsuit has already been filed.

This Settlement Agreement is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), to resolve [DESCRIBE THE DISPUTE] (the "Dispute").

1. BACKGROUND
A dispute arose between the Parties concerning [BRIEF, NEUTRAL DESCRIPTION OF THE DISPUTE]. The Parties wish to resolve the Dispute on the terms below, without either Party admitting fault.

2. SETTLEMENT TERMS
[DESCRIBE THE AGREED RESOLUTION — e.g., "Party A will pay Party B [AMOUNT] within [NUMBER] days of this Agreement" and/or any other agreed action.]

3. RELEASE OF CLAIMS
Upon [full performance of Section 2 above / signing of this Agreement], each Party releases the other from any and all claims, known or unknown, arising out of or related to the Dispute.

4. NO ADMISSION
This Agreement is not an admission of liability or wrongdoing by either Party, and shall not be used as evidence of fault in any proceeding.

5. [OPTIONAL] CONFIDENTIALITY OF SETTLEMENT
(Include this section only if the Parties want to keep the settlement terms private.) The Parties agree to keep the terms and existence of this Agreement confidential, except as required by law, to enforce this Agreement, or for tax/accounting purposes.

6. DEFAULT
If either Party fails to perform its obligations under Section 2, the other Party may enforce this Agreement and pursue any remedy available for breach of it, including the underlying Dispute if this Agreement is found unenforceable.

7. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Settlement Agreement.

[This is a starting-point draft, not legal advice. If a lawsuit has already been filed, this may need to be filed with or approved by the court — have counsel review before signing, especially for a high-value or litigated dispute.]`,
  },
  {
    name: "Change Order", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Documents an agreed change in scope, price, or schedule under an existing contract.",
    keywords: "change order scope price schedule modify contract",
    body: `CHANGE ORDER

This document records an agreed change to the scope, price, or schedule of work already covered by an existing contract — commonly used on construction or service projects, but usable for any contract where the work itself is changing.

WHEN TO USE THIS: Use this when the parties agree to change what work is being done, how much it costs, or when it's due, under a contract that's already in place. WHEN NOT TO USE THIS: If you're changing unrelated contract terms (not the scope/price/schedule of the work itself), use an Amendment instead.

This Change Order is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties"), under the agreement titled [ORIGINAL AGREEMENT NAME] dated [ORIGINAL AGREEMENT DATE] (the "Agreement").

1. DESCRIPTION OF CHANGE
The scope of work under the Agreement is changed as follows: [DESCRIBE THE ADDED, REMOVED, OR MODIFIED WORK].

2. PRICE ADJUSTMENT
[CHOOSE ONE: This change does not affect the price under the Agreement. / The price under the Agreement is adjusted by [AMOUNT], for a new total of [NEW TOTAL PRICE].]

3. SCHEDULE ADJUSTMENT
[CHOOSE ONE: This change does not affect the schedule under the Agreement. / The schedule under the Agreement is adjusted as follows: [DESCRIBE NEW DATES/DEADLINES].]

4. EFFECT ON REMAINING TERMS
Except as changed by this Change Order, all other terms of the Agreement remain in full force and effect.

5. [OPTIONAL] APPROVAL REQUIRED BEFORE WORK BEGINS
(Include this section only if you want to require sign-off before the changed work starts.) Work on the change described above will not begin until this Change Order has been signed by both Parties.

6. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Change Order.

[This is a starting-point draft, not legal advice. On a construction project, check your state's rules on change-order documentation (some require specific language or notice) and have counsel review for a high-value change.]`,
  },
  {
    name: "Statement of Work", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "Defines specific deliverables, timeline, and acceptance criteria under a master agreement.",
    keywords: "statement of work sow deliverables scope timeline",
    body: `STATEMENT OF WORK

This document spells out exactly what will be delivered, by when, and how it will be accepted — typically used alongside a broader master services agreement that sets the overall business terms.

WHEN TO USE THIS: Use this when you have (or are entering into) a master agreement that covers the general business relationship, and you need to define a specific project's deliverables, timeline, and acceptance process. WHEN NOT TO USE THIS: If there's no master agreement in place and you need a complete, standalone services contract, use a full services agreement instead — a Statement of Work typically assumes a master agreement already covers payment terms, liability, and other general provisions.

This Statement of Work ("SOW") is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [SERVICE PROVIDER NAME] ("Provider"), under the master agreement titled [MASTER AGREEMENT NAME] dated [MASTER AGREEMENT DATE] (the "Master Agreement"). This SOW is governed by the terms of the Master Agreement and is incorporated into it by reference.

1. DELIVERABLES
Provider will deliver the following: [DESCRIBE SPECIFIC DELIVERABLES].

2. TIMELINE
Work will begin on [START DATE]. The deliverables above are due on or before [DUE DATE(S)].

3. ACCEPTANCE CRITERIA
A deliverable is considered accepted when [DESCRIBE HOW ACCEPTANCE IS DETERMINED — e.g., "Client confirms in writing that it meets the specifications in Section 1" or "NUMBER business days pass after delivery without written objection from Client"].

4. FEES
[DESCRIBE FEES FOR THIS SOW SPECIFICALLY, OR REFERENCE THE MASTER AGREEMENT'S RATE CARD — e.g., "Provider will be paid [AMOUNT], payable per the terms of the Master Agreement."]

5. [OPTIONAL] CHANGE PROCESS
(Include this section only if you want to spell out how changes to this specific SOW are handled.) Any change to the deliverables, timeline, or fees above requires a signed Change Order referencing this SOW.

6. SIGNATURES
By signing below (or electronically consenting), both Client and Provider agree to be bound by the terms of this Statement of Work, as governed by the Master Agreement.

[This is a starting-point draft, not legal advice. This SOW assumes a master agreement is already in place covering general terms like liability and confidentiality — confirm that's the case, and have counsel review for a high-value engagement.]`,
  },
  {
    name: "Purchase Order", genre: "Lifecycle & Amendments", tier: "starter", reviewNeeded: false,
    desc: "A buyer's formal order for goods or services at a stated price and quantity.",
    keywords: "purchase order po buy goods services quantity price",
    body: `PURCHASE ORDER

This document is a buyer's formal order for specific goods or services, at a stated quantity and price — the paper trail that confirms exactly what was ordered and on what terms.

WHEN TO USE THIS: Use this to place and document a specific order for goods or services, especially when you have an ongoing vendor relationship governed by a broader agreement. WHEN NOT TO USE THIS: If there's no existing vendor relationship or master terms in place and this is a one-off, higher-stakes purchase, a full purchase/sale agreement may serve you better than a simple purchase order.

Purchase Order Number: [PO NUMBER]
Date: [DATE]
Buyer: [BUYER NAME]
Seller: [SELLER NAME]

1. ITEMS ORDERED
[DESCRIBE GOODS/SERVICES, QUANTITY, AND UNIT PRICE FOR EACH LINE ITEM].

2. TOTAL PRICE
The total price for this order is [TOTAL AMOUNT], [INCLUSIVE/EXCLUSIVE] of shipping and applicable taxes.

3. DELIVERY
Seller will deliver the items above to [DELIVERY ADDRESS] by [DELIVERY DATE].

4. PAYMENT TERMS
Buyer will pay the total price above [SCHEDULE — e.g., "within 30 days of delivery" or "50% upon order, 50% upon delivery"].

5. GOVERNING TERMS
[CHOOSE ONE: This Purchase Order is governed by the terms of the master agreement titled [MASTER AGREEMENT NAME] dated [DATE] between the Parties. / This Purchase Order, once accepted by Seller, is the complete agreement between the Parties for this order.]

6. [OPTIONAL] CANCELLATION
(Include this section only if you want explicit cancellation terms for this order.) Buyer may cancel this order, without penalty, any time before [CANCELLATION DEADLINE — e.g., "Seller begins work or ships the items"].

7. ACCEPTANCE / SIGNATURES
By signing below (or electronically consenting), Seller accepts this Purchase Order on the terms stated above.

[This is a starting-point draft, not legal advice. If a master agreement already governs this vendor relationship, make sure this Purchase Order's terms don't conflict with it, and have counsel review for a high-value order.]`,
  },

  // ---- Letters ----
  {
    name: "Letter of Intent", genre: "Letters", tier: "starter", reviewNeeded: false,
    desc: "A non-binding outline of the key terms two parties are negotiating before committing to a full agreement.",
    keywords: "letter of intent loi preliminary negotiation deal terms",
    body: `LETTER OF INTENT

This Letter of Intent ("LOI") is entered into as of [DATE] by and between [PARTY A NAME] ("Party A") and [PARTY B NAME] ("Party B") to outline the key terms under discussion for [DESCRIBE PROPOSED TRANSACTION OR RELATIONSHIP].

This document summarizes where negotiations currently stand so both sides can confirm they're aligned before spending time and money on a full agreement. It is not the final contract — a definitive agreement still needs to be drafted, negotiated, and signed.

WHEN TO USE THIS: Use this when you and another party have agreed on the broad shape of a deal and want to put the key terms in writing before drafting a full contract. WHEN NOT TO USE THIS: Don't use this if you intend the terms below to be fully binding right now — use the actual agreement instead, since calling something an "LOI" while treating it as final can create confusion about what you actually agreed to.

1. NON-BINDING EFFECT
Except for Sections [BINDING SECTION NUMBERS, e.g. 2 and 3] below, this LOI is a non-binding statement of current intent only. Neither party is obligated to proceed to a final agreement, and either party may walk away from the proposed transaction at any time before signing a definitive agreement, for any reason.

2. KEY TERMS UNDER DISCUSSION
The parties are discussing a transaction with the following general terms: [DESCRIBE KEY TERMS — e.g., price, scope, timeline, parties' roles]. These terms are a starting point for negotiation and are expected to change before any final agreement is signed.

3. [OPTIONAL] EXCLUSIVITY
(Include this section only if one party wants the other to pause talks with competing counterparties while this LOI is pending.) For [NUMBER] days from the date of this LOI, [PARTY NAME] will not negotiate with any other party regarding [DESCRIBE SUBJECT MATTER].

4. [OPTIONAL] CONFIDENTIALITY
(Include this section only if the parties are sharing sensitive information during negotiations.) Each party agrees to keep the other's non-public information shared during these discussions confidential, and to use it only to evaluate the proposed transaction.

5. TIMELINE
The parties intend to negotiate and sign a definitive agreement by [TARGET DATE], though this date is an expectation, not a binding deadline, unless stated otherwise above.

6. COSTS
Unless otherwise agreed in writing, each party will bear its own costs (including legal and advisory fees) in connection with these discussions, whether or not a final agreement is reached.

7. GOVERNING LAW
This LOI is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.

8. SIGNATURES
By signing below (or electronically consenting), both parties confirm this reflects their current understanding and intent, subject to the non-binding effect described in Section 1.

[This is a starting-point draft, not legal advice. Be explicit about which sections (if any) are binding — vague LOIs are a common source of later disputes — and have counsel review before signing anything tied to a high-value deal.]`,
  },
  {
    name: "Memorandum of Understanding", genre: "Letters", tier: "starter", reviewNeeded: false,
    desc: "A non-binding statement of mutual understanding between two or more parties about how they plan to work together.",
    keywords: "mou memorandum understanding partnership collaboration nonprofit",
    body: `MEMORANDUM OF UNDERSTANDING

This Memorandum of Understanding ("MOU") is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties") to describe their shared understanding of how they intend to work together on [DESCRIBE PURPOSE OR PROJECT].

This document records what the Parties currently agree on regarding roles, expectations, and cooperation. It is meant to guide a working relationship, not to create enforceable legal obligations, unless the Parties specifically say otherwise.

WHEN TO USE THIS: Use this when two or more organizations (or individuals) want to document a cooperative relationship — who does what, how decisions get made, how resources are shared — without creating a binding commercial contract. WHEN NOT TO USE THIS: Don't use this if money is changing hands for specific deliverables, or if you need enforceable obligations — use a services agreement or other binding contract instead.

1. NON-BINDING EFFECT
Except for Section [BINDING SECTION NUMBER, if any] below, this MOU reflects the Parties' current intentions and does not create legally binding obligations. Either Party may end its participation at any time by giving the other Party written notice.

2. PURPOSE
The Parties intend to work together toward: [DESCRIBE SHARED GOAL OR PROJECT].

3. ROLES AND RESPONSIBILITIES
Each Party's intended role is as follows: [PARTY A NAME] will [DESCRIBE]; [PARTY B NAME] will [DESCRIBE].

4. RESOURCES AND CONTRIBUTIONS
Each Party intends to contribute the following toward the shared purpose: [DESCRIBE RESOURCES, STAFF TIME, FUNDING, OR OTHER CONTRIBUTIONS, IF ANY].

5. [OPTIONAL] BINDING COMMITMENTS
(Include this section only if the Parties want specific commitments — such as confidentiality or a funding pledge — to actually be enforceable.) Notwithstanding Section 1, the following commitments ARE binding on the Parties: [DESCRIBE, e.g., confidentiality obligations, a specific funding amount].

6. COMMUNICATION AND REVIEW
The Parties will check in on this MOU's progress [FREQUENCY — e.g., quarterly] and may update it by mutual written agreement.

7. TERM
This MOU begins on [START DATE] and continues until [END DATE / UNTIL EITHER PARTY WITHDRAWS / UNTIL THE PURPOSE IS ACCOMPLISHED].

8. GOVERNING LAW
To the extent any provision of this MOU is found to be binding, it is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both Parties confirm this reflects their shared understanding as of the date above.

[This is a starting-point draft, not legal advice. If you want any part of this relationship to be enforceable, say so explicitly in Section 5 and have counsel review that language before signing.]`,
  },
  {
    name: "Letter of Direction", genre: "Letters", tier: "starter", reviewNeeded: true,
    desc: "A signed instruction directing another party — such as a bank or escrow agent — to take a specific action like releasing funds or transferring an asset.",
    keywords: "letter of direction instruction escrow funds transfer release",
    body: `LETTER OF DIRECTION

This Letter of Direction is issued by [DIRECTING PARTY NAME] ("Directing Party") to [RECIPIENT NAME] ("Recipient") as of [DATE], instructing Recipient to take the action described below.

This is a signed instruction telling someone holding money, property, or authority on your behalf — like an escrow agent, bank, or business partner — exactly what to do with it. It's meant to create a clear, dated record of the instruction, not to replace any account agreement or escrow agreement already in place with the Recipient.

WHEN TO USE THIS: Use this when you need a clear, signed paper trail instructing someone to release funds, transfer an asset, or redirect a payment on your behalf. WHEN NOT TO USE THIS: Don't use this as a substitute for the Recipient's own required forms (many banks and escrow companies require their specific form for security reasons) — check with the Recipient first about what form they'll actually accept.

1. INSTRUCTION
Directing Party instructs Recipient to: [DESCRIBE THE SPECIFIC ACTION — e.g., release $[AMOUNT] from escrow account [NUMBER] to [PAYEE NAME], or transfer [ASSET DESCRIPTION] to [RECIPIENT OF ASSET]].

2. TIMING
Recipient should carry out this instruction [IMMEDIATELY / ON OR AFTER (DATE) / UPON (CONDITION)].

3. [OPTIONAL] CONDITIONS
(Include this section only if the instruction depends on something happening first.) This instruction is effective only if [DESCRIBE CONDITION — e.g., both parties have signed the closing documents].

4. AUTHORITY
Directing Party confirms having full authority to give this instruction regarding the funds, property, or account described above.

5. REVOCATION
This instruction remains in effect until carried out or until Directing Party revokes it in writing. Recipient should not act on a revoked instruction.

6. RELIANCE
Recipient may rely on this Letter of Direction as written and is not responsible for confirming Directing Party's underlying reasons for giving it.

7. GOVERNING LAW
This Letter of Direction is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), Directing Party confirms the instruction above and Recipient's reliance on it.

[This is a starting-point draft, not legal advice. Confirm with the Recipient (bank, escrow company, etc.) that they will accept a letter in this form before relying on it, and have counsel review before using it for a high-value transfer.]`,
  },
  {
    name: "Loan-Out Services Agreement", genre: "Letters", tier: "everyday", reviewNeeded: true,
    desc: "An agreement where a performer or contractor provides services through their own personal-services company rather than as an individual.",
    keywords: "loan-out loanout personal services corporation entertainment talent",
    body: `LOAN-OUT SERVICES AGREEMENT

This Loan-Out Services Agreement is entered into as of [DATE] by and between [LOAN-OUT COMPANY NAME] ("Loan-Out Company"), [LOAN-OUT COMPANY'S] personal-services company for [INDIVIDUAL'S NAME] ("Individual"), and [HIRING PARTY NAME] ("Hiring Party").

This agreement is used when someone performs services (common in entertainment, consulting, or other personal-services work) through their own company instead of being hired directly as an individual. Hiring Party pays the Loan-Out Company, which in turn pays and employs the Individual.

WHEN TO USE THIS: Use this when an individual has formed their own company specifically to provide their personal services, and that company — not the individual directly — is entering into the deal with the Hiring Party. WHEN NOT TO USE THIS: Don't use this if the individual is being hired directly in their own name — use a standard services or employment agreement instead, since loan-out structures carry their own tax and legal considerations.

1. SERVICES
Loan-Out Company will furnish the services of Individual to perform: [DESCRIBE SERVICES — e.g., acting, consulting, creative direction] (the "Services"), on the schedule described in [EXHIBIT / SECTION].

2. WARRANTY OF AUTHORITY
Loan-Out Company warrants that: (a) it has an exclusive agreement with Individual authorizing it to furnish Individual's services as described in this Agreement; (b) Individual is available to perform the Services during the engagement period; and (c) Individual will comply with the terms of this Agreement as if Individual were a direct party to it.

3. COMPENSATION
Hiring Party will pay Loan-Out Company [AMOUNT/RATE AND SCHEDULE] for the Services. Loan-Out Company, not Hiring Party, is responsible for paying Individual and withholding any applicable taxes from that payment.

4. INDEPENDENT CONTRACTOR STATUS
Loan-Out Company is an independent contractor of Hiring Party, not an employee, agent, or partner. Nothing in this Agreement creates an employment relationship between Hiring Party and Individual.

5. [OPTIONAL] EXCLUSIVITY
(Include this section only if Hiring Party needs Individual's services exclusively during the engagement.) During the term of this Agreement, Loan-Out Company will not furnish Individual's services of the type described in Section 1 to any other party without Hiring Party's prior written consent.

6. CREDIT AND APPROVALS
(If applicable) Individual will receive credit as follows: [DESCRIBE CREDIT, IF ANY]. Any approvals Individual is entitled to (e.g., over use of likeness, final cut) are described in [EXHIBIT / SECTION].

7. TERM AND TERMINATION
This Agreement runs from [START DATE] through [END DATE / COMPLETION OF SERVICES], and may be terminated earlier by either party on [NUMBER] days' written notice for [DESCRIBE GROUNDS, e.g., Individual's unavailability or material breach].

8. INDEMNIFICATION
Loan-Out Company will indemnify Hiring Party for any breach of the warranty in Section 2, including any claim that Loan-Out Company lacked authority to furnish Individual's services.

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), Loan-Out Company and Hiring Party agree to be bound by the terms of this Agreement, and Loan-Out Company confirms Individual's agreement to perform the Services as described.

[This is a starting-point draft, not legal advice. Loan-out arrangements carry state-specific tax, labor, and (in entertainment work) guild/union implications — have counsel review before use.]`,
  },
  {
    name: "Demand Letter", genre: "Letters", tier: "everyday", reviewNeeded: true,
    desc: "A formal letter demanding payment or corrective action, with a stated deadline and the consequences of not complying.",
    keywords: "demand letter collection payment owed default notice",
    body: `DEMAND LETTER

NOT LEGAL ADVICE: This is a template for a formal demand, not legal advice about your specific situation. A demand letter is often the step right before a lawsuit or formal dispute — have a licensed attorney in your state review this before you send it, especially for anything beyond a small, straightforward amount.

This letter is from [SENDER NAME] ("Sender") to [RECIPIENT NAME] ("Recipient"), dated [DATE], demanding that Recipient take the action described below.

This is a formal, written demand — not a casual request — meant to put the Recipient on clear notice of what Sender wants, by when, and what may happen if they don't comply. Sending one can be a required or strategically useful step before pursuing a claim further.

WHEN TO USE THIS: Use this when you've already tried to resolve something directly and need a formal, documented demand before considering further action (such as small claims court or hiring a collections agency). WHEN NOT TO USE THIS: Don't use this for your first attempt at resolving a simple misunderstanding — try a direct conversation first — and don't send one over a large or legally complex matter without a lawyer's review, since an inaccurate or overreaching demand letter can hurt your position later.

1. BACKGROUND
[DESCRIBE THE UNDERLYING SITUATION — e.g., the agreement or events giving rise to the demand, dates, and amounts involved, in factual, non-exaggerated terms].

2. DEMAND
Sender demands that Recipient, no later than [DEADLINE DATE]: [DESCRIBE THE SPECIFIC ACTION DEMANDED — e.g., pay $[AMOUNT], return [PROPERTY], or correct (DESCRIBE)].

3. BASIS FOR THE DEMAND
This demand is based on: [DESCRIBE THE AGREEMENT, LAW, OR OBLIGATION THE RECIPIENT IS BELIEVED TO HAVE VIOLATED].

4. [OPTIONAL] SUPPORTING DOCUMENTATION
(Include this section if you're attaching proof.) Copies of [DESCRIBE DOCUMENTS — e.g., the invoice, signed agreement, correspondence] are enclosed in support of this demand.

5. CONSEQUENCES OF NON-COMPLIANCE
If Recipient does not comply by the deadline above, Sender may pursue further action, which may include [DESCRIBE — e.g., filing a claim in small claims court, referring the matter to an attorney, or other lawful remedies available to Sender].

6. RESERVATION OF RIGHTS
Nothing in this letter waives any of Sender's rights or remedies, all of which are expressly reserved.

7. RESPONSE
Please direct any response to this letter to [SENDER CONTACT INFORMATION] by the deadline stated above.

8. SIGNATURE
Sincerely,

[SENDER NAME]
[SENDER TITLE, IF APPLICABLE]

[This is a starting-point draft, not legal advice. Review every factual claim for accuracy before sending — an inaccurate demand letter can undermine your position — and have a licensed attorney in your state review it, especially before demanding a specific dollar amount or legal consequence.]`,
  },
  {
    name: "Cease-and-Desist Letter", genre: "Letters", tier: "everyday", reviewNeeded: true,
    desc: "A formal letter demanding that the recipient stop a specific activity, such as infringement or harassment, with a deadline and stated consequences.",
    keywords: "cease and desist stop infringement harassment violation notice",
    body: `CEASE-AND-DESIST LETTER

NOT LEGAL ADVICE: This is a template for a formal cease-and-desist demand, not legal advice about your specific situation. These letters are often sent right before legal action and can themselves carry legal risk if the underlying claim is wrong — have a licensed attorney in your state review this before you send it.

This letter is from [SENDER NAME] ("Sender") to [RECIPIENT NAME] ("Recipient"), dated [DATE], demanding that Recipient immediately stop the activity described below.

This is a formal written demand that someone stop doing something specific — like using your trademark, copying your content, or violating the terms of an agreement — rather than a casual complaint. It puts the Recipient on clear, dated notice.

WHEN TO USE THIS: Use this when you have a good-faith, factually supportable basis to believe someone is infringing your rights or violating an agreement, and you want to formally demand they stop before pursuing further action. WHEN NOT TO USE THIS: Don't send this over a claim you're not confident is accurate — a baseless cease-and-desist letter can expose the sender to its own liability (for example, for bad-faith claims or, in some areas like trademark/copyright, for "overreach") — get it reviewed first.

1. BACKGROUND
[DESCRIBE THE ACTIVITY AT ISSUE — e.g., the specific use, statements, or conduct Sender objects to, with dates and specifics].

2. BASIS FOR THIS DEMAND
Sender believes this activity violates: [DESCRIBE — e.g., Sender's trademark/copyright rights, a specific agreement between the parties, or applicable law].

3. DEMAND
Sender demands that Recipient immediately cease and desist from: [DESCRIBE THE SPECIFIC ACTIVITY TO STOP], and confirm in writing by [DEADLINE DATE] that Recipient has done so.

4. [OPTIONAL] ADDITIONAL REMEDIAL ACTION
(Include this section if you're asking for more than just stopping — e.g., removing content, returning materials.) In addition to ceasing the activity described above, Sender also demands that Recipient: [DESCRIBE — e.g., remove the infringing content, destroy copies, issue a correction].

5. CONSEQUENCES OF NON-COMPLIANCE
If Recipient does not comply by the deadline above, Sender may pursue further legal action, which may include seeking an injunction, damages, or other remedies available under applicable law.

6. RESERVATION OF RIGHTS
Nothing in this letter waives any of Sender's rights or remedies, all of which are expressly reserved.

7. RESPONSE
Please direct any response to this letter to [SENDER CONTACT INFORMATION] by the deadline stated above.

8. SIGNATURE
Sincerely,

[SENDER NAME]
[SENDER TITLE, IF APPLICABLE]

[This is a starting-point draft, not legal advice. Confirm every factual and legal claim with counsel before sending — cease-and-desist letters sent on a weak or inaccurate basis can create liability for the sender — and have a licensed attorney in your state review it first.]`,
  },

  // ---- Employment (joins the existing HR & Employment genre) ----
  {
    name: "Remote Work Agreement", genre: "HR & Employment", tier: "starter", reviewNeeded: false,
    desc: "Sets expectations for an employee working remotely, including equipment, expenses, availability, and data security.",
    keywords: "remote work from home telecommute equipment expenses availability",
    body: `REMOTE WORK AGREEMENT

This Remote Work Agreement is entered into as of [DATE] by and between [EMPLOYER NAME] ("Employer") and [EMPLOYEE NAME] ("Employee") to set expectations for Employee's remote work arrangement.

This document spells out the practical details of working away from a company office — what equipment is provided, who pays for what, when Employee needs to be reachable, and how to keep company information secure outside the office. It supplements, rather than replaces, Employee's existing offer letter or employment agreement.

WHEN TO USE THIS: Use this when an employee will work remotely some or all of the time and you want clear, written expectations around equipment, expenses, hours, and security. WHEN NOT TO USE THIS: Don't use this as a substitute for an actual employment agreement or offer letter — it only covers the remote-work logistics layered on top of that underlying relationship.

1. WORK LOCATION
Employee will perform work primarily from: [ADDRESS OR "ANY LOCATION EMPLOYEE CHOOSES, SUBJECT TO SECTION 5"]. Employee will notify Employer before changing their primary work location, including moving to a different state or country, since that can affect tax and legal obligations.

2. EQUIPMENT
Employer will provide: [LIST EQUIPMENT — e.g., laptop, monitor, software licenses]. Equipment provided by Employer remains Employer's property and must be returned on request or at the end of employment.

3. EXPENSES
[DESCRIBE WHICH EXPENSES EMPLOYER REIMBURSES — e.g., home internet, a portion of utilities — AND ANY REIMBURSEMENT PROCESS OR DOLLAR LIMIT]. Expenses not listed here are Employee's responsibility unless Employer agrees otherwise in writing.

4. AVAILABILITY AND HOURS
Employee is expected to be reachable and working during: [CORE HOURS OR SCHEDULE EXPECTATIONS], using [PRIMARY COMMUNICATION TOOLS — e.g., email, chat, video calls].

5. [OPTIONAL] WORKING FROM ANOTHER STATE OR COUNTRY
(Include this section only if Employee may work from a different jurisdiction than Employer's main office.) If Employee works from a state or country other than [EMPLOYER'S PRIMARY JURISDICTION], Employee will give Employer advance notice so Employer can address any resulting tax, benefits, or legal registration requirements.

6. DATA SECURITY
Employee will keep company information secure while working remotely, including: using only approved devices and networks for company work, keeping devices locked when unattended, and not storing company data on personal, unsecured devices or accounts, except as approved in writing.

7. PRODUCTIVITY AND PERFORMANCE
Employee remains subject to the same performance standards and expectations that would apply if working from Employer's office, and remote status does not change Employee's at-will status or other terms of employment unless stated otherwise in writing.

8. ENDING THE ARRANGEMENT
Employer may end or modify this remote work arrangement at any time, with [NOTICE PERIOD, IF ANY] notice, requiring Employee to work from a specified location going forward.

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Remote work across state or national lines can trigger tax, payroll, and employment-law obligations in the employee's location — have counsel review before approving out-of-state or international remote work.]`,
  },
  {
    name: "Internship Agreement", genre: "HR & Employment", tier: "everyday", reviewNeeded: true,
    desc: "Sets the terms of a paid or unpaid internship, with a clear flag that unpaid arrangements carry real legal risk and need extra care.",
    keywords: "internship intern unpaid paid student training program",
    body: `INTERNSHIP AGREEMENT

This Internship Agreement is entered into as of [DATE] by and between [COMPANY NAME] ("Company") and [INTERN NAME] ("Intern") to set the terms of Intern's internship with Company.

This document covers what the internship involves, how long it lasts, and whether it's paid or unpaid. If unpaid, it also explains why the relationship is structured as a learning experience rather than a job.

WHEN TO USE THIS: Use this for a defined-term internship, whether paid or unpaid, where the Intern is gaining training or experience. WHEN NOT TO USE THIS: Don't use the unpaid version of this template without legal review first — many jurisdictions apply a specific legal test to decide whether an "intern" is really an employee entitled to wages, and getting it wrong can create real wage-and-hour liability for Company.

1. INTERNSHIP DESCRIPTION
Intern will participate in [DESCRIBE THE INTERNSHIP PROGRAM AND LEARNING OBJECTIVES], under the supervision of [SUPERVISOR NAME/TITLE].

2. TERM
This internship runs from [START DATE] to [END DATE], and may end earlier by either party giving [NOTICE PERIOD, IF ANY].

3. COMPENSATION
[CHOOSE ONE AND COMPLETE:] (a) This is a PAID internship: Intern will be paid [RATE] for hours worked, subject to Company's standard payroll practices and applicable wage laws. (b) This is an UNPAID internship: Intern will receive no wages. Company and Intern confirm the internship is structured primarily for Intern's educational benefit, as described in Section 4, consistent with the legal standard that applies in Company's jurisdiction for treating an internship as unpaid.

4. [OPTIONAL] UNPAID-INTERNSHIP BASIS
(Include and complete this section only if the internship is unpaid — see the warning in Section 3(b) above.) This internship is primarily for Intern's benefit because: [DESCRIBE — e.g., the work closely resembles training Intern would receive in an educational environment, does not displace a paid employee's regular duties, and does not entitle Intern to a job at the end of the internship]. Company has reviewed this structure against the legal test that applies in its jurisdiction before offering this internship unpaid.

5. ACADEMIC CREDIT
(If applicable) Intern [IS / IS NOT] receiving academic credit for this internship through [SCHOOL/PROGRAM NAME].

6. SCHEDULE
Intern's expected schedule is [DESCRIBE HOURS/DAYS], subject to change by mutual agreement.

7. NOT A JOB OFFER
Nothing in this Agreement is a promise or guarantee of future employment with Company.

8. CONFIDENTIALITY
Intern will keep confidential any non-public Company information encountered during the internship, both during and after its term.

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Whether an unpaid internship is legally permissible depends on a jurisdiction-specific test (for example, the U.S. Department of Labor's "primary beneficiary" test, or a state-specific standard) — have counsel confirm an unpaid structure is defensible in your jurisdiction before using Section 3(b)/4, and reconsider paying Intern if there's any doubt.]`,
  },
  {
    name: "Volunteer Agreement", genre: "HR & Employment", tier: "everyday", reviewNeeded: false,
    desc: "Sets expectations for an unpaid volunteer, including a liability waiver and confirmation that no employment relationship is created.",
    keywords: "volunteer nonprofit unpaid waiver liability charity",
    body: `VOLUNTEER AGREEMENT

This Volunteer Agreement is entered into as of [DATE] by and between [ORGANIZATION NAME] ("Organization") and [VOLUNTEER NAME] ("Volunteer") to set the terms of Volunteer's unpaid volunteer work with Organization.

This document confirms Volunteer is donating their time and effort without pay, describes what the role involves, and covers basic liability and safety expectations. It's meant for genuine volunteer work, not as a way to get free labor for what is really a job.

WHEN TO USE THIS: Use this for a genuine volunteer role — commonly at a nonprofit, community group, or event — where the person is donating their time and not expecting pay. WHEN NOT TO USE THIS: Don't use this if the "volunteer" is actually doing the regular, ongoing work of a paid position, especially at a for-profit business — that can create real wage-law exposure, and a paid role or proper internship structure should be used instead.

1. VOLUNTEER ROLE
Volunteer will assist with: [DESCRIBE VOLUNTEER ACTIVITIES], under the direction of [SUPERVISOR/COORDINATOR NAME].

2. NO COMPENSATION; NOT AN EMPLOYEE
Volunteer understands and agrees that: (a) Volunteer will not receive wages, benefits, or other compensation for volunteering; (b) this Agreement does not create an employment relationship; and (c) Volunteer may stop volunteering, and Organization may end Volunteer's role, at any time, for any reason.

3. SCHEDULE
Volunteer's expected time commitment is [DESCRIBE — e.g., hours per week, specific event dates], which may be adjusted by mutual agreement.

4. [OPTIONAL] EXPENSE REIMBURSEMENT
(Include this section only if Organization will reimburse specific out-of-pocket costs.) Organization will reimburse Volunteer for the following pre-approved expenses: [DESCRIBE — e.g., mileage, approved supplies], submitted with receipts within [NUMBER] days.

5. SAFETY AND CONDUCT
Volunteer will follow Organization's safety rules and conduct guidelines, and will promptly report any injury, incident, or safety concern to [CONTACT].

6. ASSUMPTION OF RISK AND RELEASE
Volunteer understands that volunteer activities may carry some risk of injury or loss. To the fullest extent allowed by law, Volunteer releases Organization from liability for ordinary injuries or losses arising from Volunteer's activities, except where caused by Organization's gross negligence or intentional misconduct.

7. CONFIDENTIALITY
Volunteer will keep confidential any non-public information about Organization, its clients, or the people it serves, encountered while volunteering.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Liability-waiver language enforceability varies significantly by state, especially for activities with real physical risk — have counsel review Section 6 before use, particularly for any volunteer work involving physical activity, minors, or vulnerable populations.]`,
  },
  {
    name: "Employee Invention Assignment Agreement", genre: "HR & Employment", tier: "everyday", reviewNeeded: true,
    desc: "Assigns an employee's work-related inventions and IP to the employer, with a carve-out for inventions made entirely on the employee's own time.",
    keywords: "invention assignment ip intellectual property patent employee",
    body: `EMPLOYEE INVENTION ASSIGNMENT AGREEMENT

This Employee Invention Assignment Agreement is entered into as of [DATE] by and between [EMPLOYER NAME] ("Employer") and [EMPLOYEE NAME] ("Employee").

This document says that inventions and other intellectual property Employee creates as part of their job belong to Employer, not Employee personally. It also carves out inventions Employee makes entirely on their own time and without using Employer's resources, which in many states legally remain Employee's own.

WHEN TO USE THIS: Use this when hiring or employing someone whose role may involve creating inventions, designs, software, or other intellectual property you need the company to own. WHEN NOT TO USE THIS: Don't use this to try to claim ownership over everything an employee ever creates — several states legally require the personal-time/no-company-resources carve-out in Section 3, and omitting it (or writing it too narrowly) can make the whole assignment unenforceable in those states.

1. ASSIGNMENT OF INVENTIONS
Employee assigns to Employer all right, title, and interest in any invention, discovery, design, work of authorship, or other intellectual property ("Invention") that Employee creates, alone or with others, during Employee's employment, if the Invention: (a) relates to Employer's actual or reasonably anticipated business, research, or development; (b) results from work Employee performed for Employer; or (c) was created using Employer's equipment, supplies, facilities, or confidential information.

2. DISCLOSURE
Employee will promptly disclose to Employer any Invention covered by Section 1 so Employer can determine its ownership rights.

3. CARVE-OUT FOR INDEPENDENT INVENTIONS
This Agreement does NOT apply to an Invention that Employee develops entirely on their own time, without using any of Employer's equipment, supplies, facilities, or confidential information, UNLESS that Invention either: (a) relates to Employer's business or actual or demonstrably anticipated research or development, or (b) results from work Employee performed for Employer. [STATE-SPECIFIC NOTE: several states, including California (Labor Code Section 2870), legally require this carve-out, and the exact wording of the exceptions in (a)-(b) must match that state's statute to be enforceable — confirm the wording for Employee's state before relying on this section.]

4. ASSISTANCE WITH PROTECTION
At Employer's request and expense, Employee will sign documents and otherwise reasonably assist Employer in obtaining and enforcing patents, copyrights, or other protection for an Invention assigned under Section 1, both during and after employment.

5. [OPTIONAL] PRIOR INVENTIONS
(Include this section only if Employee wants to list inventions they already owned before starting this job, to exclude them from this Agreement.) Employee has listed, in [EXHIBIT A], any invention Employee created before starting employment that Employee wants excluded from this Agreement. If no list is attached, Employee confirms there are no inventions to exclude.

6. NOT AN EMPLOYMENT GUARANTEE
This Agreement does not change Employee's at-will status or guarantee employment for any period.

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. The carve-out in Section 3 is legally required, in specific statutory wording, in several states (e.g., California, Washington, Illinois, Minnesota, Kansas, North Carolina, Delaware) — have counsel confirm and, if needed, adapt that wording for Employee's actual state before use.]`,
  },
  {
    name: "Termination Letter", genre: "HR & Employment", tier: "starter", reviewNeeded: false,
    desc: "A formal letter notifying an employee their employment is ending, covering last day, final pay, benefits, and return of company property.",
    keywords: "termination letter layoff separation last day final pay",
    body: `TERMINATION LETTER

This letter is from [EMPLOYER NAME] ("Company") to [EMPLOYEE NAME] ("Employee"), dated [DATE], notifying Employee that their employment with Company is ending.

This is a formal, written notice confirming the end of someone's employment and the practical details that go with it — last day, final pay, benefits, and returning company property. It's written in a plain, professional tone and does not admit any wrongdoing by either side.

WHEN TO USE THIS: Use this to formally document the end of an employment relationship, whether the departure is voluntary, a layoff, or a for-cause termination. WHEN NOT TO USE THIS: Don't use this alone for a termination that may involve legal risk (such as a potential discrimination, retaliation, or whistleblower claim, or one involving a severance payment in exchange for a release) — have counsel review the letter and consider a separate severance agreement in those situations.

1. NOTICE OF TERMINATION
Employee's employment with Company will end effective [LAST DAY OF EMPLOYMENT] (the "Separation Date").

2. REASON
[CHOOSE ONE OR DESCRIBE BRIEFLY AND FACTUALLY: position elimination/layoff, performance, policy violation, voluntary resignation accepted, end of a fixed term, etc. Keep this factual and professional — avoid characterizations that could be disputed.]

3. FINAL PAY
Employee will receive final pay for all hours worked through the Separation Date, including any accrued and unused [PAID TIME OFF / VACATION, IF REQUIRED IN YOUR STATE], paid on [DATE], consistent with applicable law.

4. BENEFITS
Employee's [HEALTH/OTHER] benefits will end on [DATE]. Employee will separately receive information about any right to continue health coverage at their own cost, and about any other benefit continuation or conversion rights that may apply.

5. RETURN OF COMPANY PROPERTY
Employee must return all Company property — including [LIST: LAPTOP, KEYS, BADGE, DOCUMENTS, ETC.] — no later than the Separation Date or as otherwise instructed by Company.

6. [OPTIONAL] SEVERANCE REFERENCE
(Include this section only if Employee is also being offered severance under a separate agreement.) Company is separately offering Employee severance benefits, described in the enclosed Severance Agreement, which Employee should review before signing anything.

7. ONGOING OBLIGATIONS
Employee remains bound by any confidentiality, non-solicitation, or similar obligations in prior agreements with Company that survive the end of employment.

8. CONTACT
Questions about this letter or the separation process should be directed to [HR CONTACT NAME AND INFORMATION].

9. SIGNATURE
Sincerely,

[SENDER NAME]
[SENDER TITLE]

[This is a starting-point draft, not legal advice. If there is any risk of a legal claim arising from this termination, or if severance is being offered in exchange for a release of claims, have counsel review this letter and any related severance agreement before it's sent.]`,
  },

  // ---- Real Estate (B4 expansion of the existing Real Estate genre) ----
  {
    name: "Lease Amendment", genre: "Real Estate", tier: "starter", reviewNeeded: false,
    desc: "Changes specific terms of an existing residential or commercial lease while everything else stays in force.",
    keywords: "lease amendment modify rent change terms landlord tenant",
    body: `LEASE AMENDMENT

This document changes one or more specific terms of a lease you've already signed — like rent, dates, or who's allowed to live there — without redoing the whole lease. Only the terms you list below change; everything else in the original lease stays exactly as written.

WHEN TO USE THIS: Use this when a landlord and tenant agree to change specific lease terms (rent, end date, occupants, pet policy, etc.) partway through a tenancy. WHEN NOT TO USE THIS: If you're ending the lease early instead of changing it, use a Lease Termination Agreement instead; if you're just converting to month-to-month at the natural end of the term, use a Month-to-Month Conversion Agreement.

This Lease Amendment is entered into as of [DATE] by and between [LANDLORD NAME] ("Landlord") and [TENANT NAME] ("Tenant"), amending the lease for the property at [PROPERTY ADDRESS] dated [ORIGINAL LEASE DATE] (the "Lease").

1. BACKGROUND
Landlord and Tenant entered into the Lease on the date above. The parties now wish to amend certain terms of the Lease as set out below.

2. CHANGES
The following term(s) of the Lease are amended as follows:
[DESCRIBE EACH CHANGE — e.g., "Monthly rent is changed from $[OLD AMOUNT] to $[NEW AMOUNT], effective [DATE]." or "The lease term is extended through [NEW END DATE]."]

3. EFFECT ON REMAINING TERMS
Except as expressly amended by this document, all other terms of the Lease remain in full force and effect.

4. EFFECTIVE DATE
This Amendment takes effect on [EFFECTIVE DATE].

5. [OPTIONAL] ADDITIONAL DEPOSIT OR FEE
(Include this section only if the change requires an added deposit or fee — e.g., an added occupant or pet.) In connection with this Amendment, Tenant will pay Landlord an additional [DEPOSIT/FEE] of $[AMOUNT] by [DATE].

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Amendment, which forms part of the Lease.

[This is a starting-point draft, not legal advice. Some states limit how and when rent or other lease terms can be changed mid-term — confirm your state's rules, and have counsel review before amending a high-value lease.]`,
  },
  {
    name: "Lease Termination Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: false,
    desc: "Lets a landlord and tenant mutually agree to end a lease early, with move-out, deposit, and release terms.",
    keywords: "lease termination early move out deposit landlord tenant",
    body: `LEASE TERMINATION AGREEMENT

This document lets a landlord and tenant agree together to end a lease before its scheduled end date — rather than one side simply breaking it. It covers the move-out date, what happens to the security deposit, and confirms neither side owes the other anything further once it's complete.

WHEN TO USE THIS: Use this when both landlord and tenant agree to end the tenancy early and want the terms (move-out date, deposit handling, any fee) clearly documented. WHEN NOT TO USE THIS: If the tenant is simply converting to month-to-month at the natural end of the lease term, use a Month-to-Month Conversion Agreement instead; if only one side wants to end the lease and the other doesn't agree, this mutual document doesn't apply — follow the Lease's own default/termination provisions instead.

This Lease Termination Agreement is entered into as of [DATE] by and between [LANDLORD NAME] ("Landlord") and [TENANT NAME] ("Tenant"), terminating the lease for the property at [PROPERTY ADDRESS] dated [ORIGINAL LEASE DATE] (the "Lease"), which is currently scheduled to end on [ORIGINAL END DATE].

1. EARLY TERMINATION
The Lease is terminated early by mutual agreement, effective [TERMINATION DATE] (the "Termination Date"), instead of its original end date above.

2. MOVE-OUT
Tenant will fully vacate the property, remove all personal property, and return all keys/access devices to Landlord by the Termination Date.

3. RENT THROUGH TERMINATION DATE
Tenant will pay all rent due through the Termination Date. [CHOOSE ONE: No further rent is owed after the Termination Date. / Tenant will also pay an early-termination fee of $[AMOUNT].]

4. SECURITY DEPOSIT
Landlord will handle Tenant's security deposit per the Lease's terms and applicable law, following a move-out inspection, within the time period required by law.

5. [OPTIONAL] CONDITION OF PROPERTY
(Include this section only if the parties want to document the property's expected condition at move-out, beyond normal wear and tear.) Tenant will leave the property in the following condition: [DESCRIBE — e.g., professionally cleaned, specific repairs completed].

6. MUTUAL RELEASE
Once Tenant has vacated per Section 2 and paid any amount due under Section 3, each party releases the other from further obligations under the Lease, except for obligations (such as deposit handling) that by their nature continue after move-out.

7. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Lease Termination Agreement.

[This is a starting-point draft, not legal advice. Security deposit return timelines and allowed deductions are set by state law — confirm your state's requirements before relying on Section 4, and have counsel review for a high-value lease.]`,
  },
  {
    name: "Month-to-Month Conversion Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: false,
    desc: "Converts a fixed-term lease into a month-to-month tenancy, with updated notice terms going forward.",
    keywords: "month to month conversion tenancy renewal notice lease",
    body: `MONTH-TO-MONTH CONVERSION AGREEMENT

This document turns a lease with a fixed end date into an ongoing month-to-month tenancy — so instead of the lease simply expiring, it continues on a rolling basis until either side gives proper notice to end it.

WHEN TO USE THIS: Use this when a fixed-term lease is ending (or the parties want to end it early) and both landlord and tenant want to continue the tenancy month-to-month instead of signing a brand-new fixed-term lease. WHEN NOT TO USE THIS: If you're renewing for another fixed term (not going month-to-month), use an Extension/Renewal Agreement instead.

This Month-to-Month Conversion Agreement is entered into as of [DATE] by and between [LANDLORD NAME] ("Landlord") and [TENANT NAME] ("Tenant"), converting the lease for the property at [PROPERTY ADDRESS] dated [ORIGINAL LEASE DATE] (the "Lease") to a month-to-month tenancy.

1. CONVERSION
Effective [CONVERSION DATE], the Lease converts from a fixed term to a month-to-month tenancy on the same terms, except as changed below.

2. RENT
Monthly rent remains $[AMOUNT] [OR: changes to $[NEW AMOUNT]], due on the same day of each month as under the Lease.

3. NOTICE TO END TENANCY
Either party may end the month-to-month tenancy by giving the other [NUMBER] days' written notice (or the minimum notice period required by law, if longer).

4. [OPTIONAL] UPDATED TERMS
(Include this section only if any other term is changing as part of this conversion.) The following additional term(s) of the Lease are also updated: [DESCRIBE].

5. CONTINUITY
Except as stated above, the Lease continues to govern the tenancy without interruption.

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Month-to-Month Conversion Agreement.

[This is a starting-point draft, not legal advice. Minimum notice periods for ending a month-to-month tenancy are set by state (and sometimes local) law — confirm the correct period for your property's location before relying on Section 3.]`,
  },
  {
    name: "Sublease Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: true,
    desc: "Lets a tenant rent all or part of their unit to a new occupant, while the original tenant stays responsible to the landlord.",
    keywords: "sublease subtenant sublessor sublessee rent landlord consent",
    body: `SUBLEASE AGREEMENT

This document lets a current tenant (the "sublessor") rent their unit — or part of it — to someone else (the "sublessee") for some or all of the remaining lease term. Unlike an assignment, the original tenant doesn't disappear from the picture: they stay responsible to the landlord for the lease, and simply collect rent from (and answer for) the sublessee in turn.

WHEN TO USE THIS: Use this when a tenant wants to rent out their unit (or a room within it) to someone else for a period of time, while remaining the landlord's tenant of record. WHEN NOT TO USE THIS: If the original tenant is leaving for good and a new tenant is taking over the lease entirely, use a Lease Assignment Agreement instead; and don't use this at all without first checking whether the master lease allows subleasing or requires landlord consent — many leases do.

This Sublease Agreement is entered into as of [DATE] by and between [SUBLESSOR NAME] ("Sublessor") and [SUBLESSEE NAME] ("Sublessee"), regarding the property (or portion of it) at [PROPERTY ADDRESS] (the "Premises"), which Sublessor leases from [LANDLORD NAME] ("Landlord") under a lease dated [ORIGINAL LEASE DATE] (the "Master Lease").

1. LANDLORD CONSENT
[CHOOSE ONE: Landlord's written consent to this sublease is attached as Exhibit A. / Sublessor confirms the Master Lease does not require Landlord's consent to sublease.] Sublessor is responsible for obtaining any consent the Master Lease requires before this Sublease takes effect.

2. PREMISES AND TERM
Sublessee will occupy [THE ENTIRE PREMISES / DESCRIBE THE SPECIFIC PORTION] from [START DATE] through [END DATE], which may not extend beyond the end of the Master Lease.

3. RENT
Sublessee will pay Sublessor $[AMOUNT] per [MONTH/WEEK], due on [DATE], [CHOOSE: which may differ from the rent Sublessor pays Landlord under the Master Lease].

4. SUBLESSOR REMAINS RESPONSIBLE TO LANDLORD
Sublessor remains fully responsible to Landlord under the Master Lease. If Sublessee fails to pay rent or otherwise causes a problem under the Master Lease, Sublessor — not Landlord — must resolve it with Sublessee, without excusing Sublessor's own obligations to Landlord.

5. SUBLESSEE'S OBLIGATIONS
Sublessee agrees to follow all terms of the Master Lease that apply to occupancy of the Premises (such as rules on noise, guests, and property condition), a copy of which Sublessor has provided to Sublessee.

6. [OPTIONAL] SECURITY DEPOSIT
(Include this section only if Sublessee is paying a separate deposit to Sublessor.) Sublessee will pay Sublessor a security deposit of $[AMOUNT], handled on the same terms as a standard residential security deposit under applicable law.

7. END OF SUBLEASE
Sublessee will vacate the Premises by the end date above (or earlier if the Master Lease ends sooner), and return it in the condition required under the Master Lease.

8. SIGNATURES
By signing below (or electronically consenting), Sublessor and Sublessee agree to be bound by the terms of this Sublease Agreement.

[This is a starting-point draft, not legal advice. Whether subleasing is allowed, and what landlord consent is required, depends on the Master Lease and on state/local law — confirm both before signing, and have counsel review before subleasing a high-value tenancy.]`,
  },
  {
    name: "Lease Assignment Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: true,
    desc: "Transfers a tenant's entire lease and tenancy to a new tenant, who fully takes over the original tenant's role.",
    keywords: "lease assignment transfer new tenant landlord consent",
    body: `LEASE ASSIGNMENT AGREEMENT

This document fully transfers a tenant's lease to a new tenant, who takes over as the tenant of record going forward. Unlike a sublease, the original tenant steps out of the relationship entirely (assuming the landlord agrees) instead of staying on the hook.

WHEN TO USE THIS: Use this when the current tenant is leaving for good and wants a new tenant to take over the lease completely, with the landlord's agreement. WHEN NOT TO USE THIS: If the original tenant plans to keep some involvement or come back before the lease ends, use a Sublease Agreement instead — an assignment is meant to be a clean handoff.

This Lease Assignment Agreement is entered into as of [DATE] by and among [ASSIGNOR NAME] ("Assignor," the current tenant), [ASSIGNEE NAME] ("Assignee," the new tenant), and [LANDLORD NAME] ("Landlord"), regarding the property at [PROPERTY ADDRESS] (the "Premises"), leased under a lease dated [ORIGINAL LEASE DATE] (the "Lease") between Assignor and Landlord.

1. ASSIGNMENT
Assignor assigns to Assignee all of Assignor's rights and obligations as tenant under the Lease, effective as of [EFFECTIVE DATE] (the "Effective Date").

2. ASSUMPTION
Assignee accepts the assignment and assumes all of Assignor's obligations under the Lease arising from and after the Effective Date, including rent and compliance with the Lease's terms.

3. LANDLORD CONSENT AND RELEASE OF ASSIGNOR
Landlord consents to this assignment and, effective as of the Effective Date, releases Assignor from further obligations under the Lease arising after that date. Landlord will look solely to Assignee going forward.

4. SECURITY DEPOSIT
[CHOOSE ONE: Assignor's existing security deposit with Landlord transfers to Assignee's credit, and Assignee will reimburse Assignor $[AMOUNT] for it directly. / Assignee will pay Landlord a new security deposit of $[AMOUNT], and Landlord will return Assignor's original deposit per the Lease's standard move-out process.]

5. [OPTIONAL] CONDITION ACKNOWLEDGMENT
(Include this section only if the parties want to document the Premises' condition at the time of assignment.) Assignee acknowledges receiving the Premises in the condition described in [EXHIBIT / ATTACHED CHECKLIST].

6. REMAINING LEASE TERMS
Except for the change in tenant described above, all other terms of the Lease remain unchanged and binding on Assignee.

7. SIGNATURES
By signing below (or electronically consenting), Assignor, Assignee, and Landlord each agree to be bound by the terms of this Lease Assignment Agreement.

[This is a starting-point draft, not legal advice. Most leases require landlord consent to assign, and some state laws add further requirements — confirm both before relying on this document, and have counsel review for a high-value tenancy.]`,
  },
  {
    name: "Option to Purchase Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: true,
    desc: "Gives a tenant or other party the right, but not the obligation, to buy a property on agreed terms within a set period.",
    keywords: "option to purchase lease option real estate right to buy",
    body: `OPTION TO PURCHASE AGREEMENT

This document gives someone — often a current tenant — the right to buy a specific property on agreed terms within a set window of time, without obligating them to actually go through with the purchase. If they don't exercise the option in time, it simply expires.

WHEN TO USE THIS: Use this when a property owner wants to give someone the right (not the obligation) to purchase a property later, at pre-agreed terms — commonly paired with an existing lease (a "lease-option"). WHEN NOT TO USE THIS: If both sides are already committed to the sale happening, use a Property Sale Agreement instead — an option is for when the purchase is still optional on the buyer's side.

This Option to Purchase Agreement is entered into as of [DATE] by and between [OWNER NAME] ("Owner") and [OPTION HOLDER NAME] ("Option Holder"), regarding the property at [PROPERTY ADDRESS] (the "Property").

1. GRANT OF OPTION
In exchange for the option fee described in Section 3, Owner grants Option Holder the exclusive right to purchase the Property on the terms below, exercisable at any time from [START DATE] through [EXPIRATION DATE] (the "Option Period").

2. PURCHASE PRICE AND TERMS
If exercised, the purchase price will be $[AMOUNT], on the following key terms: [DESCRIBE — e.g., financing contingency, closing timeline]. A full purchase agreement will be signed at the time the option is exercised, consistent with the terms stated here.

3. OPTION FEE
Option Holder will pay Owner a non-refundable option fee of $[AMOUNT] upon signing this Agreement, in exchange for Owner holding this option open. [CHOOSE ONE: This fee is separate from the purchase price. / This fee will be credited toward the purchase price if the option is exercised.]

4. [OPTIONAL] RENT CREDIT (LEASE-OPTION)
(Include this section only if this option is paired with a lease and rent payments will count toward the purchase price.) If Option Holder is also leasing the Property from Owner, $[AMOUNT] of each month's rent will be credited toward the purchase price if the option is exercised.

5. EXERCISING THE OPTION
To exercise this option, Option Holder must give Owner written notice before the Option Period ends. If no notice is given in time, this option expires automatically and Option Holder has no further right to purchase under this Agreement.

6. EXPIRATION
If the option is not exercised during the Option Period, this Agreement ends, Owner keeps the option fee described in Section 3, and Owner is free to sell the Property to anyone else.

7. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Option to Purchase Agreement.

[This is a starting-point draft, not legal advice. Option-to-purchase and lease-option arrangements are regulated differently from state to state, and some states treat certain lease-options as installment land contracts with extra required protections — have counsel review before signing.]`,
  },
  {
    name: "Short-Term Rental Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: true,
    desc: "Covers a vacation or short-term stay, with nightly rate, house rules, and check-in/check-out terms.",
    keywords: "short term rental vacation airbnb guest nightly stay",
    body: `SHORT-TERM RENTAL AGREEMENT

This document covers a short stay at a property — a vacation rental, a few nights, or a short booking — rather than an ongoing residential tenancy. It sets the rate, house rules, and check-in/check-out details for the stay.

WHEN TO USE THIS: Use this for a short, defined stay (days or weeks, not an ongoing tenancy) at a property you own or manage. WHEN NOT TO USE THIS: If the guest is actually moving in for an extended period and the stay starts looking like a regular tenancy, use a Residential Lease Agreement instead — some areas treat a long enough "short-term" stay as creating tenant rights regardless of what you call the document.

This Short-Term Rental Agreement is entered into as of [DATE] by and between [HOST NAME] ("Host") and [GUEST NAME] ("Guest"), for a stay at [PROPERTY ADDRESS] (the "Property").

1. STAY DATES
Guest's stay runs from check-in on [CHECK-IN DATE] at [CHECK-IN TIME] through check-out on [CHECK-OUT DATE] at [CHECK-OUT TIME].

2. RATE AND PAYMENT
Guest will pay $[RATE] per night for [NUMBER] nights, totaling $[TOTAL AMOUNT], due [PAYMENT SCHEDULE — e.g., in full at booking].

3. DAMAGE DEPOSIT
(If applicable) Guest will pay a refundable damage deposit of $[AMOUNT], returned within [NUMBER] days after check-out, less any deduction for damage beyond normal wear.

4. OCCUPANCY LIMIT
No more than [NUMBER] guests may stay at the Property, and Guest may not sublet or allow others to stay without Host's prior approval.

5. HOUSE RULES
Guest agrees to follow the house rules provided by Host, which may include [DESCRIBE KEY RULES — e.g., no smoking, quiet hours, pet policy].

6. [OPTIONAL] LOCAL TAXES AND PERMITS
(Include this section only if local occupancy/lodging tax or a permit applies.) This rate [INCLUDES / DOES NOT INCLUDE] applicable local occupancy tax of [RATE/AMOUNT]. Host confirms the Property is permitted/registered for short-term rental use as required by [CITY/COUNTY/STATE], if applicable.

7. CANCELLATION
[DESCRIBE CANCELLATION AND REFUND POLICY — e.g., full refund if canceled more than NUMBER days before check-in].

8. HOST'S RIGHT OF ENTRY AND RULE VIOLATIONS
Host may enter the Property to address an emergency or an urgent rule violation. Host may end the stay early, without refund, for a serious violation of the house rules.

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Short-Term Rental Agreement.

[This is a starting-point draft, not legal advice. Short-term rental regulation (permits, occupancy tax, outright bans in some areas) varies enormously by city and county — confirm your local rules before listing or booking a stay, and have counsel review for a high-value rental.]`,
  },
  {
    name: "Parking / Storage Space Rental Agreement", genre: "Real Estate", tier: "starter", reviewNeeded: false,
    desc: "A simple agreement to rent a parking spot or storage space, on its own or alongside a residential lease.",
    keywords: "parking storage space rental spot unit rent",
    body: `PARKING / STORAGE SPACE RENTAL AGREEMENT

This document covers renting a parking spot or storage space — something simpler than a full residential lease, whether it stands alone or goes alongside one.

WHEN TO USE THIS: Use this for a straightforward rental of a parking spot or storage unit/space, with or without an existing residential lease. WHEN NOT TO USE THIS: If you're renting living space, use a Residential Lease Agreement (or a Lease Addendum if this space is simply an add-on to an existing lease).

This Parking / Storage Space Rental Agreement is entered into as of [DATE] by and between [OWNER/MANAGER NAME] ("Owner") and [RENTER NAME] ("Renter"), for [PARKING SPOT NUMBER / STORAGE UNIT NUMBER] located at [PROPERTY ADDRESS] (the "Space").

1. USE OF SPACE
Renter may use the Space only for [PARKING ONE VEHICLE — DESCRIBE — / STORING PERSONAL PROPERTY, EXCLUDING ANYTHING ILLEGAL, HAZARDOUS, OR PERISHABLE].

2. TERM AND RENT
This rental runs [MONTH-TO-MONTH / FROM (START DATE) TO (END DATE)], at a rate of $[AMOUNT] per month, due on [DAY] of each month.

3. ACCESS
Renter may access the Space during [HOURS/ACCESS TERMS], using [KEY/CODE/FOB PROVIDED].

4. [OPTIONAL] INSURANCE AND LIABILITY FOR STORED ITEMS
(Include this section only for a storage space.) Owner is not responsible for loss or damage to items Renter stores in the Space, except for Owner's own gross negligence or intentional misconduct. Renter is responsible for insuring stored items if desired.

5. ENDING THE RENTAL
Either party may end this rental with [NOTICE PERIOD] written notice. Renter must remove all property from the Space by the end date.

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If this Space is tied to a residential lease, make sure this document doesn't conflict with the lease's own terms, and have counsel review for a high-value arrangement.]`,
  },
  {
    name: "Hunting Lease Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: false,
    desc: "Lets a landowner lease hunting access on their land to a hunter or hunting club for a season, with liability protections.",
    keywords: "hunting lease land access landowner liability season club",
    body: `HUNTING LEASE AGREEMENT

This document lets a landowner lease hunting access on their land to a hunter or hunting club for a set period — covering what's allowed, where, and who's responsible if someone gets hurt.

WHEN TO USE THIS: Use this when a landowner wants to lease hunting rights or access on their property to an individual or group for a season or defined period. WHEN NOT TO USE THIS: If you're leasing the land itself for farming or grazing rather than hunting access, use a Farm and Ranch Lease Agreement instead.

This Hunting Lease Agreement is entered into as of [DATE] by and between [LANDOWNER NAME] ("Landowner") and [HUNTER/CLUB NAME] ("Lessee"), for hunting access on the property at [PROPERTY DESCRIPTION/ADDRESS/ACREAGE] (the "Property").

1. GRANT OF ACCESS
Landowner grants Lessee the right to hunt on the Property from [START DATE] through [END DATE] (the "Lease Period"), limited to [SPECIFY GAME — e.g., deer, turkey, waterfowl] and consistent with all applicable state hunting laws and seasons.

2. PAYMENT
Lessee will pay Landowner $[AMOUNT] for the Lease Period, due [SCHEDULE — e.g., in full before the Lease Period begins].

3. PERMITTED ACTIVITIES AND LIMITS
Lessee may: [DESCRIBE PERMITTED ACTIVITIES — e.g., hunt, access by vehicle on existing roads, build/use a tree stand]. Lessee may NOT: [DESCRIBE PROHIBITED ACTIVITIES — e.g., cut trees, use off-road vehicles off existing roads, bring unauthorized guests].

4. NUMBER OF HUNTERS
No more than [NUMBER] individuals may hunt under this Lease at one time, and Lessee is responsible for the conduct of anyone it brings onto the Property.

5. COMPLIANCE WITH LAW
Lessee is solely responsible for holding any required hunting license and for complying with all state and local hunting laws, season dates, and bag limits.

6. ASSUMPTION OF RISK AND RELEASE
Lessee understands hunting carries inherent risks. To the fullest extent allowed by law, Lessee releases Landowner from liability for injury or loss arising from Lessee's hunting activities on the Property, except for Landowner's gross negligence or intentional misconduct.

7. [OPTIONAL] IMPROVEMENTS
(Include this section only if Lessee wants to add stands, feeders, or similar improvements.) Lessee may install [DESCRIBE IMPROVEMENTS] on the Property, which [REMAIN LESSEE'S PROPERTY TO REMOVE / BECOME LANDOWNER'S PROPERTY] at the end of the Lease Period.

8. TERMINATION FOR VIOLATION
Landowner may terminate this Lease immediately, without refund, if Lessee violates this Agreement or applicable hunting law.

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Hunting Lease Agreement.

[This is a starting-point draft, not legal advice. Liability-waiver enforceability for recreational land use (sometimes aided by a state's recreational-use statute) varies by state — have counsel review Section 6 before relying on it, and confirm current hunting regulations for the Property's location.]`,
  },
  {
    name: "Farm and Ranch Lease Agreement", genre: "Real Estate", tier: "everyday", reviewNeeded: true,
    desc: "Leases agricultural or ranch land for farming or grazing use, covering permitted use, livestock/crops, and maintenance.",
    keywords: "farm ranch lease agricultural grazing land crop livestock",
    body: `FARM AND RANCH LEASE AGREEMENT

This document leases agricultural or ranch land for farming or grazing use — covering what the land can be used for, who maintains what, and any arrangement involving livestock, crops, or water rights.

WHEN TO USE THIS: Use this when leasing land specifically for farming, ranching, or grazing use, rather than for a residence or hunting access. WHEN NOT TO USE THIS: If the lease is really for hunting access rather than agricultural use of the land, use a Hunting Lease Agreement instead.

This Farm and Ranch Lease Agreement is entered into as of [DATE] by and between [LANDOWNER NAME] ("Landowner") and [TENANT NAME] ("Tenant"), for the land at [PROPERTY DESCRIPTION/ACREAGE/ADDRESS] (the "Property").

1. PERMITTED USE
Tenant may use the Property only for: [DESCRIBE — e.g., grazing up to NUMBER head of cattle, growing SPECIFIED CROPS]. Any other use requires Landowner's prior written consent.

2. TERM AND RENT
This Lease runs from [START DATE] to [END DATE], at a rent of $[AMOUNT], payable [SCHEDULE — e.g., annually, or as a share of crop/livestock proceeds — DESCRIBE IF A SHARE ARRANGEMENT].

3. MAINTENANCE AND IMPROVEMENTS
[DESCRIBE WHO MAINTAINS FENCES, ROADS, IRRIGATION, ETC., AND WHETHER TENANT MAY MAKE IMPROVEMENTS AND UNDER WHAT TERMS].

4. [OPTIONAL] WATER RIGHTS
(Include this section only if water rights or irrigation are part of this lease.) Tenant's use of water on the Property is limited to: [DESCRIBE WATER SOURCE, RIGHTS, AND LIMITS], consistent with applicable state water law.

5. LIVESTOCK AND CROP RESPONSIBILITY
Tenant is solely responsible for its own livestock and crops, including their care, any required brands/registrations, and compliance with applicable agricultural law.

6. TAXES AND INSURANCE
[DESCRIBE WHO PAYS PROPERTY TAXES AND CARRIES INSURANCE, AND ANY REQUIRED LIABILITY COVERAGE].

7. CONDITION AT END OF LEASE
Tenant will return the Property in the condition required by this Lease, removing Tenant's livestock, equipment, and (unless otherwise agreed) any crop, by the end date above.

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Farm and Ranch Lease Agreement.

[This is a starting-point draft, not legal advice. Agricultural leases often involve state-specific statutory provisions (water rights, crop-share arrangements, landlord's liens for rent) that vary significantly by state — have counsel review before signing, especially for a multi-year or high-value lease.]`,
  },
  {
    name: "Move-In / Move-Out Checklist", genre: "Real Estate", tier: "starter", reviewNeeded: false,
    desc: "A structured room-by-room checklist documenting a rental unit's condition at move-in and move-out, to support deposit decisions.",
    keywords: "move in move out checklist condition inspection deposit",
    body: `MOVE-IN / MOVE-OUT CHECKLIST

This is a structured checklist — not a narrative contract — for documenting a rental unit's condition at move-in and again at move-out, so both landlord and tenant have a clear, dated record to rely on for security deposit decisions.

WHEN TO USE THIS: Use this at move-in (and again at move-out) to record the unit's condition, item by item, with both parties present if possible. WHEN NOT TO USE THIS: This checklist doesn't replace the lease itself — use it alongside a Residential Lease Agreement, not instead of one.

Property Address: [PROPERTY ADDRESS]      Unit: [UNIT NUMBER, IF ANY]
Landlord: [LANDLORD NAME]      Tenant: [TENANT NAME]
Inspection Type: [ ] MOVE-IN      [ ] MOVE-OUT          Date: [DATE]

1. GENERAL CONDITION — RATE EACH AS GOOD / FAIR / POOR AND NOTE ANY DAMAGE
Walls/Paint: [RATING / NOTES]
Flooring/Carpet: [RATING / NOTES]
Ceilings: [RATING / NOTES]
Windows/Screens: [RATING / NOTES]
Doors/Locks: [RATING / NOTES]

2. KITCHEN
Appliances (list each): [RATING / NOTES]
Cabinets/Counters: [RATING / NOTES]
Sink/Plumbing: [RATING / NOTES]

3. BATHROOM(S)
Toilet: [RATING / NOTES]
Tub/Shower: [RATING / NOTES]
Sink/Plumbing: [RATING / NOTES]

4. BEDROOM(S) / LIVING AREAS
[LIST EACH ROOM]: [RATING / NOTES]

5. UTILITIES AND SYSTEMS
HVAC/Heating/Cooling: [RATING / NOTES]
Smoke/CO Detectors (present and working): [YES/NO / NOTES]
Light Fixtures/Outlets: [RATING / NOTES]

6. [OPTIONAL] EXTERIOR / OUTDOOR AREAS
(Include this section only if the unit has a yard, balcony, garage, or similar.) [DESCRIBE AREA]: [RATING / NOTES]

7. KEYS AND ACCESS DEVICES
Number of keys/fobs provided: [NUMBER] — Number returned at move-out: [NUMBER]

8. PHOTOS
[ ] Photos were taken and are attached/stored separately, dated [DATE].

9. ACKNOWLEDGMENT
By signing below (or electronically consenting), Landlord and Tenant confirm this checklist accurately reflects the unit's condition as of the date above.

Tenant Signature: ______________________      Date: __________
Landlord Signature: ______________________      Date: __________

[This is a starting-point draft, not legal advice. Completing this checklist together, with photos, at both move-in and move-out is one of the best ways to avoid a security deposit dispute — but state law still governs what can actually be deducted from a deposit, so confirm your state's rules.]`,
  },
  {
    name: "Lease Addendum (Pet / Parking / Smoke-Free / Guest)", genre: "Real Estate", tier: "starter", reviewNeeded: false,
    desc: "One flexible addendum covering pet, parking, smoke-free, and extended-guest policies — keep only the module(s) you need.",
    keywords: "lease addendum pet parking smoke free guest policy",
    body: `LEASE ADDENDUM (PET / PARKING / SMOKE-FREE / GUEST)

This is a flexible addendum covering four common lease add-on topics: pets, parking, smoke-free policy, and extended guests. It's built as four separate modules — keep only the ones that actually apply to your lease and delete the rest.

WHEN TO USE THIS: Use this to add one or more of these specific policies to an existing lease, without rewriting the whole lease. WHEN NOT TO USE THIS: If you need to change an unrelated lease term (not one of these four topics), use a Lease Amendment instead.

This Lease Addendum is entered into as of [DATE] by and between [LANDLORD NAME] ("Landlord") and [TENANT NAME] ("Tenant"), and is made part of the lease for the property at [PROPERTY ADDRESS] dated [ORIGINAL LEASE DATE] (the "Lease"). This Addendum includes the module(s) checked below:

[ ] PET POLICY MODULE
[ ] PARKING MODULE
[ ] SMOKE-FREE POLICY MODULE
[ ] EXTENDED-GUEST POLICY MODULE

1. [OPTIONAL] PET POLICY MODULE — keep only the module(s) you need
(Include this module only if pets are being allowed under the Lease.) Tenant may keep the following pet(s) at the property: [DESCRIBE — SPECIES/BREED/NUMBER]. Tenant will pay a pet deposit/fee of $[AMOUNT], and is responsible for any damage the pet(s) cause and for cleaning up after them on the property.

2. [OPTIONAL] PARKING MODULE — keep only the module(s) you need
(Include this module only if a specific parking assignment is being added.) Tenant is assigned parking space(s) [SPACE NUMBER(S)] for [NUMBER] vehicle(s). Vehicles must be registered, operable, and parked only in assigned/designated areas.

3. [OPTIONAL] SMOKE-FREE POLICY MODULE — keep only the module(s) you need
(Include this module only if the property is being designated smoke-free.) Smoking of any kind (including vaping) is prohibited inside the unit and in [COMMON AREAS / WITHIN A SPECIFIED DISTANCE OF ENTRANCES]. Violation may result in [DESCRIBE CONSEQUENCE — e.g., a cleaning fee, lease termination per the Lease's violation terms].

4. [OPTIONAL] EXTENDED-GUEST POLICY MODULE — keep only the module(s) you need
(Include this module only if extended guest stays are being addressed.) A guest staying more than [NUMBER] consecutive days, or more than [NUMBER] days total in a [MONTH/YEAR], must be approved by Landlord in advance and may require [AN APPLICATION / AN ADDED OCCUPANT FEE / A LEASE AMENDMENT ADDING THEM AS A TENANT].

5. EFFECT ON LEASE
Except for the module(s) checked and completed above, all other terms of the Lease remain unchanged and in full force.

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the module(s) of this Addendum that are checked and completed above, which form part of the Lease.

[This is a starting-point draft, not legal advice. Delete any module you don't need before using this document. Pet, smoking, and guest policies can interact with fair housing, disability (service/support animal), and local law — have counsel review before relying on this Addendum, especially for the Pet Policy Module.]`,
  },

  // ---- Construction (B4 expansion of the existing Construction & Trades genre) ----
  {
    name: "Conditional Waiver and Release on Progress Payment", genre: "Construction & Trades", tier: "everyday", reviewNeeded: true,
    desc: "Waives lien rights for a specific progress payment, but only once that payment actually clears.",
    keywords: "conditional lien waiver progress payment release construction",
    body: `CONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT

This document waives a contractor, subcontractor, or supplier's lien rights for a specific progress payment — but only once that payment actually clears. If the payment doesn't clear, this waiver has no effect.

WHEN TO USE THIS: Use this when you're being paid for a progress payment (not the final one) and want to give the paying party a waiver they can rely on, while protecting yourself in case the check bounces or the payment is reversed. WHEN NOT TO USE THIS: If you've already confirmed the payment cleared and want to give an immediate, no-strings waiver, use the Unconditional Waiver and Release on Progress Payment instead. If this is the project's final payment, use the final-payment version of this waiver instead.

This Conditional Waiver and Release is given as of [DATE] by [CLAIMANT NAME] ("Claimant") in connection with the project at [PROJECT ADDRESS] (the "Project"), regarding a progress payment from [PAYING PARTY NAME] ("Paying Party").

1. PAYMENT COVERED
This waiver applies only to the progress payment in the amount of $[AMOUNT], covering work and/or materials furnished through [THROUGH DATE] (the "Payment").

2. CONDITIONAL RELEASE
Upon Claimant's actual receipt of payment in full for the Payment described above, Claimant releases any mechanic's lien, stop notice, or bond claim rights against the Project to the extent of the Payment only. If the Payment is not actually received — for example, if a check is returned unpaid — this release has no effect and Claimant's rights are fully preserved.

3. NOT A FULL RELEASE
This waiver does NOT release Claimant's rights for: (a) retention being withheld from this Payment, if any; (b) extras, change orders, or other amounts not yet billed; or (c) any future payment, including the final payment.

4. [OPTIONAL] TEXAS/ARKANSAS STATUTORY FORM NOTE
(Include this section as a reminder when the Project is in a state with its own required lien waiver wording.) Texas law (Property Code Chapter 53) prescribes specific statutory language for a valid conditional waiver and release in some circumstances; Arkansas does not mandate an identical statutory form but has its own lien-notice and lien-filing deadlines. Confirm which applies to the Project's location before relying on this document as written.

5. SIGNATURES
By signing below (or electronically consenting), Claimant confirms this Conditional Waiver and Release is accurate and given voluntarily.

[This is a starting-point draft, not legal advice. Several states — Texas most notably — require lien waivers to use specific statutory wording to be valid; using the wrong form can make a waiver ineffective or, worse, leave you without the lien protection you thought you had. Confirm the Project's state requirements and have counsel review before relying on this document for a high-value payment.]`,
  },
  {
    name: "Unconditional Waiver and Release on Progress Payment", genre: "Construction & Trades", tier: "everyday", reviewNeeded: true,
    desc: "Immediately waives lien rights for a specific progress payment already confirmed received — no payment-clearing condition attached.",
    keywords: "unconditional lien waiver progress payment release construction",
    body: `UNCONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT

This document immediately waives a contractor, subcontractor, or supplier's lien rights for a specific progress payment — with no condition attached. Because it takes effect right away, it should only be signed once the payment has actually been received and confirmed (for example, a check that has cleared, not one still in transit).

WHEN TO USE THIS: Use this only after you've actually confirmed the progress payment cleared, when the paying party needs an unconditional waiver on file. WHEN NOT TO USE THIS: If the payment hasn't cleared yet, use the Conditional Waiver and Release on Progress Payment instead — signing this one before payment clears gives up your lien rights for that amount even if the payment later fails.

This Unconditional Waiver and Release is given as of [DATE] by [CLAIMANT NAME] ("Claimant") in connection with the project at [PROJECT ADDRESS] (the "Project"), regarding a progress payment from [PAYING PARTY NAME] ("Paying Party").

1. PAYMENT COVERED
Claimant confirms having actually received payment in full in the amount of $[AMOUNT], covering work and/or materials furnished through [THROUGH DATE] (the "Payment").

2. UNCONDITIONAL RELEASE
Claimant unconditionally and immediately releases any mechanic's lien, stop notice, or bond claim rights against the Project to the extent of the Payment described above, effective upon signing — regardless of any later issue with how the Payment was made.

3. NOT A FULL RELEASE
This waiver does NOT release Claimant's rights for: (a) retention being withheld from this Payment, if any; (b) extras, change orders, or other amounts not yet billed; or (c) any future payment, including the final payment.

4. [OPTIONAL] TEXAS/ARKANSAS STATUTORY FORM NOTE
(Include this section as a reminder when the Project is in a state with its own required lien waiver wording.) Texas law (Property Code Chapter 53) prescribes specific statutory language for a valid unconditional waiver and release in some circumstances; Arkansas does not mandate an identical statutory form but has its own lien-notice and lien-filing deadlines. Confirm which applies to the Project's location before relying on this document as written.

5. SIGNATURES
By signing below (or electronically consenting), Claimant confirms having actually received the Payment described above and that this Unconditional Waiver and Release is given voluntarily.

[This is a starting-point draft, not legal advice. An unconditional waiver gives up your lien rights immediately, with no safety net if payment fails — never sign one before confirming the payment actually cleared. Several states, especially Texas, also require specific statutory wording for a valid waiver — confirm the Project's state requirements and have counsel review before relying on this document.]`,
  },
  {
    name: "Conditional Waiver and Release on Final Payment", genre: "Construction & Trades", tier: "everyday", reviewNeeded: true,
    desc: "Waives all remaining lien rights on a project in exchange for final payment, but only once that final payment actually clears.",
    keywords: "conditional lien waiver final payment release construction",
    body: `CONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT

This document waives a contractor, subcontractor, or supplier's remaining lien rights on a project in exchange for the final payment that closes it out — but only once that final payment actually clears. If it doesn't clear, this waiver has no effect.

WHEN TO USE THIS: Use this when you're receiving the last payment on a project and want to give the paying party a waiver they can rely on, while protecting yourself in case that final check bounces. WHEN NOT TO USE THIS: If you've already confirmed the final payment cleared, use the Unconditional Waiver and Release on Final Payment instead. If this is a progress payment, not the final one, use the progress-payment version instead.

This Conditional Waiver and Release is given as of [DATE] by [CLAIMANT NAME] ("Claimant") in connection with the project at [PROJECT ADDRESS] (the "Project"), regarding the final payment from [PAYING PARTY NAME] ("Paying Party").

1. PAYMENT COVERED
This waiver applies to the final payment in the amount of $[AMOUNT], which represents full and final payment for all work and/or materials Claimant furnished to the Project through [THROUGH DATE] (the "Final Payment").

2. CONDITIONAL RELEASE
Upon Claimant's actual receipt of the Final Payment in full, Claimant releases any and all mechanic's lien, stop notice, or bond claim rights against the Project. If the Final Payment is not actually received — for example, if a check is returned unpaid — this release has no effect and Claimant's rights are fully preserved.

3. [OPTIONAL] CARVE-OUT FOR DISPUTED EXTRAS
(Include this section only if there's a specific unresolved item Claimant does NOT intend to release.) This release does not cover the following disputed or unbilled item(s), which Claimant expressly reserves: [DESCRIBE — e.g., a specific pending change order].

4. [OPTIONAL] TEXAS/ARKANSAS STATUTORY FORM NOTE
(Include this section as a reminder when the Project is in a state with its own required lien waiver wording.) Texas law (Property Code Chapter 53) prescribes specific statutory language for a valid conditional waiver and release on final payment in some circumstances; Arkansas does not mandate an identical statutory form but has its own lien-notice and lien-filing deadlines. Confirm which applies to the Project's location before relying on this document as written.

5. SIGNATURES
By signing below (or electronically consenting), Claimant confirms this Conditional Waiver and Release is accurate and given voluntarily.

[This is a starting-point draft, not legal advice. A final-payment waiver gives up ALL remaining lien rights on the project — make sure every amount you're owed is actually included in the Final Payment (or carved out in Section 3) before signing. Several states, especially Texas, also require specific statutory wording for a valid waiver — confirm the Project's state requirements and have counsel review before relying on this document.]`,
  },
  {
    name: "Unconditional Waiver and Release on Final Payment", genre: "Construction & Trades", tier: "everyday", reviewNeeded: true,
    desc: "Immediately and permanently waives all remaining lien rights on a project, for use only after the final payment is confirmed received.",
    keywords: "unconditional lien waiver final payment release construction",
    body: `UNCONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT

This document immediately and permanently waives a contractor, subcontractor, or supplier's remaining lien rights on a project, in exchange for final payment. Because it closes out lien rights on the whole project with no condition attached, it should only be signed after the final payment has actually been received and confirmed.

WHEN TO USE THIS: Use this only after you've actually confirmed the final payment cleared, when the paying party needs an unconditional, final close-out waiver on file. WHEN NOT TO USE THIS: If the final payment hasn't cleared yet, use the Conditional Waiver and Release on Final Payment instead — this document gives up all remaining lien rights on the project immediately, with no recourse if the payment later fails.

This Unconditional Waiver and Release is given as of [DATE] by [CLAIMANT NAME] ("Claimant") in connection with the project at [PROJECT ADDRESS] (the "Project"), regarding the final payment from [PAYING PARTY NAME] ("Paying Party").

1. PAYMENT COVERED
Claimant confirms having actually received the final payment in full, in the amount of $[AMOUNT], representing full and final payment for all work and/or materials Claimant furnished to the Project through [THROUGH DATE] (the "Final Payment").

2. UNCONDITIONAL RELEASE
Claimant unconditionally and immediately releases any and all mechanic's lien, stop notice, or bond claim rights against the Project, effective upon signing — regardless of any later issue with how the Final Payment was made.

3. [OPTIONAL] CARVE-OUT FOR DISPUTED EXTRAS
(Include this section only if there's a specific unresolved item Claimant does NOT intend to release.) This release does not cover the following disputed or unbilled item(s), which Claimant expressly reserves: [DESCRIBE — e.g., a specific pending change order].

4. [OPTIONAL] TEXAS/ARKANSAS STATUTORY FORM NOTE
(Include this section as a reminder when the Project is in a state with its own required lien waiver wording.) Texas law (Property Code Chapter 53) prescribes specific statutory language for a valid unconditional waiver and release on final payment in some circumstances; Arkansas does not mandate an identical statutory form but has its own lien-notice and lien-filing deadlines. Confirm which applies to the Project's location before relying on this document as written.

5. SIGNATURES
By signing below (or electronically consenting), Claimant confirms having actually received the Final Payment described above and that this is Claimant's full and final release of lien rights against the Project.

[This is a starting-point draft, not legal advice. This waiver gives up ALL remaining lien rights on the project, immediately and permanently — never sign it before confirming the final payment actually cleared, and make sure every amount owed is included or carved out first. Several states, especially Texas, also require specific statutory wording for a valid waiver — confirm the Project's state requirements and have counsel review before relying on this document.]`,
  },
  {
    name: "Preliminary Notice (Notice to Owner)", genre: "Construction & Trades", tier: "everyday", reviewNeeded: true,
    desc: "An early notice a contractor, subcontractor, or supplier sends to preserve lien rights on a project.",
    keywords: "preliminary notice notice to owner lien rights construction deadline",
    body: `PRELIMINARY NOTICE (NOTICE TO OWNER)

This document is an early, formal notice that a contractor, subcontractor, or supplier sends to a property owner (and sometimes the general contractor) to preserve lien rights — informing them that the sender is furnishing labor or materials to a project. Sending it is often a required first step to later being able to file a valid lien if you don't get paid.

WHEN TO USE THIS: Use this early — many states require it within a specific, often short, number of days after you first furnish labor or materials to a project. Don't wait until you have a payment problem to send it; by then it may be too late. WHEN NOT TO USE THIS: If you're the general contractor with a direct contract with the owner, some states don't require (or treat differently) a preliminary notice from you — confirm your state's rule for your specific role on the project before assuming this applies to you.

This Preliminary Notice is given as of [DATE] by [SENDER NAME] ("Sender") to [OWNER NAME] ("Owner") [AND, IF APPLICABLE, GENERAL CONTRACTOR NAME], regarding the project at [PROJECT ADDRESS] (the "Project").

1. NOTICE OF FURNISHING
Sender is furnishing or has agreed to furnish the following labor, services, equipment, or materials to the Project: [DESCRIBE SCOPE], under a contract with [NAME OF PARTY SENDER CONTRACTED WITH — e.g., the general contractor].

2. ESTIMATED VALUE
The estimated total value of what Sender is furnishing to the Project is $[AMOUNT], which may change as work progresses.

3. PURPOSE OF THIS NOTICE
This notice is sent to preserve Sender's right to file a mechanic's lien or make a bond claim against the Project if Sender is not paid, as allowed under applicable law. This notice is not a claim that Sender has not been paid, and does not mean a dispute currently exists.

4. [OPTIONAL] FIRST DATE OF FURNISHING
(Include this section if your state's deadline runs from the date you first furnished labor/materials.) Sender first furnished labor or materials to the Project on [DATE], which may be relevant to the deadline for this notice under applicable law.

5. CONTACT FOR FUTURE NOTICES
Future notices regarding this Project and Sender's claim rights should be sent to: [SENDER'S MAILING ADDRESS / CONTACT].

6. SIGNATURES
This is a formal notice rather than a new agreement to sign, but recording acknowledgment of receipt is good practice: by signing below (or electronically consenting), Owner acknowledges receipt of this Preliminary Notice.

[This is a starting-point draft, not legal advice. Preliminary notice deadlines, required recipients, and required content vary significantly by state and are often strictly enforced — missing the deadline can permanently bar your lien rights for a project. Confirm your state's specific requirements (and consider sending by a method that proves delivery) before relying on this document, and have counsel review for a high-value project.]`,
  },
  {
    name: "Notice to Proceed", genre: "Construction & Trades", tier: "starter", reviewNeeded: false,
    desc: "A formal notice authorizing a contractor to begin work, starting the contract and schedule clock.",
    keywords: "notice to proceed start work schedule authorization construction",
    body: `NOTICE TO PROCEED

This document is a formal notice from an owner or general contractor authorizing a contractor to begin work on a project. It officially starts the clock on the contract's schedule and deadlines.

WHEN TO USE THIS: Use this when a construction contract is signed but work shouldn't start until a specific trigger — like permits, financing, or site readiness — is confirmed, and you want a clear, dated record of exactly when the schedule clock started. WHEN NOT TO USE THIS: If your contract already says work starts on a fixed calendar date with no need for a separate authorization, you may not need this document at all.

This Notice to Proceed is given as of [DATE] by [OWNER/GC NAME] ("Issuing Party") to [CONTRACTOR NAME] ("Contractor"), under the contract dated [CONTRACT DATE] for the project at [PROJECT ADDRESS] (the "Project").

1. AUTHORIZATION TO PROCEED
Issuing Party authorizes Contractor to begin work on the Project effective [START DATE] (the "Commencement Date").

2. SCHEDULE
The Commencement Date starts the schedule under the contract. Contractor's substantial completion date is [DATE], or [NUMBER] days from the Commencement Date, as set out in the contract.

3. [OPTIONAL] CONDITIONS SATISFIED
(Include this section if the contract required specific conditions — e.g., permits, financing — to be met before work could start.) Issuing Party confirms the following conditions have been satisfied, clearing the way for work to begin: [DESCRIBE — e.g., permits issued, site access confirmed].

4. NO OTHER CHANGES
This Notice does not change any other term of the contract between the parties.

5. SIGNATURES
This is a formal notice rather than a new agreement to sign, but recording acknowledgment is good practice: by signing below (or electronically consenting), Contractor acknowledges receipt of this Notice to Proceed and confirms the Commencement Date above.

[This is a starting-point draft, not legal advice. Make sure the Commencement Date and schedule here match what the underlying contract actually requires, and have counsel review for a high-value project.]`,
  },
  {
    name: "Punch List", genre: "Construction & Trades", tier: "starter", reviewNeeded: false,
    desc: "A structured checklist of specific items to complete or correct before a construction project is considered finished.",
    keywords: "punch list completion checklist construction defects final",
    body: `PUNCH LIST

This is a structured checklist — not a narrative contract — listing the specific, usually minor, items that still need to be completed or corrected before a construction project is considered fully finished.

WHEN TO USE THIS: Use this near the end of a project to document exactly what's left to do, by whom, and to track when each item is actually completed. WHEN NOT TO USE THIS: This checklist doesn't replace the underlying construction contract — use it alongside a Construction Contract or Subcontractor Agreement, not instead of one.

Project: [PROJECT NAME/ADDRESS]      Date of Walkthrough: [DATE]
Prepared By: [NAME]      Attendees: [NAMES/ROLES]

1. ITEMS BY LOCATION / TRADE

Location/Area: [E.G., "KITCHEN"]
| Item Description | Trade Responsible | Target Date | Completed? (Y/N, Date) |
[DESCRIBE EACH ITEM — e.g., "Touch-up paint on north wall" — Trade: Painting — Target: DATE — Completed: ]
[Repeat rows and location headers as needed for each area/trade.]

2. [OPTIONAL] PHOTOS/DOCUMENTATION
(Include this section if photos are being used to document punch list items.) Photos of each item are attached/stored separately, referenced by item number above.

3. COMPLETION CONFIRMATION
As items are completed, the responsible trade should initial and date the "Completed?" column above. This punch list is considered closed out when all items are marked complete and confirmed by [OWNER/GC NAME].

4. FINAL SIGN-OFF
By signing below (or electronically consenting), the parties confirm all items on this Punch List have been completed to their satisfaction as of the date below, or that any remaining open item is specifically noted as an exception.

Contractor Signature: ______________________      Date: __________
Owner/GC Signature: ______________________      Date: __________

[This is a starting-point draft, not legal advice. A clear, dated punch list with sign-off helps avoid disputes over what "finished" means on a project — but it doesn't by itself resolve warranty obligations or retention release terms, which are governed by the underlying contract and, in some states, specific statutes.]`,
  },
  {
    name: "Certificate of Insurance Request", genre: "Construction & Trades", tier: "starter", reviewNeeded: false,
    desc: "A request asking a contractor, subcontractor, or vendor to provide proof of specified insurance coverage before starting work.",
    keywords: "certificate of insurance coi request coverage subcontractor construction",
    body: `CERTIFICATE OF INSURANCE REQUEST

This document is a request asking another party — commonly a subcontractor or vendor — to provide proof of insurance coverage meeting specific requirements before they start work on a project.

WHEN TO USE THIS: Use this before work begins, to confirm a contractor, subcontractor, or vendor actually carries the insurance coverage your contract (or your own risk management practice) requires. WHEN NOT TO USE THIS: This request doesn't replace the insurance requirements that should already be written into your actual contract with that party — use this alongside those contract terms to collect the proof, not as a substitute for requiring the coverage in the first place.

This Certificate of Insurance Request is sent as of [DATE] by [REQUESTING PARTY NAME] ("Requesting Party") to [RECIPIENT NAME] ("Recipient"), in connection with [PROJECT NAME/DESCRIPTION] (the "Project").

1. REQUIRED COVERAGE
Before starting work on the Project, Recipient must provide a current certificate of insurance showing the following coverage, at these minimum limits: [DESCRIBE — e.g., Commercial General Liability $[AMOUNT] per occurrence, Workers' Compensation as required by law, Auto Liability $[AMOUNT]].

2. ADDITIONAL INSURED STATUS
[CHOOSE ONE: Requesting Party must be named as an additional insured on Recipient's Commercial General Liability policy, as evidenced on the certificate. / No additional insured endorsement is required for this Project.]

3. CERTIFICATE HOLDER AND DELIVERY
The certificate should list [REQUESTING PARTY NAME AND ADDRESS] as certificate holder, and should be delivered to [CONTACT/EMAIL] no later than [DEADLINE — e.g., before work begins].

4. [OPTIONAL] NOTICE OF CANCELLATION
(Include this section if you want advance notice if Recipient's coverage lapses.) Recipient will provide Requesting Party at least [NUMBER] days' notice before any required policy is canceled or materially changed.

5. CONSEQUENCE OF NON-COMPLIANCE
Recipient may not begin work on the Project until a certificate meeting these requirements has been received and accepted by Requesting Party.

6. SIGNATURES
This is a request rather than a new agreement to sign, but recording acknowledgment is good practice: by signing below (or electronically consenting), Recipient acknowledges receipt of these insurance requirements.

[This is a starting-point draft, not legal advice. Insurance requirements and additional-insured language should match what your actual contract and risk tolerance require — have your insurance advisor and counsel review the specific limits and endorsements for a high-value project.]`,
  },

  // ---- Commercial Agreements (new genre, B4) ----
  {
    name: "Unilateral Non-Disclosure Agreement", genre: "Commercial Agreements", tier: "starter", reviewNeeded: false,
    desc: "One-way confidentiality protection when only one party is sharing sensitive information with the other.",
    keywords: "unilateral nda one-way confidentiality disclosure secrecy",
    body: `UNILATERAL NON-DISCLOSURE AGREEMENT

This Agreement is entered into as of [DATE] by and between [DISCLOSING PARTY NAME] ("Disclosing Party") and [RECEIVING PARTY NAME] ("Receiving Party") in connection with [DESCRIBE PURPOSE — e.g., a potential business relationship, a job interview, or a vendor evaluation] (the "Purpose").

This document protects confidential information flowing in one direction only — from Disclosing Party to Receiving Party. Only Receiving Party takes on confidentiality obligations here.

WHEN TO USE THIS: Use this when only one side is sharing sensitive information with the other — for example, a company sharing business plans with a prospective vendor who isn't sharing anything confidential back. WHEN NOT TO USE THIS: If both sides will be sharing confidential information with each other, use Pact's Non-Disclosure Agreement (Mutual) instead — using a one-way NDA when information flows both ways leaves the other party's disclosures unprotected.

1. CONFIDENTIAL INFORMATION
"Confidential Information" means any non-public information Disclosing Party shares, in any form, that is identified as confidential or that a reasonable person would understand to be confidential, including business plans, financials, product designs, and customer or technical information.

2. EXCLUSIONS
Confidential Information does not include information that: (a) is or becomes publicly available through no fault of Receiving Party; (b) was already known to Receiving Party before disclosure; (c) is independently developed without use of Disclosing Party's Confidential Information; or (d) is required to be disclosed by law or court order, provided notice is given where legally permitted.

3. OBLIGATIONS
Receiving Party agrees to: (a) use Disclosing Party's Confidential Information only for the Purpose; (b) not disclose it to any third party without prior written consent, except to employees or advisors who need to know it for the Purpose and are bound by confidentiality obligations at least as strict as these; and (c) protect it with the same degree of care used for its own confidential information, and no less than reasonable care.

4. NO LICENSE
Nothing in this Agreement grants Receiving Party any license or rights to Disclosing Party's Confidential Information beyond what is needed for the Purpose.

5. TERM
This Agreement's confidentiality obligations continue for [NUMBER] years from the date of disclosure of the relevant Confidential Information, even if the Parties' discussions regarding the Purpose end sooner.

6. [OPTIONAL] RETURN OF MATERIALS
(Include this section if Disclosing Party wants materials returned or destroyed when the relationship ends.) Upon written request, Receiving Party will promptly return or destroy all materials containing Disclosing Party's Confidential Information, except for one archival copy retained solely for legal-compliance purposes.

7. REMEDIES
Receiving Party acknowledges that a breach of this Agreement may cause Disclosing Party irreparable harm for which monetary damages alone would be inadequate, entitling Disclosing Party to seek injunctive relief in addition to any other available remedy.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.

9. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Customize the term length and scope of Confidential Information for your situation, and have counsel review before sharing anything high-stakes.]`,
  },
  {
    name: "Non-Solicitation Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: true,
    desc: "Restricts a party from soliciting the other party's employees or customers for a defined period.",
    keywords: "non-solicitation employees customers restrict poach",
    body: `NON-SOLICITATION AGREEMENT

This Agreement is entered into as of [DATE] by and between [PARTY A NAME] and [PARTY B NAME] (together, the "Parties") in connection with [DESCRIBE THE RELATIONSHIP — e.g., an employment relationship ending, a business partnership, or a vendor engagement].

This document restricts one party (or both) from recruiting the other's employees, or soliciting the other's customers, for a set period of time.

WHEN TO USE THIS: Use this when a party — often a departing employee, contractor, or business partner — should be restricted from poaching employees or customers for a defined period after the relationship ends. WHEN NOT TO USE THIS: Don't use this to try to block someone from working in their field entirely — that's a non-compete, a different and more heavily regulated restriction; this document covers soliciting people and customers, not general competition.

1. RESTRICTED PARTY
[RESTRICTED PARTY NAME] ("Restricted Party") agrees to the restrictions in this Agreement for the benefit of [PROTECTED PARTY NAME] ("Protected Party").

2. NON-SOLICITATION OF EMPLOYEES
During the Restricted Period, Restricted Party will not directly or indirectly solicit, recruit, or encourage any employee of Protected Party to leave their employment with Protected Party.

3. [OPTIONAL] NON-SOLICITATION OF CUSTOMERS
(Include this section only if customer solicitation should also be restricted.) During the Restricted Period, Restricted Party will not directly or indirectly solicit any customer or client of Protected Party that Restricted Party had material contact with, for the purpose of diverting that customer's business away from Protected Party.

4. RESTRICTED PERIOD
The "Restricted Period" is [NUMBER] [MONTHS/YEARS] from [THE DATE THIS AGREEMENT IS SIGNED / THE DATE THE UNDERLYING RELATIONSHIP ENDS].

5. EXCEPTIONS
This Agreement does not prevent: (a) general advertising not targeted at Protected Party's employees or customers; or (b) an employee who responds to such general advertising on their own initiative.

6. REMEDIES
A breach of this Agreement may cause Protected Party harm that is difficult to measure in money alone, entitling Protected Party to seek injunctive relief in addition to any other available remedy.

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Non-solicitation enforceability varies significantly by state — some states (including California) heavily restrict or refuse to enforce these restrictions, especially against employees — have counsel confirm this is enforceable in Restricted Party's state before relying on it.]`,
  },
  {
    name: "IP Assignment Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Transfers ownership of specific intellectual property from one party to another, outside an employment context.",
    keywords: "ip assignment intellectual property transfer ownership ip",
    body: `IP ASSIGNMENT AGREEMENT

This Agreement is entered into as of [DATE] by and between [ASSIGNOR NAME] ("Assignor") and [ASSIGNEE NAME] ("Assignee"), under which Assignor assigns ownership of specific intellectual property to Assignee.

This document transfers ownership of described intellectual property — not just a license to use it — from one party to another. It's commonly used when a contractor delivers work product, or when someone contributes pre-existing IP to a company.

WHEN TO USE THIS: Use this when intellectual property needs to change ownership entirely — for example, a contractor assigning rights to deliverables, or a founder assigning personal IP to their new company. WHEN NOT TO USE THIS: If you only need to grant someone the right to use IP without transferring ownership, use a Trademark / Content License Agreement instead; if this is for an employee's work created during employment, use the Employee Invention Assignment Agreement instead.

1. DESCRIPTION OF ASSIGNED IP
Assignor assigns to Assignee all right, title, and interest in: [DESCRIBE THE SPECIFIC INTELLECTUAL PROPERTY — e.g., a named software codebase, a specific design, a patent application], including any related patents, copyrights, trademarks, and trade secrets (the "Assigned IP").

2. ASSIGNMENT
This assignment is effective as of [EFFECTIVE DATE], and transfers Assignor's ownership of the Assigned IP to Assignee worldwide and in perpetuity, to the fullest extent permitted by law.

3. CONSIDERATION
In exchange for this assignment, Assignee will [PAY ASSIGNOR $[AMOUNT] / PROVIDE (DESCRIBE OTHER CONSIDERATION)].

4. ASSIGNOR'S WARRANTIES
Assignor represents that: (a) Assignor owns the Assigned IP free of any conflicting claim or encumbrance; and (b) Assignor has not previously assigned, licensed, or encumbered the Assigned IP in a way that conflicts with this Agreement.

5. ASSISTANCE WITH PROTECTION
At Assignee's request and expense, Assignor will sign documents and otherwise reasonably assist Assignee in registering, perfecting, or enforcing ownership of the Assigned IP.

6. [OPTIONAL] MORAL RIGHTS WAIVER
(Include this section if the Assigned IP includes creative/authorship work where moral rights may apply.) To the extent permitted by law, Assignor waives any moral rights in the Assigned IP that would otherwise restrict Assignee's use, modification, or attribution of it.

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Describe the Assigned IP as specifically as possible — a vague description is a common source of later disputes over what was actually transferred — and have counsel review before assigning high-value IP.]`,
  },
  {
    name: "Work-for-Hire Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: true,
    desc: "Establishes that work created under the agreement is owned by the hiring party from creation, with a backup assignment as a safeguard.",
    keywords: "work for hire wfh copyright ownership contractor deliverables",
    body: `WORK-FOR-HIRE AGREEMENT

This Agreement is entered into as of [DATE] by and between [HIRING PARTY NAME] ("Hiring Party") and [CREATOR NAME] ("Creator"), under which work Creator creates for Hiring Party is treated as a "work made for hire."

This document says that specific work Creator creates under this Agreement belongs to Hiring Party from the moment it's created, as a "work made for hire" under copyright law — with a backup assignment clause in case that legal doctrine doesn't actually apply to the type of work involved.

WHEN TO USE THIS: Use this when Hiring Party needs to own the work Creator produces from the moment it exists, and wants the strongest available ownership structure. WHEN NOT TO USE THIS: The "work made for hire" doctrine only legally applies to specific categories of commissioned work under U.S. copyright law — it doesn't automatically cover everything. Section 2's backup assignment exists precisely because this label alone might not work for every type of deliverable — don't skip it.

1. DELIVERABLES
Creator will create the following for Hiring Party: [DESCRIBE DELIVERABLES] (the "Work").

2. WORK MADE FOR HIRE; BACKUP ASSIGNMENT
The Parties intend the Work to be a "work made for hire" under applicable copyright law, owned by Hiring Party from the moment of creation. To the extent the Work, or any part of it, does not qualify as a work made for hire under applicable law, Creator irrevocably assigns to Hiring Party all right, title, and interest in the Work, effective upon its creation.

3. COMPENSATION
Hiring Party will pay Creator [AMOUNT/RATE AND SCHEDULE] for the Work.

4. CREATOR'S WARRANTIES
Creator represents that the Work is original (except for any pre-existing material disclosed in writing to Hiring Party) and does not infringe any third party's rights.

5. [OPTIONAL] PRE-EXISTING MATERIALS
(Include this section only if Creator is incorporating material Creator already owned before this engagement.) Creator may incorporate the following pre-existing material into the Work: [DESCRIBE]. Creator grants Hiring Party a perpetual, royalty-free license to use that pre-existing material as part of the Work.

6. ASSISTANCE WITH PROTECTION
At Hiring Party's request and expense, Creator will sign documents and otherwise reasonably assist Hiring Party in registering or enforcing ownership of the Work.

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Whether something legally qualifies as a "work made for hire" depends on a specific statutory test (and differs for employees versus independent contractors) — have counsel confirm this structure actually achieves the ownership Hiring Party wants for the Work described here.]`,
  },
  {
    name: "Service Level Agreement (SLA)", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Defines specific performance standards for a service, with remedies or credits if those standards aren't met.",
    keywords: "sla service level agreement uptime response resolution",
    body: `SERVICE LEVEL AGREEMENT (SLA)

This Agreement is entered into as of [DATE] by and between [PROVIDER NAME] ("Provider") and [CUSTOMER NAME] ("Customer"), defining the performance standards Provider commits to for [DESCRIBE SERVICE] (the "Service"), typically alongside a broader services or master agreement.

This document sets specific, measurable performance targets for a service — like uptime or how fast support responds — and what happens if Provider doesn't meet them.

WHEN TO USE THIS: Use this when a service has measurable performance expectations (uptime, response time, resolution time) worth committing to in writing, with consequences if they're missed. WHEN NOT TO USE THIS: If the underlying service relationship itself isn't otherwise documented, pair this with a Master Service Agreement or similar contract — an SLA by itself doesn't cover the whole relationship.

1. SERVICE COVERED
This SLA applies to: [DESCRIBE THE SPECIFIC SERVICE COVERED].

2. PERFORMANCE STANDARDS
Provider commits to the following standards: [DESCRIBE — e.g., "99.9% uptime per calendar month," "initial support response within 4 business hours," "critical issues resolved within 24 hours"].

3. MEASUREMENT
Performance is measured as follows: [DESCRIBE HOW — e.g., automated monitoring tool, support ticket timestamps], measured [MONTHLY/QUARTERLY].

4. REMEDIES FOR MISSED STANDARDS
If Provider fails to meet a standard in Section 2, Customer is entitled to: [DESCRIBE REMEDY — e.g., a service credit of (PERCENTAGE) of that period's fee, per missed standard, up to a maximum of (PERCENTAGE) of the period's total fee].

5. [OPTIONAL] EXCLUSIONS
(Include this section if certain outages/delays shouldn't count against Provider.) The standards above do not apply to downtime or delay caused by: [DESCRIBE — e.g., scheduled maintenance announced in advance, Customer's own systems, a force majeure event].

6. HOW TO CLAIM A REMEDY
Customer must request any credit under Section 4 within [NUMBER] days of the missed standard, by [PROCESS — e.g., submitting a request to support].

7. SOLE REMEDY
Unless the underlying services agreement says otherwise, the remedies in Section 4 are Customer's sole and exclusive remedy for Provider's failure to meet the standards in this SLA.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Make sure these performance standards and remedies match what's actually technically and financially realistic for Provider, and have counsel review before committing to a high-stakes SLA.]`,
  },
  {
    name: "Affiliate / Referral Agreement", genre: "Commercial Agreements", tier: "starter", reviewNeeded: false,
    desc: "One party refers customers or business to another in exchange for a commission on successful referrals.",
    keywords: "affiliate referral commission partner marketing lead",
    body: `AFFILIATE / REFERRAL AGREEMENT

This Agreement is entered into as of [DATE] by and between [COMPANY NAME] ("Company") and [AFFILIATE NAME] ("Affiliate"), under which Affiliate refers customers or business to Company in exchange for a commission.

This document sets up a simple referral relationship: Affiliate sends Company potential customers, and gets paid when those referrals turn into actual business.

WHEN TO USE THIS: Use this for a straightforward referral or affiliate relationship, where someone is paid a commission for successfully referring new customers or business. WHEN NOT TO USE THIS: If Affiliate will be actively selling on Company's behalf (negotiating, closing deals), a Sales Representative Agreement may fit better than a passive referral arrangement.

1. REFERRALS
Affiliate may refer potential customers to Company for [DESCRIBE COMPANY'S PRODUCT/SERVICE].

2. COMMISSION
Company will pay Affiliate a commission of [PERCENTAGE OR FLAT AMOUNT] for each referral that results in [DESCRIBE QUALIFYING EVENT — e.g., a completed sale, a signed contract], paid [SCHEDULE — e.g., monthly, within 30 days of the qualifying event].

3. TRACKING REFERRALS
A referral is credited to Affiliate if: [DESCRIBE HOW REFERRALS ARE TRACKED AND ATTRIBUTED — e.g., a unique referral link/code, or the customer naming Affiliate at sign-up].

4. NO EXCLUSIVITY
Unless stated otherwise, this Agreement is non-exclusive — Company may work with other affiliates, and Affiliate may refer customers to other companies.

5. [OPTIONAL] MARKETING MATERIALS AND BRAND USE
(Include this section if Affiliate will use Company's branding to promote referrals.) Company grants Affiliate a limited, non-exclusive license to use Company's name and logo solely to promote referrals under this Agreement, subject to Company's brand guidelines and Company's right to revoke this license at any time.

6. INDEPENDENT STATUS
Affiliate is an independent party, not an employee, agent, or partner of Company, and is responsible for its own taxes on any commission earned.

7. TERM AND TERMINATION
Either party may terminate this Agreement at any time, with [NOTICE PERIOD, IF ANY] notice. Commissions earned for qualifying referrals before termination remain payable per Section 2.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If Affiliate will make specific claims about Company's product in its marketing, confirm those claims are accurate — Company can be held responsible for a promoted claim that turns out to be false.]`,
  },
  {
    name: "Sales Representative Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Engages an independent sales representative to sell a company's products or services on its behalf, typically for commission.",
    keywords: "sales representative commission independent agent territory",
    body: `SALES REPRESENTATIVE AGREEMENT

This Agreement is entered into as of [DATE] by and between [COMPANY NAME] ("Company") and [SALES REP NAME] ("Representative"), under which Representative sells Company's products or services on Company's behalf.

This document engages an independent sales representative — not an employee — to sell on a company's behalf, usually for a commission, with a defined territory or product scope.

WHEN TO USE THIS: Use this when engaging an independent, commission-based sales representative who will sell your products or services, rather than hiring someone as a sales employee. WHEN NOT TO USE THIS: If the person is really functioning as an employee (set hours, close supervision, using your equipment, no other clients), use an employment agreement instead — mislabeling an employee as an independent sales rep can create real misclassification liability.

1. APPOINTMENT
Company appoints Representative as a non-exclusive sales representative for [PRODUCTS/SERVICES] within [TERRITORY — geographic area or customer segment].

2. COMMISSION
Company will pay Representative a commission of [PERCENTAGE] of [NET SALES PRICE / COLLECTED REVENUE] for each sale Representative generates that Company accepts, paid [SCHEDULE].

3. REPRESENTATIVE'S DUTIES
Representative will use commercially reasonable efforts to promote and sell Company's products/services, and will not make any representation about them beyond what Company authorizes in writing.

4. [OPTIONAL] EXCLUSIVITY
(Include this section only if Representative's territory/product scope is exclusive.) During the term of this Agreement, Company will not appoint another sales representative for [TERRITORY/PRODUCTS], and Representative will not sell competing products in that same scope.

5. ORDERS AND ACCEPTANCE
All orders Representative generates are subject to Company's acceptance; Company may accept or decline any order in its discretion.

6. INDEPENDENT CONTRACTOR STATUS
Representative is an independent contractor, not an employee, agent (beyond the limited authority to solicit orders under this Agreement), or partner of Company, and is responsible for its own taxes, expenses, and insurance.

7. TERM AND TERMINATION
This Agreement runs from [START DATE] and continues until terminated by either party on [NOTICE PERIOD] written notice. Commission on orders accepted before termination remains payable per Section 2.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Some states have specific statutes governing commission payment timing and penalties for independent sales representatives (notably California and several others) — confirm those requirements before relying on Section 2/7, and have counsel review for a high-value territory.]`,
  },
  {
    name: "Reseller Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Lets a reseller buy products or services at wholesale to resell to its own customers under set territory, pricing, and branding terms.",
    keywords: "reseller wholesale distribution resell territory pricing",
    body: `RESELLER AGREEMENT

This Agreement is entered into as of [DATE] by and between [SUPPLIER NAME] ("Supplier") and [RESELLER NAME] ("Reseller"), under which Reseller buys Supplier's products or services at a discount to resell to its own customers.

This document sets up a wholesale-to-resale relationship: Reseller buys from Supplier at a set price or discount, then resells to its own customers, within agreed territory, pricing, and branding rules.

WHEN TO USE THIS: Use this when a business will buy products or services from a supplier specifically to resell them to its own customers, rather than reselling occasionally or acting as a pure sales agent. WHEN NOT TO USE THIS: If the "reseller" never actually takes ownership or risk on the product and is really just referring customers for a commission, an Affiliate/Referral Agreement or Sales Representative Agreement may fit better.

1. APPOINTMENT
Supplier appoints Reseller as a [NON-EXCLUSIVE/EXCLUSIVE] reseller of [PRODUCTS/SERVICES] within [TERRITORY].

2. PRICING
Supplier will sell to Reseller at [PRICE/DISCOUNT STRUCTURE — e.g., "(PERCENTAGE) off Supplier's list price"]. Reseller sets its own resale prices to its customers, subject to [ANY MINIMUM ADVERTISED PRICE POLICY, IF APPLICABLE].

3. ORDERS AND PAYMENT
Reseller will submit orders per [PROCESS], and pay Supplier [PAYMENT TERMS — e.g., net 30 days from invoice].

4. [OPTIONAL] MINIMUM PURCHASE COMMITMENT
(Include this section only if Reseller must buy a minimum amount to keep its status.) Reseller will purchase at least [AMOUNT/QUANTITY] per [PERIOD] to maintain its reseller status under this Agreement.

5. BRANDING AND REPRESENTATIONS
Reseller may use Supplier's trademarks solely to market and sell the products/services under this Agreement, following Supplier's brand guidelines, and will not make any representation about the products/services beyond what Supplier authorizes in writing.

6. WARRANTIES AND SUPPORT
[DESCRIBE WHO HANDLES END-CUSTOMER WARRANTY CLAIMS AND SUPPORT — Supplier, Reseller, or a specified split].

7. TERM AND TERMINATION
This Agreement runs from [START DATE] and continues until terminated by either party on [NOTICE PERIOD] written notice.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Pricing, territory exclusivity, and minimum-purchase terms can raise antitrust and franchise-law issues in some situations — have counsel review before finalizing a high-value or exclusive reseller relationship.]`,
  },
  {
    name: "Consignment Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Lets a consignor provide goods to a consignee to sell on the consignor's behalf, with ownership staying with the consignor until sold.",
    keywords: "consignment consignor consignee goods sell commission",
    body: `CONSIGNMENT AGREEMENT

This Agreement is entered into as of [DATE] by and between [CONSIGNOR NAME] ("Consignor") and [CONSIGNEE NAME] ("Consignee"), under which Consignor provides goods to Consignee to sell on Consignor's behalf.

This document sets up a consignment relationship: Consignor keeps ownership of the goods until they actually sell, and Consignee takes a commission on each sale, rather than buying the goods outright.

WHEN TO USE THIS: Use this when goods are being placed with a seller (a shop, gallery, marketplace, etc.) to sell on the owner's behalf, with the owner keeping title until a sale happens. WHEN NOT TO USE THIS: If Consignee is actually buying the goods outright to resell at its own risk, use a Reseller Agreement instead — consignment specifically means the original owner keeps ownership (and the risk of unsold goods) until a sale occurs.

1. CONSIGNED GOODS
Consignor provides Consignee with the following goods to sell: [DESCRIBE GOODS, QUANTITY, AND AGREED VALUE] (the "Goods"), listed in [EXHIBIT A, IF ATTACHED].

2. OWNERSHIP
Consignor retains ownership of the Goods until sold to a customer. Consignee holds the Goods only as Consignor's agent for the purpose of selling them.

3. SELLING PRICE AND COMMISSION
Consignee will sell the Goods at [PRICE OR PRICING METHOD], and will keep a commission of [PERCENTAGE] of each sale, remitting the remainder to Consignor [SCHEDULE — e.g., monthly].

4. CARE OF GOODS
Consignee will take reasonable care of the Goods while in its possession and is responsible for loss or damage caused by Consignee's negligence. [OPTIONAL: Consignee will maintain insurance covering the Goods while in its possession.]

5. UNSOLD GOODS
Goods not sold within [NUMBER] days may be returned to Consignor at Consignor's request, or [DESCRIBE ALTERNATIVE — e.g., price reduced, donated] by mutual agreement.

6. [OPTIONAL] EXCLUSIVITY
(Include this section only if Consignee is the sole outlet for these Goods.) During this Agreement, Consignor will not place the Goods described in Section 1 with any other seller.

7. ACCOUNTING
Consignee will provide Consignor a written accounting of sales and amounts owed with each remittance under Section 3.

8. TERM AND TERMINATION
Either party may terminate this Agreement with [NOTICE PERIOD] written notice, after which Consignee will return any unsold Goods and account for and remit proceeds of Goods already sold.

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Some states have specific consignment statutes (particularly for art and antiques) that impose extra requirements — confirm whether one applies to your Goods, and have counsel review for high-value items.]`,
  },
  {
    name: "Joint Venture Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: true,
    desc: "Two or more parties combine resources for a specific business purpose, sharing profits, losses, and control as agreed.",
    keywords: "joint venture partnership collaboration profit loss shared",
    body: `JOINT VENTURE AGREEMENT

This Agreement is entered into as of [DATE] by and among [PARTY A NAME], [PARTY B NAME] [AND ANY ADDITIONAL PARTIES] (together, the "Parties"), who agree to combine resources for the specific business purpose described below.

This document lets two or more parties team up for a specific project or business purpose — sharing contributions, profits, losses, and decision-making — without necessarily forming a brand-new, permanent legal entity to do it.

WHEN TO USE THIS: Use this when parties want to collaborate on a specific, often time-limited business purpose, sharing resources, profits, and risk, without committing to a full new company. WHEN NOT TO USE THIS: If the parties intend this to be an ongoing, general business partnership (not tied to one specific purpose), or want the liability protection of a separate legal entity, forming an actual LLC or corporation (see Pact's Business Formation templates) may serve them better than a joint venture agreement alone.

1. PURPOSE
The Parties are forming this joint venture (the "Venture") for the specific purpose of: [DESCRIBE THE SPECIFIC BUSINESS PURPOSE OR PROJECT].

2. CONTRIBUTIONS
Each Party will contribute the following to the Venture: [PARTY A NAME] will contribute [DESCRIBE — e.g., funding, equipment, expertise]; [PARTY B NAME] will contribute [DESCRIBE].

3. PROFITS, LOSSES, AND DISTRIBUTIONS
Profits and losses of the Venture will be shared: [DESCRIBE SPLIT — e.g., percentages for each Party], distributed [SCHEDULE/METHOD].

4. MANAGEMENT AND DECISIONS
[DESCRIBE HOW DECISIONS ARE MADE — e.g., unanimous consent required for decisions over (AMOUNT), majority vote otherwise, or a designated managing Party for day-to-day decisions].

5. [OPTIONAL] SEPARATE ENTITY
(Include this section only if the Parties are forming a separate legal entity to carry out the Venture, rather than operating as this Agreement alone.) The Parties will form [DESCRIBE ENTITY TYPE AND STATE] to carry out the Venture, and this Agreement's terms will be reflected in that entity's governing documents.

6. LIABILITY AMONG THE PARTIES
As between the Parties, each is responsible for losses and liabilities of the Venture in proportion to its share under Section 3, except as a separate entity formed under Section 5 may otherwise limit that exposure to third parties.

7. TERM AND DISSOLUTION
This Venture continues until [THE PURPOSE IN SECTION 1 IS COMPLETED / A STATED END DATE / terminated by mutual written agreement of the Parties], at which point remaining assets and liabilities will be wound up and distributed per Section 3.

8. DISPUTE RESOLUTION
[DESCRIBE HOW DISPUTES AMONG THE PARTIES ARE RESOLVED — e.g., good-faith negotiation, then mediation, then binding arbitration or court].

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), all Parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Depending on how it's structured, a joint venture can create partnership-like liability and fiduciary duties among the Parties under state law, even without forming a separate entity — have counsel review before entering a high-value joint venture, and strongly consider Section 5 if liability protection matters to any Party.]`,
  },
  {
    name: "Trademark / Content License Agreement", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: false,
    desc: "Grants another party the right to use a trademark or content under specified terms, without transferring ownership.",
    keywords: "trademark content license brand usage royalty quality control",
    body: `TRADEMARK / CONTENT LICENSE AGREEMENT

This Agreement is entered into as of [DATE] by and between [LICENSOR NAME] ("Licensor") and [LICENSEE NAME] ("Licensee"), under which Licensor licenses specific trademark or content rights to Licensee.

This document grants someone the right to use a trademark, logo, or piece of content under specific terms — without giving up ownership of it. Licensor stays the owner; Licensee just gets permission to use it as described here.

WHEN TO USE THIS: Use this when you own a trademark or content and want to let someone else use it under defined terms (scope, quality control, royalties if any), while keeping ownership yourself. WHEN NOT TO USE THIS: If you're actually transferring ownership (not just granting a license), use an IP Assignment Agreement instead.

1. LICENSED PROPERTY
Licensor grants Licensee a license to use the following: [DESCRIBE TRADEMARK/LOGO/CONTENT] (the "Licensed Property"), solely for: [DESCRIBE PERMITTED USE — e.g., on a specific product line, on a website, in specific marketing materials].

2. SCOPE OF LICENSE
This license is [EXCLUSIVE/NON-EXCLUSIVE], limited to [TERRITORY], for the term described in Section 6, and does not include the right to sublicense unless stated otherwise: [DESCRIBE IF SUBLICENSING IS ALLOWED].

3. QUALITY CONTROL
(Applies mainly to trademark licenses.) Licensee will use the Licensed Property consistent with Licensor's quality and brand standards, provided in [EXHIBIT/GUIDELINES]. Licensor may review and request corrections to Licensee's use of the Licensed Property to maintain these standards.

4. ROYALTIES
[CHOOSE ONE: This license is royalty-free. / Licensee will pay Licensor a royalty of (PERCENTAGE/AMOUNT) based on (DESCRIBE — e.g., net sales of products bearing the Licensed Property), paid (SCHEDULE).]

5. [OPTIONAL] APPROVAL OF MATERIALS
(Include this section if Licensor wants to approve specific uses before they go live.) Licensee will submit samples of material using the Licensed Property to Licensor for approval before public use, and Licensor will respond within [NUMBER] business days.

6. TERM AND TERMINATION
This license runs from [START DATE] to [END DATE], and may be terminated earlier by Licensor on [NOTICE PERIOD] written notice if Licensee materially breaches this Agreement and does not cure it within [CURE PERIOD].

7. OWNERSHIP
Licensor retains all ownership of the Licensed Property. Nothing in this Agreement transfers any ownership interest to Licensee, and any goodwill from Licensee's use of a licensed trademark benefits Licensor.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. For a trademark license specifically, failing to actually exercise quality control (Section 3) can risk the trademark's validity ("naked licensing") — have counsel review before finalizing a high-value brand license.]`,
  },
  {
    name: "Website/App Terms of Service", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: true,
    desc: "The standard legal terms a business posts for users of its website or app.",
    keywords: "terms of service tos user agreement website app legal",
    body: `WEBSITE/APP TERMS OF SERVICE

These Terms of Service ("Terms") govern [USER's] access to and use of [WEBSITE/APP NAME], operated by [COMPANY NAME] ("Company"). By accessing or using [WEBSITE/APP NAME] (the "Service"), you agree to these Terms.

This document sets the ground rules for anyone using your website or app — what they can and can't do, how accounts and content work, and what happens if something goes wrong.

WHEN TO USE THIS: Use this to post standard legal terms for users of a website or app you operate. WHEN NOT TO USE THIS: This is a general starting template, not a finished policy for every type of service — a service handling payments, user-generated content at scale, or regulated activity (health, finance, children's services) likely needs additional, more specific terms beyond this draft.

1. ACCEPTANCE OF TERMS
By using the Service, you agree to these Terms and to Company's Privacy Policy. If you don't agree, don't use the Service.

2. ACCOUNTS
If the Service requires an account, you're responsible for keeping your login credentials secure and for all activity under your account. Notify Company promptly of any unauthorized use.

3. ACCEPTABLE USE
You agree not to: (a) use the Service for any unlawful purpose; (b) attempt to interfere with or disrupt the Service; (c) reverse-engineer or scrape the Service except as the Service's own features allow; or (d) violate the rights of others, including intellectual property or privacy rights.

4. [OPTIONAL] USER CONTENT
(Include this section only if users can submit content through the Service.) If you submit content through the Service, you grant Company a worldwide, royalty-free license to host, display, and distribute that content as needed to operate the Service. You remain responsible for content you submit and confirm you have the right to submit it.

5. INTELLECTUAL PROPERTY
Company owns the Service and its content (excluding user content, if any), and these Terms don't transfer any of that ownership to you.

6. DISCLAIMER OF WARRANTIES
The Service is provided "as is," without warranties of any kind, to the fullest extent permitted by law.

7. LIMITATION OF LIABILITY
To the fullest extent permitted by law, Company is not liable for indirect, incidental, or consequential damages arising from use of the Service, and Company's total liability for any claim is limited to [AMOUNT YOU PAID COMPANY IN THE PAST (NUMBER) MONTHS, OR A STATED CAP].

8. TERMINATION
Company may suspend or terminate your access to the Service at any time, for any reason, including a violation of these Terms.

9. DISPUTE RESOLUTION
[DESCRIBE — e.g., informal resolution first, then binding arbitration, or litigation in a specified venue] governs disputes arising from these Terms.

10. CHANGES TO THESE TERMS
Company may update these Terms from time to time, and will [DESCRIBE NOTICE METHOD — e.g., post the updated Terms with a new effective date]. Continued use of the Service after an update means you accept the revised Terms.

11. GOVERNING LAW
These Terms are governed by the laws of the State of [STATE], without regard to conflict-of-law principles.

[This is a starting-point draft, not legal advice. Terms of service enforceability — especially arbitration clauses, liability limits, and how terms are presented/accepted — varies by state and country and is a frequently litigated area; have counsel review before publishing, especially if you have users outside the U.S. or handle sensitive data. Note: "terms of service builders" (an interactive, question-based generator) are a separate product feature from this static template and are not what's drafted here.]`,
  },
  {
    name: "Privacy Policy", genre: "Commercial Agreements", tier: "everyday", reviewNeeded: true,
    desc: "The standard disclosure a business posts describing what personal information it collects, how it's used, and users' choices.",
    keywords: "privacy policy data collection personal information gdpr ccpa",
    body: `PRIVACY POLICY

This Privacy Policy describes how [COMPANY NAME] ("Company") collects, uses, and shares personal information through [WEBSITE/APP/SERVICE NAME] (the "Service"), and the choices available to you.

This document discloses, in plain terms, what personal information your website or app collects, what you do with it, and what rights or choices users have about it.

WHEN TO USE THIS: Use this to post a standard privacy disclosure for a website, app, or service that collects personal information. WHEN NOT TO USE THIS: This is a general starting template — a service that collects sensitive categories of data (health, financial, children's data), operates in multiple countries, or is otherwise subject to a specific privacy law (like GDPR, CCPA, or HIPAA) needs a policy tailored to those specific legal requirements, not just this draft as written.

1. INFORMATION WE COLLECT
We may collect: [DESCRIBE — e.g., information you provide directly (name, email, payment details), information collected automatically (device/usage data, cookies), and information from third parties].

2. HOW WE USE INFORMATION
We use the information we collect to: [DESCRIBE — e.g., provide and improve the Service, communicate with you, process payments, comply with legal obligations].

3. HOW WE SHARE INFORMATION
We may share information with: [DESCRIBE — e.g., service providers who help us operate the Service, as required by law, or in connection with a business transfer]. We do not sell personal information [UNLESS DESCRIBE OTHERWISE AND HOW OPT-OUT WORKS].

4. COOKIES AND TRACKING
[DESCRIBE COOKIE/TRACKING TECHNOLOGY USE AND ANY COOKIE CONSENT MECHANISM, IF REQUIRED IN YOUR JURISDICTION].

5. [OPTIONAL] YOUR RIGHTS AND CHOICES
(Include and complete this section with the specific rights that apply under the laws covering your users — e.g., CCPA for California residents, GDPR for EU/UK users.) Depending on where you live, you may have rights to: [DESCRIBE — e.g., access, correct, or delete your personal information; opt out of certain sharing]. To exercise these rights, contact [CONTACT METHOD].

6. DATA SECURITY
We use reasonable measures designed to protect personal information, but no method of transmission or storage is completely secure, and we cannot guarantee absolute security.

7. DATA RETENTION
We retain personal information for as long as needed for the purposes described in this Policy, or as required by law.

8. CHILDREN'S PRIVACY
The Service is not directed to children under [AGE — e.g., 13, or 16 where required], and we do not knowingly collect personal information from them. [ADD YOUR SPECIFIC COMPLIANCE APPROACH IF YOUR SERVICE IS DIRECTED AT CHILDREN.]

9. CHANGES TO THIS POLICY
We may update this Policy from time to time, and will [DESCRIBE NOTICE METHOD — e.g., post the updated Policy with a new effective date].

10. CONTACT US
Questions about this Policy can be directed to [CONTACT EMAIL/ADDRESS].

[This is a starting-point draft, not legal advice. Privacy law varies significantly by jurisdiction (GDPR in the EU/UK, CCPA/CPRA and other state laws in the U.S., and others) and changes often — have counsel review and tailor this Policy to your actual data practices and the jurisdictions your users are in before publishing. Note: "privacy policy builders" (an interactive, question-based generator) are a separate product feature from this static template and are not what's drafted here.]`,
  },

  // ---- Creative / Music (B4 expansion of Music & Entertainment + Creative & Media) ----
  {
    name: "Producer Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: false,
    desc: "Engages a music producer to produce a recording, covering fee, royalty points if any, credit, and delivery of a finished master.",
    keywords: "producer agreement music production royalty points master credit",
    body: `PRODUCER AGREEMENT

This Agreement is entered into as of [DATE] by and between [ARTIST/LABEL NAME] ("Client") and [PRODUCER NAME] ("Producer"), under which Producer will produce a recording for Client.

This document covers a producer's work on a specific recording — what they're paid, whether they get a royalty or just a flat fee, what credit they receive, and what "finished" actually means for delivery purposes.

WHEN TO USE THIS: Use this when engaging a producer to produce one or more specific recordings. WHEN NOT TO USE THIS: If you need someone to mix or master an already-produced recording rather than produce it, use a Mixing and Mastering Agreement instead.

1. SERVICES
Producer will produce the recording(s) titled [TRACK/PROJECT NAME] (the "Recording"), including [DESCRIBE SCOPE — e.g., arrangement, musician direction, recording supervision], and deliver a finished master by [DELIVERY DATE].

2. COMPENSATION
[CHOOSE ONE OR BOTH:] Client will pay Producer a flat production fee of $[AMOUNT], payable [SCHEDULE]. [OPTIONAL: Producer will also receive a royalty ("points") of [PERCENTAGE] of [NET RECEIPTS/ARTIST ROYALTY], as defined and accounted for consistent with Client's standard royalty accounting practices.]

3. CREDIT
Producer will receive credit as "[CREDIT LANGUAGE — e.g., 'Produced by (Producer Name)']" on the Recording and in associated metadata/liner notes, wherever credit is customarily given.

4. OWNERSHIP
Client owns the finished master and all rights in the Recording, including Producer's contributions, subject to the compensation in Section 2. Producer assigns any rights needed to give Client full ownership.

5. [OPTIONAL] REVISIONS
(Include this section if a specific number of revision rounds should be set.) Producer will provide up to [NUMBER] rounds of revisions to the mix/arrangement before delivering the final master. Additional revisions beyond that may be billed separately at [RATE].

6. DELIVERABLES
Producer will deliver the final master in [FORMAT — e.g., WAV, stems if applicable] by the delivery date above.

7. PRODUCER'S WARRANTIES
Producer represents that Producer's contributions to the Recording are original (except for any pre-cleared samples disclosed in writing) and do not infringe any third party's rights.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If any samples, session musicians, or outside writers are involved, make sure their rights are separately cleared — this Agreement only covers Producer's own contribution — and have counsel review before finalizing a high-value production deal.]`,
  },
  {
    name: "Session Musician Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: false,
    desc: "Hires a musician to perform or record on a specific session for a one-time fee, with the recorded performance owned by the hiring party.",
    keywords: "session musician recording fee work for hire performance",
    body: `SESSION MUSICIAN AGREEMENT

This Agreement is entered into as of [DATE] by and between [HIRING PARTY NAME] ("Hiring Party") and [MUSICIAN NAME] ("Musician"), under which Musician will perform or record on a specific session for Hiring Party.

This document covers a one-time session — Musician gets paid a flat fee for their performance, and Hiring Party owns the resulting recording, rather than this being an ongoing collaboration or band membership.

WHEN TO USE THIS: Use this for a specific recording session where a musician is hired to play or record, typically for a flat one-time fee rather than ongoing royalties. WHEN NOT TO USE THIS: If the musician is actually a band member sharing in the group's ongoing work and earnings, use the Band Member / Music Group Partnership Agreement instead.

1. SESSION
Musician will perform/record [DESCRIBE INSTRUMENT/ROLE AND TRACK/PROJECT] on [DATE(S)] at [LOCATION/STUDIO] (the "Session").

2. COMPENSATION
Hiring Party will pay Musician a flat fee of $[AMOUNT] for the Session, payable [SCHEDULE — e.g., upon completion]. This is Musician's full compensation; no royalty is owed unless stated in Section 5.

3. OWNERSHIP
Musician's recorded performance from the Session is a work made for hire, owned entirely by Hiring Party from the moment of recording. To the extent it does not qualify as a work made for hire under applicable law, Musician assigns all rights in the performance to Hiring Party.

4. CREDIT
[CHOOSE ONE: Musician will receive credit as "(CREDIT LANGUAGE)" wherever credit is customarily given. / No specific credit is required, though Hiring Party may credit Musician at its discretion.]

5. [OPTIONAL] ROYALTY OR BACKEND PARTICIPATION
(Include this section only if Musician will receive something beyond the flat session fee.) In addition to the fee above, Musician will receive [DESCRIBE — e.g., a royalty of (PERCENTAGE), or a flat bonus if the Recording is commercially released].

6. UNION/SCALE NOTE
(If applicable) This Session [IS / IS NOT] covered by a union agreement (e.g., AFM). If covered, the applicable union scale and terms apply in addition to, or in place of, conflicting terms above.

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If this Session is covered by a union agreement, that agreement's required terms control — confirm applicable union scale and rules before finalizing payment and ownership terms.]`,
  },
  {
    name: "Artist Management Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: true,
    desc: "Engages a manager to represent and manage an artist's career in exchange for a commission on the artist's earnings.",
    keywords: "artist management manager commission career representation",
    body: `ARTIST MANAGEMENT AGREEMENT

This Agreement is entered into as of [DATE] by and between [ARTIST NAME] ("Artist") and [MANAGER NAME] ("Manager"), under which Manager will represent and manage Artist's career.

This document covers an ongoing management relationship — Manager advises on and helps secure deals, bookings, and opportunities across Artist's career, in exchange for a commission, rather than being paid for one specific job.

WHEN TO USE THIS: Use this for an ongoing career-management relationship where someone represents an artist's overall career in exchange for a percentage of earnings. WHEN NOT TO USE THIS: If you just need someone to book individual shows, use a Booking Agent Agreement instead — that's a narrower, commission-per-booking relationship rather than full career management.

1. APPOINTMENT
Artist appoints Manager as Artist's [EXCLUSIVE/NON-EXCLUSIVE] personal manager for the entertainment industry, worldwide, for the term below.

2. MANAGER'S SERVICES
Manager will advise and assist Artist with career matters, including [DESCRIBE — e.g., reviewing and negotiating deals, career strategy, coordinating with agents/labels/publicists]. Manager is not a licensed talent agent and will not procure employment for Artist in any state where doing so requires a talent agency license, except as Manager is properly licensed to do.

3. COMMISSION
Manager will receive a commission of [PERCENTAGE] of Artist's Gross Earnings from the entertainment industry during the term, defined as [DESCRIBE — e.g., all income from recording, touring, merchandising, and related activities, less specified exclusions].

4. [OPTIONAL] POST-TERM COMMISSION (SUNSET CLAUSE)
(Include this section if Manager should keep earning commission for a period after the relationship ends, on deals made during the term.) After this Agreement ends, Manager will continue to receive commission on deals Manager negotiated or substantially procured during the term, at a declining rate: [DESCRIBE — e.g., full commission for (PERIOD), reduced to (PERCENTAGE) thereafter].

5. TERM
This Agreement runs for [NUMBER] years from the date above, [RENEWAL TERMS, IF ANY].

6. EXPENSES
[DESCRIBE WHICH EXPENSES MANAGER IS REIMBURSED FOR, AND ANY APPROVAL THRESHOLD].

7. ARTIST'S CONTROL
Artist retains final approval over all deals, bookings, and creative decisions; Manager's role is to advise and negotiate, not to bind Artist without Artist's consent.

8. TERMINATION
Either party may terminate this Agreement on [NOTICE PERIOD] written notice, subject to Section 4 if included.

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Several states — notably California and New York — have specific statutes regulating personal managers and talent agents (including what a manager may and may not do without an agency license), and some require manager contracts to meet specific requirements to be enforceable. Have counsel confirm compliance with Artist's state before signing.]`,
  },
  {
    name: "Booking Agent Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: false,
    desc: "Engages an agent to find and negotiate performance bookings for an artist over a period of time, for a commission per booking.",
    keywords: "booking agent commission gigs touring representation",
    body: `BOOKING AGENT AGREEMENT

This Agreement is entered into as of [DATE] by and between [ARTIST NAME] ("Artist") and [AGENT NAME] ("Agent"), under which Agent will seek and negotiate performance bookings for Artist.

This document covers an ongoing booking relationship — Agent works to find and negotiate shows/gigs for Artist over a period of time, earning a commission on each booking, rather than Artist hiring someone just for one show.

WHEN TO USE THIS: Use this when engaging someone to find and negotiate bookings for an artist on an ongoing basis. WHEN NOT TO USE THIS: If you've already got a specific show booked and just need the contract for that one performance between the artist and the venue/promoter, use Pact's existing Live Performance / Booking Agreement instead — that one covers a single show, not an ongoing agent relationship.

1. APPOINTMENT
Artist appoints Agent as Artist's [EXCLUSIVE/NON-EXCLUSIVE] booking agent for live performances within [TERRITORY], for the term below.

2. AGENT'S SERVICES
Agent will seek out and negotiate performance opportunities for Artist, subject to Artist's final approval of each booking's terms.

3. COMMISSION
Agent will receive a commission of [PERCENTAGE] of Artist's gross performance fee for each booking Agent procures, payable [SCHEDULE — e.g., out of the performance fee as it's received].

4. ARTIST'S APPROVAL
No booking is binding on Artist until Artist approves its terms (date, fee, venue, and other key terms).

5. [OPTIONAL] MINIMUM ACTIVITY REQUIREMENT
(Include this section if Agent must meet a minimum booking volume to keep an exclusive appointment.) To maintain exclusivity under Section 1, Agent must procure at least [NUMBER] bookings within [PERIOD]; if not met, Artist may convert this Agreement to non-exclusive or terminate it.

6. EXPENSES
[DESCRIBE WHICH EXPENSES, IF ANY, ARE REIMBURSED AND BY WHOM].

7. TERM AND TERMINATION
This Agreement runs from [START DATE] for [TERM], and either party may terminate it on [NOTICE PERIOD] written notice. Commission remains payable on bookings Agent procured before termination.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Some states require a booking/talent agent to hold a specific license — confirm Agent is properly licensed where required before signing, and have counsel review for a high-value touring relationship.]`,
  },
  {
    name: "Mixing and Mastering Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: false,
    desc: "Hires an audio engineer to mix and/or master a recording, covering fee, included revisions, delivery format, and credit.",
    keywords: "mixing mastering audio engineer recording revisions delivery",
    body: `MIXING AND MASTERING AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [ENGINEER NAME] ("Engineer"), under which Engineer will mix and/or master a specific recording for Client.

This document covers the technical finishing work on an already-recorded track — mixing the individual elements together and/or mastering the final version — rather than the original production or performance.

WHEN TO USE THIS: Use this when hiring someone specifically to mix and/or master a recording that's already been performed/recorded. WHEN NOT TO USE THIS: If the engineer is also producing the recording (arranging, directing the session), use a Producer Agreement instead, which can be combined with this one if needed.

1. SERVICES
Engineer will [MIX / MASTER / MIX AND MASTER] the recording titled [TRACK/PROJECT NAME] (the "Recording"), based on the raw files/stems Client provides.

2. COMPENSATION
Client will pay Engineer $[AMOUNT] [PER TRACK / FOR THE PROJECT], payable [SCHEDULE — e.g., 50% upon starting, 50% upon delivery].

3. REVISIONS
Engineer will provide up to [NUMBER] rounds of revisions per track at no extra charge. Additional revisions beyond that are billed at [RATE].

4. DELIVERY
Engineer will deliver the finished file(s) in [FORMAT — e.g., WAV, specific sample/bit rate] by [DELIVERY DATE].

5. CREDIT
[CHOOSE ONE: Engineer will receive credit as "(CREDIT LANGUAGE)" wherever credit is customarily given. / No specific credit is required.]

6. [OPTIONAL] REFERENCE TRACK
(Include this section if Client is providing a reference track for sonic direction.) Client has provided the reference track [TITLE/ARTIST] to guide the general sonic direction of Engineer's work, which Engineer will use as a stylistic guide rather than a requirement to copy.

7. OWNERSHIP
Client owns the Recording and Engineer's mix/master of it, subject to payment of the fee above. Engineer retains no ownership interest in the finished Recording.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Confirm file format, sample rate, and delivery specs up front to avoid disputes over what counts as "delivered" — and have counsel review for a high-value project.]`,
  },
  {
    name: "Music Work-for-Hire Agreement", genre: "Music & Entertainment", tier: "everyday", reviewNeeded: true,
    desc: "Has a composer, producer, or musician create music as a work made for hire for a client, with the client owning it from creation.",
    keywords: "music work for hire composer jingle score production music",
    body: `MUSIC WORK-FOR-HIRE AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [CREATOR NAME] ("Creator"), under which music Creator creates for Client is treated as a "work made for hire."

This document covers music created specifically for a client's use — like a jingle, score, or production music — where Client needs to own the result from the moment it's created, with a backup assignment in case the work-for-hire label doesn't strictly apply to that type of music.

WHEN TO USE THIS: Use this when Client needs to own music created specifically for its project (an ad, a show, a game) from the moment of creation. WHEN NOT TO USE THIS: If Creator is keeping ownership and just licensing specific uses instead, use a Trademark / Content License Agreement or Music Licensing Agreement instead — this document is for a full ownership transfer, not a license.

1. DELIVERABLES
Creator will create the following music for Client: [DESCRIBE — e.g., a 30-second jingle, a film score, a library of production music tracks] (the "Music").

2. WORK MADE FOR HIRE; BACKUP ASSIGNMENT
The Parties intend the Music to be a "work made for hire" under applicable copyright law, owned by Client from the moment of creation. To the extent the Music does not qualify as a work made for hire under applicable law, Creator irrevocably assigns to Client all right, title, and interest in the Music, effective upon its creation.

3. COMPENSATION
Client will pay Creator [AMOUNT/RATE AND SCHEDULE] for the Music. No further royalty is owed to Creator unless stated in Section 6.

4. CREATOR'S WARRANTIES
Creator represents that the Music is original (except for any pre-cleared samples/elements disclosed in writing) and does not infringe any third party's rights.

5. [OPTIONAL] CREDIT
(Include this section if Creator will receive credit.) Creator will receive credit as "(CREDIT LANGUAGE)" wherever credit is customarily given for this type of use.

6. [OPTIONAL] ADDITIONAL ROYALTY OR BACKEND
(Include this section only if Creator is also entitled to something beyond the flat fee — unusual for a true work-for-hire, but possible by separate agreement.) In addition to the fee above, Creator will receive [DESCRIBE].

7. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Whether a musical work legally qualifies as a "work made for hire" depends on a specific statutory test — have counsel confirm this structure actually gives Client the ownership it expects for the Music described here.]`,
  },
  {
    name: "Commission Artwork Agreement", genre: "Creative & Media", tier: "everyday", reviewNeeded: false,
    desc: "Commissions a visual artist to create a specific piece of artwork, covering fee, revisions, delivery, and usage rights.",
    keywords: "commission artwork artist illustration usage rights portfolio",
    body: `COMMISSION ARTWORK AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [ARTIST NAME] ("Artist"), under which Artist will create a specific piece of artwork for Client.

This document covers a commissioned artwork project — what's being created, what Client gets to do with it, and what (if anything) Artist keeps the right to do with it afterward, like showing it in their own portfolio.

WHEN TO USE THIS: Use this when commissioning a visual artist to create a specific piece or set of artwork. WHEN NOT TO USE THIS: If you need to transfer ownership of existing artwork (not newly commissioned) or a broader body of IP, use an IP Assignment Agreement instead.

1. ARTWORK
Artist will create: [DESCRIBE THE ARTWORK — subject, style, dimensions/format, medium] (the "Artwork"), based on [BRIEF/REFERENCE MATERIALS, IF ANY].

2. COMPENSATION
Client will pay Artist $[AMOUNT], payable [SCHEDULE — e.g., 50% deposit, 50% on delivery].

3. REVISIONS
Artist will provide up to [NUMBER] rounds of revisions within the original brief's scope. Revisions beyond that, or changes outside the original brief, may be billed separately at [RATE].

4. DELIVERY
Artist will deliver the final Artwork in [FORMAT — e.g., digital file, physical piece] by [DELIVERY DATE].

5. USAGE RIGHTS
Upon full payment, Client receives [DESCRIBE SCOPE — e.g., full ownership of the Artwork / an exclusive license to use the Artwork for (DESCRIBE PURPOSE)]. [CHOOSE ONE: Artist assigns all rights in the Artwork to Client. / Artist retains copyright and grants Client a license as described.]

6. [OPTIONAL] ARTIST'S PORTFOLIO RIGHTS
(Include this section if Artist should keep the right to show the work in their own portfolio.) Regardless of the usage rights granted above, Artist retains the right to display the Artwork in Artist's own portfolio and self-promotion, with credit, unless Client specifically objects for confidentiality reasons stated here: [DESCRIBE ANY RESTRICTION].

7. CREDIT
[DESCRIBE WHETHER AND HOW ARTIST IS CREDITED WHEN THE ARTWORK IS USED PUBLICLY.]

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Be specific about exactly what usage rights Client is getting (full ownership vs. a license, and for what uses) — vague usage terms are a common source of disputes — and have counsel review for a high-value commission.]`,
  },
  {
    name: "Web Design Agreement", genre: "Creative & Media", tier: "everyday", reviewNeeded: false,
    desc: "Hires a designer or developer to design and/or build a website, covering scope, revisions, delivery, and post-launch support.",
    keywords: "web design website development build revisions hosting support",
    body: `WEB DESIGN AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [DESIGNER NAME] ("Designer"), under which Designer will design and/or build a website for Client.

This document covers a website project — what's being built, how many rounds of feedback are included, who handles hosting and the domain, and what support (if any) comes after launch.

WHEN TO USE THIS: Use this for a defined website design/build project. WHEN NOT TO USE THIS: If this is an ongoing retainer for continuous website maintenance rather than a defined build project, consider a services agreement with recurring terms instead.

1. SCOPE OF WORK
Designer will design and/or build a website for Client with the following scope: [DESCRIBE — e.g., number of pages, key features, platform/CMS].

2. TIMELINE
Work will begin on [START DATE], with the website delivered/launched by [LAUNCH DATE], subject to Client providing requested content and feedback on time.

3. COMPENSATION
Client will pay Designer $[AMOUNT], payable [SCHEDULE — e.g., 50% deposit, 50% on launch, or milestone-based].

4. REVISIONS
This engagement includes up to [NUMBER] rounds of revisions. Additional revisions, or work outside the original scope, will be billed at [RATE] or require a written change order.

5. HOSTING AND DOMAIN
[DESCRIBE WHO OWNS/PAYS FOR HOSTING AND THE DOMAIN NAME — these should typically be registered in Client's own name/account, not Designer's, so Client isn't locked out later].

6. [OPTIONAL] POST-LAUNCH SUPPORT
(Include this section if support/maintenance after launch is included or available.) For [PERIOD] after launch, Designer will [DESCRIBE SUPPORT INCLUDED — e.g., fix bugs related to the original build at no charge]. Support beyond that period is available at [RATE], or under a separate agreement.

7. OWNERSHIP
Upon full payment, Client owns the final website (excluding any third-party licensed elements, such as stock images or themes, which remain subject to their own licenses). Designer retains ownership of any pre-existing tools, code libraries, or templates used to build it, and may reuse those in future projects.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Make sure hosting and domain accounts are registered in Client's name from the start — recovering access from a designer who disappears or disputes payment can be a real practical problem — and have counsel review for a high-value build.]`,
  },
  {
    name: "Video Production Agreement", genre: "Creative & Media", tier: "everyday", reviewNeeded: false,
    desc: "Hires a videographer or production company to produce a video, covering scope, shoot days, revisions, and usage rights.",
    keywords: "video production videographer shoot editing usage rights",
    body: `VIDEO PRODUCTION AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [PRODUCER NAME] ("Producer"), under which Producer will produce a video for Client.

This document covers a video project from shoot through final delivery — what's being filmed, how many days that takes, how many rounds of edits are included, and what Client can do with the finished video.

WHEN TO USE THIS: Use this for a defined video production project (a commercial, event video, product video, etc.). WHEN NOT TO USE THIS: If this is ongoing content creation rather than one defined production, consider a services agreement with recurring terms, or Pact's Social Media Management Agreement if the video work is specifically for social content.

1. SCOPE OF WORK
Producer will produce a video covering: [DESCRIBE PROJECT — e.g., concept, length, style].

2. SHOOT DAYS AND SCHEDULE
Filming will take place on [NUMBER] day(s), on or around [DATE(S)], at [LOCATION(S)]. The finished video will be delivered by [DELIVERY DATE].

3. COMPENSATION
Client will pay Producer $[AMOUNT], payable [SCHEDULE — e.g., 50% deposit, 50% on delivery].

4. REVISIONS
This engagement includes up to [NUMBER] rounds of edits/revisions. Additional revisions beyond that will be billed at [RATE] or require a written change order.

5. DELIVERY
Producer will deliver the final video in [FORMAT/RESOLUTION], along with [RAW FOOTAGE / PROJECT FILES, IF INCLUDED — state clearly if these are NOT included, since raw footage is often kept by the production company unless specified].

6. USAGE RIGHTS
Upon full payment, Client receives [DESCRIBE SCOPE — e.g., full ownership of the final video / a license to use it for (DESCRIBE PURPOSES, e.g., marketing, social media, broadcast)].

7. [OPTIONAL] TALENT AND LOCATION RELEASES
(Include this section if people or private locations will appear on camera.) Client is responsible for obtaining any required releases from people appearing on camera and permission for any private filming location, unless Producer agrees in writing to handle this.

8. CREDIT
[DESCRIBE WHETHER AND HOW PRODUCER IS CREDITED IN THE FINISHED VIDEO, IF AT ALL.]

9. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

10. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Be clear up front about whether raw footage is included in delivery and exactly what usage rights Client is getting — these are common sources of dispute — and have counsel review for a high-value production, and use Pact's Model Release Agreement for anyone appearing on camera.]`,
  },
  {
    name: "Social Media Management Agreement", genre: "Creative & Media", tier: "everyday", reviewNeeded: false,
    desc: "Engages a person or agency to manage a client's social media accounts for a fee, with the client retaining account ownership.",
    keywords: "social media management posting content strategy agency",
    body: `SOCIAL MEDIA MANAGEMENT AGREEMENT

This Agreement is entered into as of [DATE] by and between [CLIENT NAME] ("Client") and [MANAGER NAME] ("Manager"), under which Manager will manage Client's social media accounts.

This document covers ongoing social media management — posting, engagement, and strategy across specific platforms — while making clear that Client always owns the underlying accounts, even though Manager is operating them.

WHEN TO USE THIS: Use this for an ongoing engagement to manage a client's existing social media presence. WHEN NOT TO USE THIS: If this is a one-time video or content creation project rather than ongoing account management, use a Video Production Agreement, Commission Artwork Agreement, or similar project-based template instead.

1. SCOPE OF SERVICES
Manager will manage Client's accounts on: [LIST PLATFORMS], including [DESCRIBE — e.g., content creation, posting schedule of (FREQUENCY), audience engagement/responses, basic performance reporting].

2. COMPENSATION
Client will pay Manager $[AMOUNT] per [MONTH/PROJECT], payable [SCHEDULE].

3. CONTENT APPROVAL
[CHOOSE ONE: Manager will post content without prior approval, consistent with the brand guidelines Client provides. / Manager will submit content to Client for approval before posting, and Client will respond within (NUMBER) business days.]

4. ACCOUNT OWNERSHIP AND ACCESS
Client owns all social media accounts covered by this Agreement. Manager is granted access solely to perform the services above, and will provide Client all account credentials/access information upon request or at the end of this Agreement. Manager will not create new accounts in Client's name without Client's prior written approval.

5. [OPTIONAL] ADVERTISING SPEND
(Include this section if Manager will also manage paid ad spend on Client's behalf.) Manager may also manage paid advertising on the platforms above, up to a monthly budget of $[AMOUNT] approved in advance by Client, billed [DESCRIBE — e.g., passed through at cost, or with a management fee of (PERCENTAGE)].

6. BRAND GUIDELINES
Manager will follow Client's brand voice and guidelines as provided, and will not post content that is defamatory, infringing, or otherwise likely to expose Client to legal or reputational risk.

7. TERM AND TERMINATION
This Agreement runs [MONTH-TO-MONTH / FOR A FIXED TERM OF (PERIOD)], and either party may terminate it on [NOTICE PERIOD] written notice.

8. GOVERNING LAW
This Agreement is governed by the laws of the State of [STATE].

9. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Make sure Client — not Manager — is the actual registered owner/admin of every account from the start, so Client never loses access to its own accounts if the relationship ends on bad terms, and have counsel review before authorizing any significant ad spend.]`,
  },

  // ---- Personal / Home (B4 expansion of Personal & Family + Automotive & Vehicle) ----
  {
    name: "General Bill of Sale", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "A simple bill of sale for selling personal property that isn't a vehicle, covering price, condition, and ownership transfer.",
    keywords: "bill of sale personal property as-is sell buyer seller",
    body: `GENERAL BILL OF SALE

This Bill of Sale is entered into as of [DATE] by and between [SELLER NAME] ("Seller") and [BUYER NAME] ("Buyer"), for the sale of the item(s) described below.

This document records the sale of personal property — not a vehicle, which has its own Vehicle Bill of Sale — and confirms ownership has transferred from Seller to Buyer for an agreed price.

WHEN TO USE THIS: Use this for a straightforward sale of personal property (furniture, electronics, equipment, collectibles, etc.) between private parties. WHEN NOT TO USE THIS: For a car, boat, or RV, use Pact's Vehicle Bill of Sale or Boat and RV Bill of Sale instead — those cover title/registration details this general form doesn't.

1. ITEM(S) SOLD
Seller sells, and Buyer buys, the following item(s): [DESCRIBE ITEM(S) IN DETAIL — make, model, condition, serial number if applicable].

2. PURCHASE PRICE
Buyer will pay Seller $[AMOUNT], paid [METHOD — e.g., cash, electronic transfer] [AT SIGNING / ON (DATE)].

3. "AS-IS" CONDITION
Seller sells the item(s) "as-is," with no warranty of any kind, except for Seller's confirmation in Section 4 below. Buyer has inspected the item(s) or waives the right to do so before purchase.

4. OWNERSHIP
Seller confirms owning the item(s) free of any lien or competing claim, and has the right to sell them. Ownership transfers to Buyer upon payment in full.

5. [OPTIONAL] DELIVERY OR PICKUP
(Include this section if delivery terms need to be specified.) [DESCRIBE — e.g., "Buyer will pick up the item(s) from (ADDRESS) by (DATE)," or delivery terms and any fee.]

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Bill of Sale.

[This is a starting-point draft, not legal advice. For a high-value item, consider documenting its condition with photos at the time of sale, and have counsel review for anything involving a significant amount of money.]`,
  },
  {
    name: "Release and Waiver of Liability", genre: "Personal & Family", tier: "everyday", reviewNeeded: true,
    desc: "A general-purpose liability release for a specific activity or event, where one party agrees not to hold the other responsible for ordinary risks.",
    keywords: "release waiver liability risk activity event participant",
    body: `RELEASE AND WAIVER OF LIABILITY

This Release and Waiver of Liability is given as of [DATE] by [PARTICIPANT NAME] ("Participant") to [ORGANIZER/HOST NAME] ("Organizer"), in connection with [DESCRIBE THE ACTIVITY OR EVENT] (the "Activity").

This document lets someone taking part in an activity agree, in advance, not to hold the organizer responsible for the ordinary risks involved — in exchange for being allowed to participate.

WHEN TO USE THIS: Use this before someone participates in an activity that carries some inherent risk, where the organizer wants a signed acknowledgment of that risk. WHEN NOT TO USE THIS: This is a general-purpose release — for a context Pact already covers with its own tailored release (like hunting), use that specific template instead, since it already addresses that activity's particular risks.

1. DESCRIPTION OF ACTIVITY
Participant will take part in: [DESCRIBE THE ACTIVITY, LOCATION, AND DATE(S)].

2. ASSUMPTION OF RISK
Participant understands the Activity carries inherent risks, including [DESCRIBE KNOWN RISKS, IF SPECIFIC ONES ARE WORTH NAMING], and voluntarily assumes those risks by participating.

3. RELEASE
To the fullest extent allowed by law, Participant releases Organizer, and its officers, employees, and agents, from liability for injury, loss, or damage arising from Participant's participation in the Activity, except for Organizer's gross negligence or intentional misconduct.

4. [OPTIONAL] MEDICAL AUTHORIZATION
(Include this section if Organizer may need to authorize emergency medical care for Participant.) In case of injury during the Activity, Participant authorizes Organizer to seek emergency medical treatment on Participant's behalf if Participant is unable to make that decision themselves.

5. [OPTIONAL] MINOR PARTICIPANT
(Include and complete this section only if Participant is a minor.) Participant is a minor, and this Release is also signed by Participant's parent/legal guardian, [GUARDIAN NAME], who agrees to be bound by this Release on the minor's behalf.

6. PHOTO/VIDEO (IF APPLICABLE)
[CHOOSE ONE: Organizer may photograph or video Participant during the Activity for (DESCRIBE USE). / No photo or video consent is given under this Release.]

7. GOVERNING LAW
This Release is governed by the laws of the State of [STATE].

8. SIGNATURES
By signing below (or electronically consenting), Participant (and, if applicable, Participant's parent/guardian) confirms this Release is given knowingly and voluntarily.

[This is a starting-point draft, not legal advice. Liability-waiver enforceability varies significantly by state, and some states limit or refuse to enforce waivers for gross negligence, inherently dangerous activities, or where a minor is involved — have counsel review before relying on this Release, especially for anything with real physical risk.]`,
  },
  {
    name: "Personal Guaranty", genre: "Personal & Family", tier: "everyday", reviewNeeded: true,
    desc: "One person personally guarantees another party's debt or obligation, becoming personally liable if the primary obligor doesn't pay or perform.",
    keywords: "personal guaranty guarantee debt obligation cosign liable",
    body: `PERSONAL GUARANTY

This Personal Guaranty is given as of [DATE] by [GUARANTOR NAME] ("Guarantor") to [CREDITOR/BENEFICIARY NAME] ("Beneficiary"), guaranteeing the obligations of [PRIMARY OBLIGOR NAME] ("Obligor") under [DESCRIBE THE UNDERLYING OBLIGATION — e.g., a lease, loan, or contract dated (DATE)] (the "Underlying Obligation").

This document makes Guarantor personally responsible for Obligor's debt or obligation if Obligor doesn't pay or perform — a real, personal commitment that goes beyond simply vouching for someone.

WHEN TO USE THIS: Use this when a beneficiary (often a landlord or lender) requires a guaranty before extending credit, a lease, or other obligation to the primary party, often because that party has limited credit history or is a newer business. WHEN NOT TO USE THIS: Don't sign this without fully understanding the exposure — a personal guaranty can make Guarantor liable for Obligor's full debt, including a business debt, out of Guarantor's own personal assets. Make sure Guarantor actually intends to take on that risk before signing.

1. GUARANTY
Guarantor unconditionally guarantees to Beneficiary the full and timely payment/performance of Obligor's obligations under the Underlying Obligation, up to [A STATED MAXIMUM AMOUNT, OR "the full amount owed," IF UNLIMITED].

2. WHEN GUARANTOR MUST PAY
If Obligor fails to pay or perform under the Underlying Obligation, Beneficiary may demand payment/performance directly from Guarantor, [CHOOSE ONE: without first having to pursue Obligor. / only after first attempting to collect from Obligor.]

3. SCOPE AND DURATION
This Guaranty covers the Underlying Obligation [CHOOSE ONE: for its full term, including any renewal or extension. / only through (SPECIFIC DATE), after which it expires regardless of the Underlying Obligation's term.]

4. [OPTIONAL] CONTINUING GUARANTY
(Include this section only if the Guaranty should also cover future, not-yet-existing obligations — e.g., for an ongoing line of credit.) This is a continuing guaranty, also covering any additional or renewed obligation Obligor incurs with Beneficiary of the same type described above, until Guarantor revokes it in writing as to future obligations.

5. NO RELEASE BY MODIFICATION
This Guaranty remains in effect even if Beneficiary and Obligor modify, extend, or renew the Underlying Obligation, unless Beneficiary agrees in writing to release Guarantor.

6. GOVERNING LAW
This Guaranty is governed by the laws of the State of [STATE].

7. SIGNATURES
By signing below (or electronically consenting), Guarantor agrees to be personally bound by the terms of this Guaranty.

[This is a starting-point draft, not legal advice. Guaranty law and required formalities (including some states' requirement for specific guaranty language or a separate signature) vary by state, and a guaranty is a serious personal financial commitment — have counsel review before signing, and make sure Guarantor fully understands the maximum exposure under Section 1.]`,
  },
  {
    name: "IOU", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "A simple, short acknowledgment that one person owes another a specific amount of money, with basic repayment terms.",
    keywords: "iou owe debt informal repayment simple",
    body: `IOU

This IOU is given as of [DATE] by [BORROWER NAME] ("Borrower") to [LENDER NAME] ("Lender"), acknowledging a debt owed.

This is a short, simple written acknowledgment that one person owes another a specific amount — meant for an informal debt between people who know each other, not a substitute for a full loan agreement.

WHEN TO USE THIS: Use this for a simple, informal debt where you just need something in writing confirming the amount owed and when it'll be paid back. WHEN NOT TO USE THIS: For a loan with interest, a payment schedule, or any real complexity, use Pact's Personal Loan Agreement instead — this IOU is intentionally minimal and doesn't cover those details.

1. ACKNOWLEDGMENT OF DEBT
Borrower acknowledges owing Lender $[AMOUNT], for [BRIEF REASON — e.g., "money borrowed on (DATE)"].

2. REPAYMENT
Borrower will repay this amount [CHOOSE ONE: in full by (DATE). / in installments of $(AMOUNT) per (FREQUENCY), starting (DATE), until paid in full.]

3. [OPTIONAL] INTEREST
(Include this section only if interest will be charged — leave it out for an interest-free IOU between friends/family.) This amount accrues interest at [RATE]% per year until paid in full.

4. NO COLLATERAL
This IOU is not secured by any collateral unless stated otherwise here: [DESCRIBE COLLATERAL, IF ANY].

5. SIGNATURE
By signing below (or electronically consenting), Borrower acknowledges this debt and agrees to repay it as described above.

[This is a starting-point draft, not legal advice. For anything beyond a small, informal amount between people who trust each other, consider Pact's full Personal Loan Agreement instead, which covers more complete terms — and check your state's interest-rate (usury) limits before charging interest.]`,
  },
  {
    name: "Nanny / Babysitting Agreement", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "Sets the terms for hiring a nanny or babysitter, including schedule, pay, responsibilities, and emergency procedures.",
    keywords: "nanny babysitter childcare schedule pay emergency",
    body: `NANNY / BABYSITTING AGREEMENT

This Agreement is entered into as of [DATE] by and between [PARENT/GUARDIAN NAME] ("Family") and [CAREGIVER NAME] ("Caregiver"), under which Caregiver will provide childcare for Family.

This document sets clear expectations for a childcare arrangement — schedule, pay, what's expected of the caregiver, and what to do in an emergency.

WHEN TO USE THIS: Use this when hiring a nanny or babysitter on an ongoing or recurring basis. WHEN NOT TO USE THIS: For a single one-off evening of babysitting, this may be more formality than you need — it's most useful for a recurring or longer-term arrangement.

1. CHILDREN AND SCHEDULE
Caregiver will care for [CHILD/CHILDREN'S NAMES AND AGES], on the following schedule: [DESCRIBE DAYS/HOURS].

2. PAY
Family will pay Caregiver $[RATE] per [HOUR/DAY/WEEK], paid [SCHEDULE — e.g., weekly, in cash or electronic transfer].

3. RESPONSIBILITIES
Caregiver's responsibilities include: [DESCRIBE — e.g., meals, activities, transportation, light housekeeping related to the children]. Caregiver will follow Family's rules regarding [SCREEN TIME, DIET, DISCIPLINE, ETC., AS RELEVANT].

4. EMERGENCY PROCEDURES
In an emergency, Caregiver will [DESCRIBE — e.g., call 911, then contact Family at (PHONE NUMBER)]. Emergency contacts: [LIST NAMES AND NUMBERS]. Known allergies/medical conditions: [DESCRIBE, OR "NONE"].

5. [OPTIONAL] TRANSPORTATION
(Include this section only if Caregiver will drive the children.) Caregiver may transport the children in [CAREGIVER'S / FAMILY'S] vehicle for [DESCRIBE PERMITTED PURPOSES — e.g., school pickup, activities], and confirms holding a valid driver's license and auto insurance.

6. CANCELLATION
[DESCRIBE NOTICE EXPECTED FOR CANCELING A SHIFT ON EITHER SIDE, AND WHETHER A LATE-CANCELED SHIFT IS STILL PAID.]

7. ENDING THE ARRANGEMENT
Either party may end this arrangement at any time, with [NOTICE PERIOD, IF ANY] notice.

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If this is a regular, ongoing arrangement, check whether "nanny tax" (household employment tax/reporting) rules apply to Family as the employer — this varies by how much Caregiver is paid and is separate from what this Agreement covers.]`,
  },
  {
    name: "House-Sitting Agreement", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "Sets expectations for someone watching a home while the owner is away, covering duties, access, and house rules.",
    keywords: "house sitting sitter home away duties access",
    body: `HOUSE-SITTING AGREEMENT

This Agreement is entered into as of [DATE] by and between [HOMEOWNER NAME] ("Owner") and [HOUSE SITTER NAME] ("Sitter"), under which Sitter will watch Owner's home while Owner is away.

This document covers what's expected while someone is staying at (or checking in on) your home during your absence — mail, plants, pets if any, and what access and house rules apply.

WHEN TO USE THIS: Use this whenever someone — paid or unpaid — will be watching your home while you're away, to make expectations clear on both sides. WHEN NOT TO USE THIS: If pet care is the main or significant part of what's being asked, also consider Pact's Pet Boarding / Care Agreement for the pet-specific details.

1. DATES AND DUTIES
Sitter will watch Owner's home at [ADDRESS] from [START DATE] to [END DATE], and will: [DESCRIBE DUTIES — e.g., collect mail, water plants, take out trash, check on the property].

2. [OPTIONAL] PET CARE
(Include this section only if Sitter is also caring for pets.) Sitter will also care for Owner's pet(s): [DESCRIBE PETS AND CARE INSTRUCTIONS — feeding, walks, medication].

3. COMPENSATION
[CHOOSE ONE: This is an unpaid, favor-based arrangement. / Owner will pay Sitter $(AMOUNT) for the house-sitting period, paid (SCHEDULE).]

4. ACCESS AND HOUSE RULES
Sitter will have access via [KEY/CODE/METHOD]. House rules: [DESCRIBE — e.g., no guests, no smoking, specific rooms off-limits].

5. EMERGENCY CONTACT
If something goes wrong, Sitter will contact Owner at [PHONE/EMAIL], and [EMERGENCY CONTACT NAME/NUMBER] if Owner can't be reached.

6. LIABILITY
Sitter will take reasonable care of the home and report any damage or incident promptly. Owner is responsible for the home's own condition and systems; Sitter is responsible only for damage or loss caused by Sitter's own negligence.

7. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If Sitter is paid, check whether any local short-term lodging or household-employment rules could apply — and leave clear written instructions for anything unusual about the home before you leave.]`,
  },
  {
    name: "Moving Services Agreement", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "Hires a mover to move belongings between locations, covering scope, date, cost, and liability for damaged items.",
    keywords: "moving services mover relocation cost damage liability",
    body: `MOVING SERVICES AGREEMENT

This Agreement is entered into as of [DATE] by and between [CUSTOMER NAME] ("Customer") and [MOVER NAME] ("Mover"), under which Mover will move Customer's belongings.

This document covers a move — what's being moved, from where to where, when, what it costs, and what happens if something gets damaged along the way.

WHEN TO USE THIS: Use this when hiring a moving company or individual movers to move household or office belongings. WHEN NOT TO USE THIS: For a long-distance or interstate move, confirm Mover carries the specific licensing/insurance interstate movers are required to have — this template doesn't substitute for that regulatory compliance.

1. MOVE DETAILS
Mover will move Customer's belongings from [ORIGIN ADDRESS] to [DESTINATION ADDRESS] on [DATE], covering: [DESCRIBE SCOPE — e.g., full household, specific rooms/items].

2. COST
Customer will pay Mover $[AMOUNT] [FLAT FEE / PER HOUR AT (RATE)], plus [ANY ADDITIONAL FEES — e.g., for stairs, long carry, packing materials], payable [SCHEDULE — e.g., upon completion].

3. [OPTIONAL] PACKING SERVICES
(Include this section only if Mover is also packing, not just transporting.) Mover will also pack the following: [DESCRIBE], at an additional cost of $[AMOUNT].

4. LIABILITY FOR DAMAGE
Mover will handle Customer's belongings with reasonable care, and is responsible for loss or damage Mover causes, up to [DESCRIBE COVERAGE — e.g., a stated per-item or total valuation, or actual repair/replacement cost], except for items Customer packed themselves unless Mover caused the damage.

5. [OPTIONAL] HIGH-VALUE ITEMS
(Include this section if specific high-value items need separate coverage or handling.) The following high-value items require special handling or separate insurance: [DESCRIBE ITEMS AND ARRANGEMENT].

6. CANCELLATION
[DESCRIBE CANCELLATION/RESCHEDULING NOTICE AND ANY FEE FOR A LATE CANCELLATION.]

7. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. For an interstate move, confirm Mover is properly licensed and insured under applicable federal/state moving regulations — this varies by the type of move, and the liability terms here don't override any legally required minimum coverage.]`,
  },
  {
    name: "Cleaning Services Agreement", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "Hires a cleaner or cleaning service for home cleaning, covering scope, frequency, cost, and home access.",
    keywords: "cleaning services house cleaner recurring one-time access",
    body: `CLEANING SERVICES AGREEMENT

This Agreement is entered into as of [DATE] by and between [CUSTOMER NAME] ("Customer") and [CLEANER NAME] ("Cleaner"), under which Cleaner will clean Customer's home.

This document covers a home cleaning arrangement — what gets cleaned, how often, what it costs, and how Cleaner gets into the home.

WHEN TO USE THIS: Use this for a one-time deep clean or a recurring cleaning arrangement for a home. WHEN NOT TO USE THIS: For a commercial/office cleaning contract with more formal specifications, a more detailed commercial services agreement may serve you better than this home-focused template.

1. SCOPE OF CLEANING
Cleaner will clean: [DESCRIBE — e.g., specific rooms, tasks included (vacuuming, bathrooms, kitchen), tasks excluded].

2. FREQUENCY
[CHOOSE ONE: This is a one-time cleaning on (DATE). / This is a recurring cleaning, occurring (FREQUENCY — e.g., weekly, biweekly, monthly), starting (DATE).]

3. COST
Customer will pay Cleaner $[AMOUNT] per visit, paid [METHOD/SCHEDULE].

4. ACCESS
Cleaner will access the home via [KEY/CODE/CUSTOMER PRESENT], during [TIME WINDOW].

5. [OPTIONAL] SUPPLIES AND EQUIPMENT
(Include this section to clarify who provides cleaning supplies.) [CHOOSE ONE: Cleaner provides all cleaning supplies and equipment. / Customer provides cleaning supplies, which Cleaner will use.]

6. CANCELLATION/RESCHEDULING
[DESCRIBE NOTICE REQUIRED TO CANCEL OR RESCHEDULE A VISIT WITHOUT A FEE.]

7. DAMAGE OR BREAKAGE
Cleaner will promptly report any accidental damage or breakage that occurs while cleaning, and is responsible for damage caused by Cleaner's own negligence.

8. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. If this is a recurring arrangement with significant pay, consider whether household-employment tax rules might apply, similar to hiring a nanny — that depends on the amount paid and how the work is directed.]`,
  },
  {
    name: "Handyman Services Agreement", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "Hires a handyman for general home repair or maintenance, covering scope, cost, materials, and a basic warranty on the work.",
    keywords: "handyman repair maintenance home warranty materials",
    body: `HANDYMAN SERVICES AGREEMENT

This Agreement is entered into as of [DATE] by and between [CUSTOMER NAME] ("Customer") and [HANDYMAN NAME] ("Handyman"), under which Handyman will perform repair or maintenance work for Customer.

This document covers general home repair and maintenance work — what's being done, what it costs, who buys materials, and what warranty (if any) applies to the finished work.

WHEN TO USE THIS: Use this for general home repair or maintenance tasks (fixing, patching, assembling, small installs). WHEN NOT TO USE THIS: For a larger renovation or construction project, use Pact's Home Renovation Agreement or Construction Contract instead — those cover a bigger scope than a handyman task list.

1. SCOPE OF WORK
Handyman will perform the following work at [PROPERTY ADDRESS]: [DESCRIBE TASKS].

2. COST
[CHOOSE ONE: Customer will pay a flat fee of $(AMOUNT) for the work described above. / Customer will pay Handyman $(RATE) per hour, estimated at (NUMBER) hours, not to exceed $(CAP) without Customer's approval.]

3. MATERIALS
[CHOOSE ONE: Handyman will supply materials, billed at cost plus (MARKUP/FLAT FEE, IF ANY). / Customer will supply materials; Handyman is not responsible for delays caused by materials not being available.]

4. SCHEDULE
Work will begin on [START DATE] and is expected to be completed by [END DATE], subject to reasonable delay for unforeseen issues discovered during the work.

5. [OPTIONAL] ADDITIONAL WORK DISCOVERED
(Include this section if hidden issues might be found once work starts.) If Handyman discovers additional necessary work once the job starts (e.g., hidden damage), Handyman will inform Customer and obtain approval before performing or billing for it.

6. WARRANTY
Handyman warrants the work against defects in workmanship for [NUMBER] days from completion, and will correct any covered defect at no additional charge. This warranty does not cover normal wear, misuse, or materials Customer supplied.

7. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Agreement.

[This is a starting-point draft, not legal advice. Some jurisdictions require a license for certain types of work (electrical, plumbing, gas) even for small jobs — confirm Handyman is properly licensed for the specific task before hiring, since unlicensed work can create real liability and safety issues.]`,
  },
  {
    name: "Boat and RV Bill of Sale", genre: "Automotive & Vehicle", tier: "starter", reviewNeeded: false,
    desc: "A combined bill of sale for selling a boat or RV, with optional sections for each vehicle type's specific identifying details.",
    keywords: "boat rv bill of sale hull identification number vin title",
    body: `BOAT AND RV BILL OF SALE

This Bill of Sale is entered into as of [DATE] by and between [SELLER NAME] ("Seller") and [BUYER NAME] ("Buyer"), for the sale of the boat or RV described below.

This document covers selling a boat or recreational vehicle (RV) — items with their own identification and titling conventions different from a car. Complete only the section (boat or RV) that applies and delete the other.

WHEN TO USE THIS: Use this to document the sale of a boat or an RV between private parties. WHEN NOT TO USE THIS: For a car, truck, or motorcycle, use Pact's Vehicle Bill of Sale instead — this template is specifically built for boat and RV identifying details.

1. ITEM SOLD
Seller sells, and Buyer buys, the [BOAT / RV] described below, for $[PURCHASE PRICE], paid [METHOD] [AT SIGNING / ON (DATE)].

2. [OPTIONAL] BOAT-SPECIFIC DETAILS — complete only if selling a boat
Make/Model: [MAKE/MODEL]      Year: [YEAR]      Length: [LENGTH]
Hull Identification Number (HIN): [HIN]
Motor included: [YES/NO — DESCRIBE MAKE/MODEL/HORSEPOWER IF YES]
Trailer included: [YES/NO — DESCRIBE IF YES]
Documented vessel (U.S. Coast Guard documentation, if applicable): [YES/NO — DOCUMENTATION NUMBER IF YES]

3. [OPTIONAL] RV-SPECIFIC DETAILS — complete only if selling an RV
Make/Model: [MAKE/MODEL]      Year: [YEAR]      Class/Type: [CLASS A/B/C, TRAVEL TRAILER, ETC.]
Vehicle Identification Number (VIN): [VIN]
Odometer reading: [MILEAGE]

4. "AS-IS" CONDITION
Seller sells the item "as-is," with no warranty of any kind, except for Seller's confirmation in Section 5. Buyer has inspected the item or waives the right to do so before purchase.

5. OWNERSHIP AND TITLE
Seller confirms owning the item free of any lien (or, if not, describes any lien below: [DESCRIBE LIEN, IF ANY]), and has the right to sell it. Seller will provide Buyer the title/documentation needed to register the item in Buyer's name.

6. SIGNATURES
By signing below (or electronically consenting), both parties agree to be bound by the terms of this Bill of Sale.

[This is a starting-point draft, not legal advice. Title, registration, and sales-tax requirements for boats and RVs vary by state and sometimes require a state-specific form in addition to this bill of sale — confirm your state's requirements, especially for a documented vessel or a high-value RV.]`,
  },
  {
    name: "Notice of Intent to Vacate", genre: "Personal & Family", tier: "starter", reviewNeeded: false,
    desc: "A tenant's formal notice to their landlord of their own choice not to continue the tenancy, stating the move-out date.",
    keywords: "notice intent to vacate tenant move out not renewing",
    body: `NOTICE OF INTENT TO VACATE

This Notice is given as of [DATE] by [TENANT NAME] ("Tenant") to [LANDLORD NAME] ("Landlord"), regarding the property at [PROPERTY ADDRESS] (the "Property"), leased under a lease dated [ORIGINAL LEASE DATE] (the "Lease").

This is a tenant's own notice that they intend to move out and not continue the tenancy — different from a mutual agreement to end a lease early (see Pact's Lease Termination Agreement for that). This is simply Tenant telling Landlord, as required, that Tenant won't be staying.

WHEN TO USE THIS: Use this to notify your landlord, as your lease or state law requires, that you intend to move out at the end of your lease term or month-to-month tenancy. WHEN NOT TO USE THIS: If you want to end the lease early and need Landlord's agreement to do so, use a Lease Termination Agreement instead — this Notice assumes you're leaving at a point you're already entitled to (end of term, or after proper month-to-month notice), not asking for early release.

1. NOTICE
Tenant gives notice of intent to vacate the Property, with a move-out date of [MOVE-OUT DATE] (the "Move-Out Date").

2. BASIS FOR NOTICE
[CHOOSE ONE: This Notice is given to allow the Lease to expire at the end of its term on (DATE) without renewal. / This Notice is given under the Lease's month-to-month provisions, providing the (NUMBER)-day notice required.]

3. FORWARDING ADDRESS
Tenant's forwarding address for return of the security deposit and any final correspondence is: [FORWARDING ADDRESS].

4. MOVE-OUT EXPECTATIONS
Tenant will vacate the Property, remove all personal property, and return all keys/access devices by the Move-Out Date, leaving the Property in the condition required by the Lease.

5. [OPTIONAL] REQUEST FOR MOVE-OUT INSPECTION
(Include this section if Tenant wants to request a walkthrough before or at move-out.) Tenant requests a move-out inspection with Landlord on or before the Move-Out Date, to document the Property's condition together.

6. SIGNATURES
This is a formal notice rather than a new agreement to sign, but recording acknowledgment of receipt is good practice: by signing below (or electronically consenting), Landlord acknowledges receipt of this Notice.

[This is a starting-point draft, not legal advice. Required notice periods for ending a lease or month-to-month tenancy are set by your lease and by state (sometimes local) law — confirm you're giving the correct amount of notice before sending this, since giving too little notice can leave you liable for additional rent.]`,
  },
];

function buildBody(t) {
  return [
    t.name.toUpperCase(),
    "",
    `This ${t.name} ("Agreement") is entered into as of [DATE] by and between [PARTY A NAME] ("Party A") and [PARTY B NAME] ("Party B"), together the "Parties."`,
    "",
    "1. PURPOSE",
    t.desc,
    "",
    "2. TERM",
    "This Agreement begins on [START DATE] and continues until [END DATE], or until terminated as provided in this Agreement.",
    "",
    "3. OBLIGATIONS",
    "Each Party agrees to perform the obligations described in this Agreement and any attached schedules or exhibits.",
    "",
    "4. PAYMENT",
    "[Describe payment amounts, method and schedule, if applicable.]",
    "",
    "5. CONFIDENTIALITY",
    "The Parties agree to keep confidential information disclosed under this Agreement private, except as required by law.",
    "",
    "6. TERMINATION",
    "Either Party may terminate this Agreement with [NOTICE PERIOD] written notice, subject to the terms herein.",
    "",
    "7. GOVERNING LAW",
    "This Agreement is governed by the laws of the State of [STATE], without regard to conflict-of-law principles.",
    "",
    "8. ENTIRE AGREEMENT",
    "This Agreement constitutes the entire understanding between the Parties and supersedes all prior discussions.",
    "",
    "9. SIGNATURES",
    "By signing below (or electronically consenting), both Parties agree to be bound by the terms of this Agreement.",
    "",
    "[This is a starting-point draft, not legal advice. Customize every bracketed term and have counsel review before use in a high-stakes deal.]",
  ].join("\n");
}

function seedTemplates(db) {
  const count = db.prepare("SELECT COUNT(*) as n FROM templates").get().n;
  if (count > 0) return;
  const insert = db.prepare(
    "INSERT INTO templates (name, genre, min_tier, description, body, keywords, state, ai_restricted, version, review_needed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  db.exec("BEGIN");
  try {
    for (const t of TEMPLATE_SEED) {
      insert.run(
        t.name,
        t.genre,
        t.tier,
        t.desc,
        t.body || buildBody(t),
        t.keywords || "",
        t.state || "ALL",
        t.aiRestricted ? 1 : 0,
        t.version || "1.0",
        t.reviewNeeded ? 1 : 0
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  console.log(`[pact] seeded ${TEMPLATE_SEED.length} contract templates`);
}

// Content improvements/additions to TEMPLATE_SEED above only reach a
// database via seedTemplates() if the templates table was still empty —
// seedTemplates() does nothing once it's been run once. This runs on
// every boot instead, targeting specific rows by name, so an improved
// template body (or a genuinely new template) reaches a database that
// was already seeded before this change, not just a brand new one.
// Safe to re-run: each name's end state is the same every time, since
// nothing else writes to templates.body/description/keywords today.
const TEMPLATE_CONTENT_UPDATES = [
  "Songwriter Split Sheet Agreement",
  "Residential Lease Agreement",
  "Non-Disclosure Agreement (Mutual)",
  "Freelance Services Agreement",
  "Vehicle Bill of Sale",
  "Roommate Agreement",
  "Tuition Reimbursement Pre-Approval Request",
  "Tuition Reimbursement Pre-Approval Request (Generic Terms)",
  "Tuition Reimbursement Request",
  "Tuition Reimbursement Request (Generic Terms)",
];
const TEMPLATE_CONTENT_ADDITIONS = [
  "Tuition Reimbursement Pre-Approval Request",
  "Tuition Reimbursement Pre-Approval Request (Generic Terms)",
  "Tuition Reimbursement Request",
  "Tuition Reimbursement Request (Generic Terms)",
  "Educational Loan Agreement and Wage Assignment",
  "Educational Loan Agreement and Wage Assignment (Generic Terms)",
  "Beat Lease Agreement",
  "Collaboration / Feature Agreement",
  "Model Release Agreement",
  "Equipment Rental Agreement",
  "Letter of Inducement",
  "Direct Deposit Authorization",
  "Employee Handbook Acknowledgment",
  "Contractor Services Agreement",
  "Amendment to Agreement",
  "Addendum to Agreement",
  "Extension / Renewal Agreement",
  "Waiver",
  "Assignment and Assumption Agreement",
  "Novation Agreement",
  "Notice of Termination",
  "Notice of Breach and Opportunity to Cure",
  "Mutual Release",
  "General Release",
  "Settlement Agreement",
  "Change Order",
  "Statement of Work",
  "Purchase Order",
  "Letter of Intent",
  "Memorandum of Understanding",
  "Letter of Direction",
  "Loan-Out Services Agreement",
  "Demand Letter",
  "Cease-and-Desist Letter",
  "Remote Work Agreement",
  "Internship Agreement",
  "Volunteer Agreement",
  "Employee Invention Assignment Agreement",
  "Termination Letter",
  "Lease Amendment",
  "Lease Termination Agreement",
  "Month-to-Month Conversion Agreement",
  "Sublease Agreement",
  "Lease Assignment Agreement",
  "Option to Purchase Agreement",
  "Short-Term Rental Agreement",
  "Parking / Storage Space Rental Agreement",
  "Hunting Lease Agreement",
  "Farm and Ranch Lease Agreement",
  "Move-In / Move-Out Checklist",
  "Lease Addendum (Pet / Parking / Smoke-Free / Guest)",
  "Conditional Waiver and Release on Progress Payment",
  "Unconditional Waiver and Release on Progress Payment",
  "Conditional Waiver and Release on Final Payment",
  "Unconditional Waiver and Release on Final Payment",
  "Preliminary Notice (Notice to Owner)",
  "Notice to Proceed",
  "Punch List",
  "Certificate of Insurance Request",
  "Unilateral Non-Disclosure Agreement",
  "Non-Solicitation Agreement",
  "IP Assignment Agreement",
  "Work-for-Hire Agreement",
  "Service Level Agreement (SLA)",
  "Affiliate / Referral Agreement",
  "Sales Representative Agreement",
  "Reseller Agreement",
  "Consignment Agreement",
  "Joint Venture Agreement",
  "Trademark / Content License Agreement",
  "Website/App Terms of Service",
  "Privacy Policy",
  "Producer Agreement",
  "Session Musician Agreement",
  "Artist Management Agreement",
  "Booking Agent Agreement",
  "Mixing and Mastering Agreement",
  "Music Work-for-Hire Agreement",
  "Commission Artwork Agreement",
  "Web Design Agreement",
  "Video Production Agreement",
  "Social Media Management Agreement",
  "General Bill of Sale",
  "Release and Waiver of Liability",
  "Personal Guaranty",
  "IOU",
  "Nanny / Babysitting Agreement",
  "House-Sitting Agreement",
  "Moving Services Agreement",
  "Cleaning Services Agreement",
  "Handyman Services Agreement",
  "Boat and RV Bill of Sale",
  "Notice of Intent to Vacate",
];

function applyTemplateContentUpdates(db) {
  const byName = new Map(TEMPLATE_SEED.map((t) => [t.name, t]));
  const update = db.prepare(
    "UPDATE templates SET description = ?, body = ?, keywords = ? WHERE name = ? AND genre = ?"
  );
  const insertIfMissing = db.prepare(
    `INSERT INTO templates (name, genre, min_tier, description, body, keywords, state, ai_restricted, version, review_needed)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM templates WHERE name = ?)`
  );
  for (const name of TEMPLATE_CONTENT_UPDATES) {
    const t = byName.get(name);
    if (t && t.body) update.run(t.desc, t.body, t.keywords || "", t.name, t.genre);
  }
  for (const name of TEMPLATE_CONTENT_ADDITIONS) {
    const t = byName.get(name);
    if (!t) continue;
    insertIfMissing.run(t.name, t.genre, t.tier, t.desc, t.body || buildBody(t), t.keywords || "", t.state || "ALL", t.aiRestricted ? 1 : 0, t.version || "1.0", t.reviewNeeded ? 1 : 0, t.name);
  }
}

module.exports = { seedTemplates, applyTemplateContentUpdates, TEMPLATE_SEED };
