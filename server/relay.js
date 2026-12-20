/* Study Hub relay (Cloudflare Worker). One room per link code: it keeps the newest shared
   data for that code and passes "open this link" from a controller to the PC. No secrets. */
import { DurableObject } from "cloudflare:workers";

const MAX_MESSAGE = 100_000; // characters; the shared data is normally under 5,000
const MAX_DEVICES = 10;

const trySend = (ws, message) => {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // That device just left.
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Answered by Cloudflare without waking the room, so idle links cost nothing.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request) {
    if (this.ctx.getWebSockets().length >= MAX_DEVICES) return new Response("Too many devices", { status: 429 });
    const role = new URL(request.url).searchParams.get("role") === "pc" ? "pc" : "controller";
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ since: Date.now() });
    trySend(server, { t: "hello", data: (await this.ctx.storage.get("data")) ?? null, pcs: this.pcs().length });
    this.tellPeers();
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Connected PCs, newest first. */
  pcs(leaving) {
    return this.ctx.getWebSockets("pc")
      .filter((ws) => ws !== leaving && ws.readyState === WebSocket.OPEN)
      .sort((a, b) => b.deserializeAttachment().since - a.deserializeAttachment().since);
  }

  tellPeers(leaving) {
    const message = { t: "peers", pcs: this.pcs(leaving).length };
    for (const ws of this.ctx.getWebSockets()) if (ws !== leaving) trySend(ws, message);
  }

  async webSocketMessage(ws, text) {
    if (typeof text !== "string" || text.length > MAX_MESSAGE) return ws.close(1009, "too large");
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return ws.close(1003, "not JSON");
    }
    if (message?.t === "state" && message.data && typeof message.data === "object") {
      await this.ctx.storage.put("data", message.data);
      for (const other of this.ctx.getWebSockets()) if (other !== ws) trySend(other, { t: "state", data: message.data });
    } else if (message?.t === "open") {
      // Only the newest PC, so two open hub tabs don't both open the link.
      const pc = this.pcs()[0];
      if (pc) trySend(pc, { t: "open", id: message.id, url: message.url });
    } else if (message?.t === "ack") {
      for (const other of this.ctx.getWebSockets("controller")) trySend(other, { t: "ack", id: message.id, ok: message.ok === true });
    }
  }

  webSocketClose(ws) {
    this.tellPeers(ws);
  }

  webSocketError(ws) {
    this.tellPeers(ws);
  }
}

const allowedOrigin = (origin, site) => origin === site || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? "");

export default {
  fetch(request, env) {
    const code = /^\/room\/([A-HJ-KMNP-Z2-9]{12})$/.exec(new URL(request.url).pathname)?.[1];
    if (!code) return new Response("Not found", { status: 404 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    if (!allowedOrigin(request.headers.get("Origin"), env.SITE)) return new Response("Forbidden", { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(code)).fetch(request);
  },
};
