// "Request a form or template" (B9) — a public, vote-based wishlist
// covering both forms and templates. Deliberately separate from
// services/template-requests.js (an unrelated, pre-existing single-
// suggestion AI-drafting queue for templates only) — this feature has
// no drafting workflow at all, just name/why/state/example-link,
// aggregated by vote count.
const db = require("../db");

function isWishlistAdmin(user) {
  const adminEmail = process.env.WISHLIST_ADMIN_EMAIL;
  return !!(adminEmail && user && user.email && user.email.toLowerCase() === adminEmail.toLowerCase());
}

function withVoteCount(rows) {
  return rows.map((r) => ({ ...r, voteCount: r.vote_count }));
}

// Everyone, logged in or not, can browse — matches templates.html/
// forms.html's own "browsing is open to everyone" framing. `viewerId`
// is only used to mark which rows the current viewer has already
// voted on; omit it (or pass null) for a logged-out viewer.
function listPublic({ kind, limit, viewerId } = {}) {
  const params = {};
  let where = "wr.status = 'open'";
  if (kind) {
    where += " AND wr.kind = @kind";
    params.kind = kind;
  }
  // node:sqlite's prepared statements reject a bound named parameter
  // that doesn't literally appear in the SQL text, so @limit is only
  // ever included in `params` when the LIMIT clause itself is present.
  if (limit) params.limit = limit;
  const rows = db
    .prepare(
      `SELECT wr.id, wr.kind, wr.name, wr.why, wr.state, wr.example_url, wr.created_at,
              (SELECT COUNT(*) FROM wishlist_votes v WHERE v.wishlist_request_id = wr.id) AS vote_count
       FROM wishlist_requests wr
       WHERE ${where}
       ORDER BY vote_count DESC, wr.created_at ASC
       ${limit ? "LIMIT @limit" : ""}`
    )
    .all(params);

  const votedIds = viewerId
    ? new Set(db.prepare("SELECT wishlist_request_id FROM wishlist_votes WHERE user_id = ?").all(viewerId).map((r) => r.wishlist_request_id))
    : new Set();

  return withVoteCount(rows).map((r) => ({ ...r, hasVoted: votedIds.has(r.id) }));
}

function listAdmin() {
  const rows = db
    .prepare(
      `SELECT wr.*, u.name AS requester_name, u.email AS requester_email,
              (SELECT COUNT(*) FROM wishlist_votes v WHERE v.wishlist_request_id = wr.id) AS vote_count
       FROM wishlist_requests wr
       JOIN users u ON u.id = wr.requested_by_user_id
       ORDER BY wr.status = 'open' DESC, vote_count DESC, wr.created_at ASC`
    )
    .all();
  return withVoteCount(rows);
}

const NAME_MAX_LENGTH = 120;
const WHY_MAX_LENGTH = 1000;
const URL_FORMAT = /^https?:\/\/\S+$/i;

// Creates a new open request, or — if one with the same kind and the
// same name (trimmed, case-insensitive) is already open — adds the
// submitter's vote to that one instead of creating a duplicate. Either
// way the submitter ends up with exactly one vote on the result.
function createOrVote({ userId, kind, name, why, state, exampleUrl }) {
  if (!["form", "template"].includes(kind)) {
    const err = new Error("kind must be 'form' or 'template'.");
    err.status = 400;
    throw err;
  }
  const trimmedName = String(name || "").trim();
  if (!trimmedName) {
    const err = new Error("Give it a name.");
    err.status = 400;
    throw err;
  }
  if (trimmedName.length > NAME_MAX_LENGTH) {
    const err = new Error(`Name must be ${NAME_MAX_LENGTH} characters or fewer.`);
    err.status = 400;
    throw err;
  }
  if (why && why.length > WHY_MAX_LENGTH) {
    const err = new Error(`"Why" must be ${WHY_MAX_LENGTH} characters or fewer.`);
    err.status = 400;
    throw err;
  }
  if (exampleUrl && !URL_FORMAT.test(exampleUrl.trim())) {
    const err = new Error("Example link must be a valid http(s) URL.");
    err.status = 400;
    throw err;
  }

  const existing = db
    .prepare("SELECT * FROM wishlist_requests WHERE kind = ? AND status = 'open' AND LOWER(name) = LOWER(?)")
    .get(kind, trimmedName);

  const targetId = existing
    ? existing.id
    : db
        .prepare(
          "INSERT INTO wishlist_requests (kind, name, why, state, example_url, requested_by_user_id) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(kind, trimmedName, why || null, state || null, exampleUrl || null, userId).lastInsertRowid;

  // INSERT OR IGNORE: resubmitting something you already requested
  // just confirms your existing vote rather than erroring.
  db.prepare("INSERT OR IGNORE INTO wishlist_votes (wishlist_request_id, user_id) VALUES (?, ?)").run(targetId, userId);

  return { request: db.prepare("SELECT * FROM wishlist_requests WHERE id = ?").get(targetId), wasExisting: !!existing };
}

// Toggles the caller's own vote on an existing request — the upvote
// button on the "Most Requested" widgets and the full board both use
// this rather than resubmitting the whole form.
function toggleVote(requestId, userId) {
  const request = db.prepare("SELECT * FROM wishlist_requests WHERE id = ?").get(requestId);
  if (!request) {
    const err = new Error("Request not found.");
    err.status = 404;
    throw err;
  }
  const existing = db.prepare("SELECT 1 FROM wishlist_votes WHERE wishlist_request_id = ? AND user_id = ?").get(requestId, userId);
  if (existing) {
    db.prepare("DELETE FROM wishlist_votes WHERE wishlist_request_id = ? AND user_id = ?").run(requestId, userId);
  } else {
    db.prepare("INSERT INTO wishlist_votes (wishlist_request_id, user_id) VALUES (?, ?)").run(requestId, userId);
  }
  const voteCount = db.prepare("SELECT COUNT(*) AS c FROM wishlist_votes WHERE wishlist_request_id = ?").get(requestId).c;
  return { voted: !existing, voteCount };
}

function setStatus(requestId, status, adminNotes) {
  if (!["open", "fulfilled", "dismissed"].includes(status)) {
    const err = new Error("status must be 'open', 'fulfilled', or 'dismissed'.");
    err.status = 400;
    throw err;
  }
  db.prepare("UPDATE wishlist_requests SET status = ?, admin_notes = ? WHERE id = ?").run(status, adminNotes || null, requestId);
  return db.prepare("SELECT * FROM wishlist_requests WHERE id = ?").get(requestId);
}

module.exports = { isWishlistAdmin, listPublic, listAdmin, createOrVote, toggleVote, setStatus };
