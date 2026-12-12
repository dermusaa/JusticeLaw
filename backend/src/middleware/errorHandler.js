// 404 + centralized error handling. Never leaks details in production.

export function notFound(_req, res) {
  res.status(404).json({ error: "Not found" });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // body-parser errors (malformed JSON, too large) carry a 4xx status; never echo internals.
  if (err.code === "P2034") return res.status(409).json({ error: "A record changed. Refresh and try again." });
  const status = err.status || err.statusCode || 500;
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body." });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body too large." });
  if (status >= 500) console.error("Request failed", { name: err.name, code: err.code });
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message,
  });
}
