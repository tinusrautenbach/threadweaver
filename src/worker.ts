#!/usr/bin/env bun
import { Hono } from "hono";

const app = new Hono();
const workerId = process.env.WORKER_ID || "unknown";

app.get("/health", (c) => {
  return c.json({ status: "ok", worker: workerId });
});

app.get("/version", (c) => {
  const tool = c.req.query("tool") || "bun";
  let version = "unknown";

  try {
    if (tool === "bun") {
      version = Bun.version;
    } else if (tool === "node") {
      version = process.version;
    }
  } catch {
    version = "unknown";
  }

  return c.json({ version });
});

const port = 3000;
console.log(`Worker ${workerId} listening on port ${port}`);

export default {
  port,
  fetch: app.fetch,
};
