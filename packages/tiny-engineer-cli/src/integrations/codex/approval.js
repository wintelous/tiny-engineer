import { connect } from "node:net";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

import { userCodexHooksPath } from "./install.js";

// Resolve the user's socket before the CLI loads any project dotenv overrides.
const CONTROL_SOCKET = join(dirname(userCodexHooksPath()), "app-server-control", "app-server-control.sock");
const DELAY_MS = 10_000;
const POLL_MS = 1_000;

function waiting(status) {
  return status?.type === "active" && Array.isArray(status.activeFlags) &&
    status.activeFlags.includes("waitingOnApproval");
}

/**
 * Codex runs PermissionRequest asynchronously, before it routes the decision.
 * Only a confirmed wait for approval warrants speech. A long-running tool,
 * an unavailable server or a thread owned by a private client stays quiet.
 *
 * @param {unknown} threadId
 * @param {{socketPath?: string, delayMs?: number, pollMs?: number}} [options]
 * @returns {Promise<"attention" | null>}
 */
export async function permissionAnimation(threadId, options = {}) {
  if (typeof threadId !== "string" || !threadId.trim()) return null;
  const { socketPath = CONTROL_SOCKET, delayMs = DELAY_MS, pollMs = POLL_MS } = options;
  const deadline = performance.now() + delayMs;
  // Give the app server time to surface the prompt before checking its flag.
  await sleep(Math.min(pollMs, delayMs));

  try {
    const { default: WebSocket } = await import("ws");
    // Use only the existing local socket. Never start, resume or approve a thread.
    const ws = new WebSocket("ws://localhost/", {
      createConnection: () => connect({ path: socketPath }),
      perMessageDeflate: false,
      maxPayload: 1024 * 1024,
    });
    return await new Promise((resolve) => {
      let id = 1;
      let timer;
      let finalCheck = false;
      let finished = false;
      const timeout = setTimeout(() => finish(null), Math.max(0, deadline - performance.now()) + 1500);

      function finish(anim) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        clearTimeout(timeout);
        ws.terminate();
        resolve(anim);
      }

      function send(message) {
        ws.send(JSON.stringify(message));
      }

      function check() {
        if (finished || ws.readyState !== WebSocket.OPEN) return finish(null);
        finalCheck = performance.now() >= deadline;
        send({ id: ++id, method: "thread/read", params: { threadId, includeTurns: false } });
      }

      ws.once("error", () => finish(null));
      ws.once("close", () => finish(null));
      ws.once("open", () => send({
        id, method: "initialize", params: { clientInfo: { name: "tiny_engineer", version: "1" } },
      }));
      ws.on("message", (data) => {
        if (finished) return;
        try {
          const message = JSON.parse(data.toString());
          if (message.method === "thread/status/changed" && message.params?.threadId === threadId) {
            if (!waiting(message.params.status)) finish(null);
            return;
          }
          if (message.method || message.id !== id) return;
          if (!message.result || message.error) return finish(null);
          if (id === 1) {
            send({ method: "initialized" });
            return check();
          }
          const thread = message.result.thread;
          if (thread?.id !== threadId || !waiting(thread.status)) return finish(null);
          if (finalCheck) return finish("attention");
          // A metadata-only read doesn't subscribe to notifications. Recheck
          // the flag so a later request doesn't usually inherit an old timer.
          timer = setTimeout(check, Math.min(pollMs, Math.ceil(deadline - performance.now())));
        } catch {
          finish(null);
        }
      });
    });
  } catch {
    return null;
  }
}
