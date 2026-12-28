// Custom Next.js server with WebSocket support for SSH terminal.
// Run via package.json scripts which pass --experimental-strip-types so
// Node 22.6+ can import the .ts bridge directly. NODE_ENV defaults to
// "development" when not set externally.
import { createServer } from "http";
import { parse } from "url";

import next from "next";
import { WebSocketServer } from "ws";

import { validateSessionFromCookies, attachSshSession } from "./src/lib/server/ssh-bridge.ts";

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = process.env.npm_lifecycle_event === "start" ? "production" : "development";
}

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "localhost";
const port = parseInt(process.env.PORT ?? "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

const upgradeHandler = app.getUpgradeHandler();

const wss = new WebSocketServer({ noServer: true });

const SITE_ORIGIN = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").origin;
  } catch {
    return null;
  }
})();

/**
 * Cross-site WebSocket hijacking guard. Browsers always send `Origin` on a
 * WebSocket handshake and a page cannot forge it, so the socket is accepted
 * only when it was opened by this site: the origin's host must equal the Host
 * header (nginx forwards `$host`, which covers www and apex) or match
 * NEXT_PUBLIC_SITE_URL exactly. A missing or malformed origin is rejected.
 */
function isAllowedWsOrigin(req) {
  const origin = req.headers.origin;
  if (!origin || origin === "null") return false;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (SITE_ORIGIN && url.origin === SITE_ORIGIN) return true;
  return Boolean(req.headers.host) && url.host === req.headers.host;
}

const httpServer = createServer((req, res) => {
  const parsedUrl = parse(req.url ?? "/", true);
  handle(req, res, parsedUrl);
});

httpServer.on("upgrade", async (req, socket, head) => {
  const url = req.url ?? "";

  if (!url.startsWith("/api/ssh/ws")) {
    upgradeHandler(req, socket, head);
    return;
  }

  // Reject before touching the session so a foreign page learns nothing.
  if (!isAllowedWsOrigin(req)) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }

  const session = await validateSessionFromCookies(req.headers.cookie).catch(() => null);

  if (!session) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    attachSshSession(ws, session.user.id, session.supabase);
  });
});

httpServer.listen(port, hostname, () => {
  console.log(`> Ready on http://${hostname}:${port} [${process.env.NODE_ENV}]`);
});
