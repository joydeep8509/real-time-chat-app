export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Resource not found." });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const message =
    status >= 500 ? "Internal server error." : err.message || "Request failed.";

  if (status >= 500) {
    console.error("[http] Unhandled error:", err);
  }

  res.status(status).json({ error: message });
}
