const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");

const PAGE_SIZE = [612, 792];
const MARGIN = 56;
const GOLD = rgb(0.8, 0.64, 0.29);
const INK = rgb(0.08, 0.08, 0.1);
const MUTED = rgb(0.4, 0.4, 0.45);

// PNG, not the SVG the web pages use — pdf-lib can only embed raster
// images, and PNG also matches the "no SVG in emails/PDFs" rule from the
// brand rollout brief (some PDF viewers are as inconsistent with vector
// formats as email clients are).
const LOGO_PNG_BYTES = fs.readFileSync(
  path.join(__dirname, "..", "..", "..", "website", "static", "brand", "icon-192.png")
);

async function createPdfWriter() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = await doc.embedPng(LOGO_PNG_BYTES);

  let page = doc.addPage(PAGE_SIZE);
  let y = PAGE_SIZE[1] - MARGIN;

  function ensureSpace() {
    if (y < MARGIN + 20) {
      page = doc.addPage(PAGE_SIZE);
      y = PAGE_SIZE[1] - MARGIN;
    }
  }

  function writeLine(text, { size = 11, color = INK, f = font, gap = 16 } = {}) {
    const maxWidth = PAGE_SIZE[0] - MARGIN * 2;
    const words = String(text).split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (f.widthOfTextAtSize(test, size) > maxWidth && line) {
        ensureSpace();
        page.drawText(line, { x: MARGIN, y, size, font: f, color });
        y -= gap;
        line = word;
      } else {
        line = test;
      }
    }
    ensureSpace();
    page.drawText(line, { x: MARGIN, y, size, font: f, color });
    y -= gap;
  }

  // Same "PACT" wordmark line every document already opened with — now
  // with the real logo mark beside it instead of just styled text.
  function writeBrandHeader({ size = 20, gap = 28 } = {}) {
    ensureSpace();
    const logoSize = size + 2;
    page.drawImage(logoImage, { x: MARGIN, y: y - logoSize + size * 0.8, width: logoSize, height: logoSize });
    page.drawText("PACT", { x: MARGIN + logoSize + 8, y, size, font: bold, color: GOLD });
    y -= gap;
  }

  function spacer(amount = 8) {
    y -= amount;
  }

  return { doc, font, bold, writeLine, writeBrandHeader, spacer };
}

async function renderContractPdf({ contract, parties, audit }) {
  const { doc, bold, writeLine, writeBrandHeader, spacer } = await createPdfWriter();

  writeBrandHeader();
  writeLine(contract.name, { size: 16, f: bold, gap: 22 });
  writeLine(`Status: ${contract.status.toUpperCase()}  |  Exported: ${new Date().toISOString()}`, {
    size: 9,
    color: MUTED,
    gap: 22,
  });

  contract.body.split("\n").forEach((paragraph) => writeLine(paragraph || " ", { size: 10.5, gap: 15 }));

  spacer();
  writeLine("SIGNATURES", { size: 13, f: bold, color: GOLD, gap: 20 });
  parties.forEach((p) => {
    writeLine(`${p.name} <${p.email}>  —  ${p.role}`, { size: 10, f: bold, gap: 14 });
    writeLine(
      p.signed_at
        ? `Signed electronically as "${p.signature_name}" on ${p.signed_at} UTC from IP ${p.signature_ip}`
        : "Not yet signed",
      { size: 9.5, color: MUTED, gap: 18 }
    );
  });

  spacer();
  writeLine("AUDIT TRAIL", { size: 13, f: bold, color: GOLD, gap: 20 });
  if (audit.length === 0) {
    writeLine("No events recorded yet.", { size: 9.5, color: MUTED, gap: 14 });
  }
  audit.forEach((a) => {
    writeLine(`${a.created_at} UTC — ${a.action}${a.detail ? ": " + a.detail : ""}`, {
      size: 9,
      color: MUTED,
      gap: 13,
    });
  });

  spacer(14);
  writeLine("This is not legal advice. Review with a licensed attorney before signing.", {
    size: 9,
    f: bold,
    color: MUTED,
    gap: 13,
  });

  return doc.save();
}

// A $3.99 "download only" purchase: the raw blank template text with no
// parties, no signature block and no audit trail — nothing to fill in or
// sign, since that requires the $7.99 editable purchase or a subscription.
async function renderBlankTemplatePdf(template) {
  const { doc, bold, writeLine, writeBrandHeader, spacer } = await createPdfWriter();

  writeBrandHeader();
  writeLine(template.name, { size: 16, f: bold, gap: 22 });
  writeLine(`Blank template  |  Genre: ${template.genre}  |  Exported: ${new Date().toISOString()}`, {
    size: 9,
    color: MUTED,
    gap: 22,
  });

  template.body.split("\n").forEach((paragraph) => writeLine(paragraph || " ", { size: 10.5, gap: 15 }));

  spacer();
  writeLine(
    "This is a blank, unsigned copy purchased for one-time use. To fill it in and sign it inside Pact, " +
      "purchase the editable version or upgrade to a subscription tier.",
    { size: 9, color: MUTED, gap: 13 }
  );
  writeLine("This is not legal advice. Review with a licensed attorney before signing.", {
    size: 9,
    f: bold,
    color: MUTED,
    gap: 13,
  });

  return doc.save();
}

// The payment "stamp" — a standalone, tamper-evident record of one
// successful payment (full or partial), independent of the main contract
// PDF. certData.dataHash is a SHA-256 of the same fields rendered below
// (computed by the caller — see services/payment-certificates.js — and
// printed here so a later side-by-side comparison can catch an altered
// copy of this PDF).
async function renderPaymentCertificatePdf(certData) {
  const { doc, bold, writeLine, writeBrandHeader, spacer } = await createPdfWriter();

  writeBrandHeader();
  writeLine("Payment Certificate", { size: 16, f: bold, gap: 22 });
  writeLine(`Contract: ${certData.contractName}  (Pact ID #${certData.contractId})`, { size: 10.5, gap: 16 });

  spacer();
  writeLine(`Payer: ${certData.payerName}`, { size: 10.5, gap: 15 });
  writeLine(`Payee: ${certData.payeeName}`, { size: 10.5, gap: 15 });

  spacer();
  writeLine(
    `Amount paid: ${(certData.amountCents / 100).toFixed(2)} ${certData.currency.toUpperCase()}`,
    { size: 11, f: bold, gap: 16 }
  );
  writeLine(
    `Remaining balance: ${(certData.remainingCents / 100).toFixed(2)} ${certData.currency.toUpperCase()}`,
    { size: 10, gap: 15 }
  );
  writeLine(`Payment status at time of issue: ${certData.statusLabel}`, { size: 10, gap: 15 });

  spacer();
  writeLine(`Date/time (UTC): ${certData.occurredAtUtc}`, { size: 10, gap: 15 });
  writeLine(`Stripe payment reference: ${certData.stripePaymentIntentId || "N/A"}`, { size: 9.5, color: MUTED, gap: 15 });

  spacer();
  writeLine(`Certificate data hash (SHA-256): ${certData.dataHash}`, { size: 8.5, color: MUTED, gap: 13 });

  spacer(16);
  writeLine(
    "This certificate records a payment processed through Stripe. It is not legal or tax advice.",
    { size: 9, f: bold, color: MUTED, gap: 13 }
  );

  return doc.save();
}

// The formal record of a fully-executed amendment or addendum —
// certData.dataHash is computed by the caller (services/amendments.js)
// over the same fields printed below, so a later alteration of this PDF
// can be detected independent of re-reading it.
async function renderAmendmentCertificatePdf(certData) {
  const { doc, bold, writeLine, spacer } = await createPdfWriter();

  writeLine("PACT", { size: 20, f: bold, color: GOLD, gap: 28 });
  writeLine(certData.amendmentType === "addendum" ? "Addendum Certificate" : "Amendment Certificate", { size: 16, f: bold, gap: 22 });
  writeLine(`Contract: ${certData.contractName}  (Pact ID #${certData.contractId})`, { size: 10.5, gap: 16 });
  writeLine(`${certData.title}`, { size: 12, f: bold, gap: 18 });

  spacer();
  writeLine("SUMMARY OF CHANGES", { size: 10, f: bold, color: GOLD, gap: 16 });
  certData.summary.split("\n").forEach((line) => writeLine(line || " ", { size: 10, gap: 14 }));

  spacer();
  writeLine("SIGNATURES", { size: 10, f: bold, color: GOLD, gap: 16 });
  certData.signatures.forEach((s) => {
    writeLine(`${s.name} <${s.email}>  —  ${s.role}`, { size: 10, f: bold, gap: 14 });
    writeLine(`Signed electronically as "${s.signatureName}" on ${s.signedAt} UTC from IP ${s.signatureIp}`, { size: 9.5, color: MUTED, gap: 18 });
  });

  spacer();
  writeLine(`Executed: ${certData.executedAtUtc} UTC`, { size: 9.5, color: MUTED, gap: 14 });
  writeLine(`Certificate data hash (SHA-256): ${certData.dataHash}`, { size: 8.5, color: MUTED, gap: 13 });

  spacer(16);
  writeLine(
    "This certificate records a change signed by every party to the contract above. It is not legal advice.",
    { size: 9, f: bold, color: MUTED, gap: 13 }
  );

  return doc.save();
}

module.exports = { renderContractPdf, renderBlankTemplatePdf, renderPaymentCertificatePdf, renderAmendmentCertificatePdf };
