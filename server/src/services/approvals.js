// Multi-party internal approval routing: before an organization's
// contract can be sent out for external signature, an ordered chain of
// that organization's own teammates can be required to sign off first.
// "Internal" is the operative word — approvers are always members of
// the contract's own organization (resolveAccess() in routes/
// contracts.js already gives every org member at least view access to
// every contract in that org, so no new sharing/visibility model is
// needed here), never outside counterparties.
const db = require("../db");
const { logAudit } = require("./signing");
const { sendMail } = require("./mailer");
const { getMembership } = require("./organizations");

function getLatestApproval(contractId) {
  return db.prepare("SELECT * FROM contract_approvals WHERE contract_id = ? ORDER BY id DESC LIMIT 1").get(contractId);
}

function stepsForApproval(approvalId) {
  return db
    .prepare(
      `SELECT s.*, u.name AS approver_name, u.email AS approver_email
       FROM contract_approval_steps s JOIN users u ON u.id = s.approver_user_id
       WHERE s.approval_id = ? ORDER BY s.position ASC`
    )
    .all(approvalId);
}

// The step actionable right now — the earliest position that hasn't
// been decided yet. Once it approves, the step after it becomes
// current; everything after that stays untouched until its turn.
function currentActionableStep(steps) {
  return steps.find((s) => s.status === "pending") || null;
}

function getApprovalWithSteps(approvalId) {
  const approval = db.prepare("SELECT * FROM contract_approvals WHERE id = ?").get(approvalId);
  if (!approval) return null;
  const steps = stepsForApproval(approvalId);
  return { approval, steps, currentStep: currentActionableStep(steps) };
}

function createApprovalChain(contract, requestedBy, approverUserIds) {
  if (!contract.organization_id) {
    const err = new Error("Internal approval routing is only available for contracts under an organization.");
    err.status = 400;
    throw err;
  }
  const ids = Array.isArray(approverUserIds) ? [...new Set(approverUserIds.map(Number))] : [];
  if (ids.length === 0) {
    const err = new Error("Pick at least one approver.");
    err.status = 400;
    throw err;
  }
  if (ids.includes(contract.owner_id)) {
    const err = new Error("The contract owner can't be one of its own approvers.");
    err.status = 400;
    throw err;
  }
  for (const id of ids) {
    if (!getMembership(contract.organization_id, id)) {
      const err = new Error("Every approver must be a member of this contract's organization.");
      err.status = 400;
      throw err;
    }
  }
  const existing = getLatestApproval(contract.id);
  if (existing && existing.status === "pending") {
    const err = new Error("This contract already has an approval request in progress — cancel it before starting a new one.");
    err.status = 409;
    throw err;
  }

  const info = db
    .prepare("INSERT INTO contract_approvals (contract_id, requested_by_user_id, content_hash) VALUES (?, ?, ?)")
    .run(contract.id, requestedBy.id, contract.content_hash);
  const approvalId = info.lastInsertRowid;

  const insertStep = db.prepare("INSERT INTO contract_approval_steps (approval_id, position, approver_user_id) VALUES (?, ?, ?)");
  ids.forEach((userId, i) => insertStep.run(approvalId, i, userId));

  logAudit(contract.id, requestedBy, "approval_requested", `${requestedBy.name} requested internal approval from ${ids.length} teammate(s) before this contract can be sent.`);
  notifyCurrentApprover(contract, approvalId);
  return getApprovalWithSteps(approvalId);
}

function notifyCurrentApprover(contract, approvalId) {
  const { currentStep } = getApprovalWithSteps(approvalId);
  if (!currentStep) return;
  sendMail({
    to: currentStep.approver_email,
    subject: `Your approval is needed: ${contract.name}`,
    text: `A contract on Pact ("${contract.name}") needs your sign-off before it can be sent for signature. Open it on your dashboard to approve or reject it.`,
  });
}

function requireOwnStep(approval, step, actingUser) {
  if (step.approver_user_id !== actingUser.id) {
    const err = new Error("This approval step isn't assigned to you.");
    err.status = 403;
    throw err;
  }
  const { currentStep } = getApprovalWithSteps(approval.id);
  if (!currentStep || currentStep.id !== step.id) {
    const err = new Error("It isn't this step's turn yet — an earlier approver hasn't decided.");
    err.status = 409;
    throw err;
  }
  if (approval.status !== "pending") {
    const err = new Error("This approval request has already been resolved.");
    err.status = 409;
    throw err;
  }
}

function decideStep(contract, approval, step, actingUser, decision, comment) {
  requireOwnStep(approval, step, actingUser);
  if (decision !== "approve" && decision !== "reject") {
    const err = new Error("Decision must be 'approve' or 'reject'.");
    err.status = 400;
    throw err;
  }

  const requester = db.prepare("SELECT * FROM users WHERE id = ?").get(approval.requested_by_user_id);
  if (decision === "reject") {
    db.prepare("UPDATE contract_approval_steps SET status = 'rejected', comment = ?, decided_at = datetime('now') WHERE id = ?").run(
      comment || null,
      step.id
    );
    db.prepare("UPDATE contract_approvals SET status = 'rejected', decided_at = datetime('now') WHERE id = ?").run(approval.id);
    logAudit(contract.id, actingUser, "approval_rejected", `${actingUser.name} rejected this contract.${comment ? ` Comment: ${comment}` : ""}`);
    sendMail({
      to: requester.email,
      subject: `Approval rejected: ${contract.name}`,
      text: `${actingUser.name} rejected "${contract.name}" during internal approval.${comment ? ` Comment: ${comment}` : ""} It can't be sent until you start a new approval request.`,
    });
    return getApprovalWithSteps(approval.id);
  }

  db.prepare("UPDATE contract_approval_steps SET status = 'approved', comment = ?, decided_at = datetime('now') WHERE id = ?").run(
    comment || null,
    step.id
  );
  logAudit(contract.id, actingUser, "approval_step_approved", `${actingUser.name} approved this contract.${comment ? ` Comment: ${comment}` : ""}`);

  const { currentStep } = getApprovalWithSteps(approval.id);
  if (currentStep) {
    notifyCurrentApprover(contract, approval.id);
  } else {
    db.prepare("UPDATE contract_approvals SET status = 'approved', decided_at = datetime('now') WHERE id = ?").run(approval.id);
    logAudit(contract.id, null, "approval_completed", "All required approvers signed off — this contract can now be sent for signature.");
    sendMail({
      to: requester.email,
      subject: `Approved: ${contract.name}`,
      text: `Every approver signed off on "${contract.name}". You can now send it for signature.`,
    });
  }
  return getApprovalWithSteps(approval.id);
}

function cancelApproval(approval) {
  if (approval.status !== "pending") {
    const err = new Error("Only an approval request that's still in progress can be canceled.");
    err.status = 409;
    throw err;
  }
  db.prepare("UPDATE contract_approvals SET status = 'canceled', decided_at = datetime('now') WHERE id = ?").run(approval.id);
}

// The one gate routes/contracts.js's POST /:id/send needs to check.
// No approval chain at all → always fine (opt-in feature, no behavior
// change for a contract that never requested one). An approved chain
// only counts if the contract's body hasn't changed since — editing
// after approval and sending without asking again would defeat the
// entire point of a review step.
function canSend(contract) {
  const approval = getLatestApproval(contract.id);
  if (!approval) return { ok: true };
  if (approval.status === "approved") {
    if (approval.content_hash !== contract.content_hash) {
      return { ok: false, reason: "This contract was edited after it was approved — request internal approval again before sending." };
    }
    return { ok: true };
  }
  if (approval.status === "canceled" || approval.status === "rejected") {
    return { ok: true };
  }
  // status === "pending"
  const { currentStep } = getApprovalWithSteps(approval.id);
  return {
    ok: false,
    reason: currentStep
      ? `This contract needs internal approval before it can be sent — waiting on ${currentStep.approver_name}.`
      : "This contract needs internal approval before it can be sent.",
  };
}

module.exports = {
  getLatestApproval,
  getApprovalWithSteps,
  createApprovalChain,
  decideStep,
  cancelApproval,
  canSend,
};
