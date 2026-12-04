// Docker HEALTHCHECK entry point: exits 0 when the bridge answers /healthz.
const { probe } = require("./health");

probe({
  port: Number.parseInt(process.env.PORT || "8080", 10),
  ssl: process.env.USE_SSL === "true",
}).then((healthy) => process.exit(healthy ? 0 : 1));
