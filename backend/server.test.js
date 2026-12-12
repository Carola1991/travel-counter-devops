"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("./server");

const TOKEN = "test-token";
let server;
let base;

test.before(async () => {
  server = createServer({ env: { API_TOKEN: TOKEN, APP_ENV: "test", ALLOWED_ORIGIN: "http://localhost:8080" } });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

test("GET /health answers 200 with status ok", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(body.environment, "test");
});

test("GET /api/config returns the environment", async () => {
  const body = await (await fetch(`${base}/api/config`)).json();
  assert.equal(body.environment, "test");
});

test("CORS header uses the configured origin", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:8080");
});

test("secure-ping rejects requests without token", async () => {
  assert.equal((await fetch(`${base}/api/secure-ping`)).status, 401);
});

test("secure-ping rejects a wrong token", async () => {
  const res = await fetch(`${base}/api/secure-ping`, { headers: { Authorization: "Bearer wrong" } });
  assert.equal(res.status, 401);
});

test("secure-ping accepts the right token", async () => {
  const res = await fetch(`${base}/api/secure-ping`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  assert.equal(res.status, 200);
});

test("unknown path returns 404 and other methods return 405", async () => {
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  assert.equal((await fetch(`${base}/health`, { method: "POST" })).status, 405);
});
