// Cursor-based pagination over an id-ordered result set, per the
// brief: `limit` (max 100) + `starting_after` (an opaque cursor, which
// is just the last-seen row's id — base64'd so it isn't a bare
// integer a caller might try to "guess ahead" or "guess behind" with,
// even though nothing here would actually be unsafe if they did).
const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;

function encodeCursor(id) {
  return Buffer.from(String(id), "utf8").toString("base64url");
}

function decodeCursor(cursor) {
  try {
    const id = Number(Buffer.from(String(cursor), "base64url").toString("utf8"));
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch (err) {
    return null;
  }
}

function parseLimit(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(n, MAX_LIMIT);
}

// `rows` must already be ordered by id ASC and fetched with limit+1 so
// has_more can be determined without a second COUNT query.
function buildPage(rows, limit) {
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  return {
    data: page,
    has_more: hasMore,
    next_cursor: page.length ? encodeCursor(page[page.length - 1].id) : null,
  };
}

module.exports = { MAX_LIMIT, DEFAULT_LIMIT, encodeCursor, decodeCursor, parseLimit, buildPage };
