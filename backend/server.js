"use strict";
/* Minimal back end for Travel Counter (no dependencies) */
/*   GET /health           -> liveness probe (used by Docker and monitors) */
/*   GET /api/config       -> environment and version */
/*   GET /api/secure-ping  -> requires "Authorization: Bearer <API_TOKEN>" */
/* The API_TOKEN comes from the environment and is never logged */
 
const http = require("node:http");
const crypto = require("node:crypto");

function createServer(options = {}) {
  const env = options.env || process.env;
  const appEnv = env.APP_ENV || "development";
  const apiToken = env.API_TOKEN || "";
  const allowedOrigin = env.ALLOWED_ORIGIN || "";
  const startedAt = Date.now();

  function corsHeaders() {
    return allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin, Vary: "Origin" } : {};
  }

  function send(res, status, body) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders()
    });
    res.end(JSON.stringify(body));
  }

  function tokenValid(header) {
    if (!apiToken) return false;
    const match = /^Bearer (.+)$/.exec(header || "");
    if (!match) return false;
    const received = Buffer.from(match[1]);
    const expected = Buffer.from(apiToken);
    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
  }

  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        ...corsHeaders()
      });
      res.end();
      return;
    }
    if (req.method !== "GET") {
      send(res, 405, { error: "method_not_allowed" });
      return;
    }

    switch (pathname) {
      case "/health":
        send(res, 200, { status: "ok", environment: appEnv, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000) });
        break;
      case "/api/config":
        send(res, 200, { environment: appEnv, version: env.APP_VERSION || "local" });
        break;
      case "/api/secure-ping":
        if (tokenValid(req.headers.authorization)) send(res, 200, { pong: true });
        else send(res, 401, { error: "unauthorized" });
        break;
      default:
        send(res, 404, { error: "not_found" });
    }
  });
}

module.exports = { createServer };

if (require.main === module) {
  if (!process.env.API_TOKEN) {
    console.error("API_TOKEN is required: set it in the .env file");
    process.exit(1);
  }
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log(`Backend listening on port ${port} (environment: ${process.env.APP_ENV || "development"})`);
  });
}
