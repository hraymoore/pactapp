// The one consistent error shape every /v1 response uses, per the
// brief: { error: { type, code, message, request_id, doc_url } }.
// Never leaks a stack trace, and routes/api-v1.js never returns 403
// for "this exists but isn't yours" — that's 404, so a caller can't
// learn anything about another org's data by trying IDs.
function apiError(req, res, status, code, message, extra) {
  const type =
    status === 400 ? "invalid_request_error" :
    status === 401 ? "authentication_error" :
    status === 403 ? "permission_error" :
    status === 404 ? "not_found_error" :
    status === 409 ? "conflict_error" :
    status === 412 ? "precondition_failed_error" :
    status === 422 ? "validation_error" :
    status === 429 ? "rate_limit_error" :
    "api_error";
  res.status(status).json({
    error: {
      type,
      code,
      message,
      request_id: req.requestId,
      doc_url: `https://www.pactappstore.com/developers#error-${code}`,
      ...extra,
    },
  });
}

module.exports = { apiError };
