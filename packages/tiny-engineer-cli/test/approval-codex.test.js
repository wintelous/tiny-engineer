import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { WebSocketServer } from "ws";

import { permissionAnimation } from "../src/integrations/codex/approval.js";

const pending = { type: "active", activeFlags: ["waitingOnApproval"] };
const running = { type: "active", activeFlags: [] };

async function appServer(t, onRead) {
  const dir = mkdtempSync(join(existsSync("/tmp") ? "/tmp" : tmpdir(), "te-codex-"));
  const socketPath = join(dir, "control.sock");
  const server = createServer();
  const sockets = new WebSocketServer({ server });
  t.after(() => {
    for (const ws of sockets.clients) ws.terminate();
    sockets.close();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  sockets.on("connection", (ws) => {
    const send = (message) => ws.send(JSON.stringify(message));
    ws.on("message", (raw) => {
      const { method, id, params } = JSON.parse(raw.toString());
      if (method === "initialize") return send({ id, result: {} });
      if (method === "initialized") return;
      assert.equal(method, "thread/read");
      assert.deepEqual(params, { threadId: "test-session", includeTurns: false });
      onRead((status, threadId = params.threadId) => {
        send({ id, result: { thread: { id: threadId, status } } });
      }, ws);
    });
  });
  server.listen(socketPath);
  await once(server, "listening");
  return { socketPath, delayMs: 120, pollMs: 10 };
}

test("attention requires a fresh confirmation after the delay", async (t) => {
  const checks = [];
  const options = await appServer(t, (reply) => {
    checks.push(performance.now());
    reply(pending);
  });
  const start = performance.now();
  assert.equal(await permissionAnimation("test-session", options), "attention");
  assert.ok(checks.length >= 2);
  assert.ok(checks.at(-1) - start >= options.delayMs);
});

test("an approval that clears during the delay cancels speech even if the command keeps running", async (t) => {
  let count = 0;
  const options = await appServer(t, (reply) => reply(count++ === 0 ? pending : running));
  assert.equal(await permissionAnimation("test-session", options), null);
  assert.equal(count, 2);
});

test("a denial or interruption clears the wait immediately", async (t) => {
  const options = await appServer(t, (reply, ws) => {
    reply(pending);
    ws.send(JSON.stringify({
      method: "thread/status/changed",
      params: { threadId: "test-session", status: { type: "idle" } },
    }));
  });
  assert.equal(await permissionAnimation("test-session", options), null);
});

for (const [reason, status, id] of [
  ["automatic approval", running],
  ["waiting for input", { type: "active", activeFlags: ["waitingOnUserInput"] }],
  ["private desktop thread", { type: "notLoaded" }],
  ["a different thread", pending, "another-session"],
  ["malformed flags", { type: "active", activeFlags: "waitingOnApproval" }],
]) {
  test(`stays silent for ${reason}`, async (t) => {
    const options = await appServer(t, (reply) => reply(status, id));
    assert.equal(await permissionAnimation("test-session", options), null);
  });
}

test("an unavailable or disconnected server stays silent", async (t) => {
  const options = await appServer(t, (_, ws) => ws.close());
  assert.equal(await permissionAnimation("test-session", options), null);
  assert.equal(await permissionAnimation("test-session", {
    ...options, socketPath: join(options.socketPath, "missing"),
  }), null);
});
