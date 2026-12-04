const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { handleHealthRequest, probe } = require("../health");

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

test("the health endpoint answers GET /healthz and nothing else", async (t) => {
  const server = await listen((req, res) => {
    if (handleHealthRequest(req, res)) return;
    res.writeHead(404);
    res.end();
  });
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  const ok = await fetch(`${base}/healthz`);
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { status: "ok" });
  assert.equal((await fetch(`${base}/healthz`, { method: "POST" })).status, 404);
  assert.equal((await fetch(`${base}/healthz/extra`)).status, 404);
});

test("the probe passes only for a healthy bridge", async (t) => {
  const healthy = await listen((req, res) => {
    if (!handleHealthRequest(req, res)) res.writeHead(404).end();
  });
  const missing = await listen((req, res) => res.writeHead(404).end());
  t.after(() => healthy.close());

  assert.equal(await probe({ port: healthy.address().port }), true);
  assert.equal(await probe({ port: missing.address().port }), false);

  const closedPort = missing.address().port;
  await new Promise((resolve) => missing.close(resolve));
  assert.equal(await probe({ port: closedPort, timeoutMs: 500 }), false);
});

test("the probe fails when the bridge stops responding", async (t) => {
  const hung = await listen(() => {});
  t.after(() => {
    hung.closeAllConnections();
    hung.close();
  });

  assert.equal(await probe({ port: hung.address().port, timeoutMs: 200 }), false);
});
