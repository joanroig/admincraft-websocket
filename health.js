const http = require("http");
const https = require("https");

const HEALTH_PATH = "/healthz";

/// Answers the liveness probe. It reports only that the bridge process is
/// serving requests, never the Minecraft server's state, so a stopped game
/// server does not make Docker restart or flag the bridge.
function handleHealthRequest(req, res) {
  if (req.method !== "GET" || req.url !== HEALTH_PATH) return false;
  res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end('{"status":"ok"}');
  return true;
}

/// Requests the health endpoint on this host. Resolves true only for a 200.
function probe({ port = 8080, ssl = false, timeoutMs = 3000 } = {}) {
  const client = ssl ? https : http;
  return new Promise((resolve) => {
    const req = client.get(
      {
        host: "127.0.0.1",
        port,
        path: HEALTH_PATH,
        timeout: timeoutMs,
        // The bridge's own certificate is usually self-signed and the probe
        // never leaves the container, so it is not verified here.
        rejectUnauthorized: false,
      },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      },
    );
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(false));
  });
}

module.exports = { HEALTH_PATH, handleHealthRequest, probe };
