// Servidor de salas do "Amigos de Merda".
// Ele NAO conhece as regras do jogo: so entrega o index.html e repassa mensagens
// entre o anfitriao de uma sala e os convidados dela.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const MAX_ROOMS = 500, MAX_GUESTS = 30;
const INDEX = path.join(__dirname, "index.html");

const server = http.createServer((req, res) => {
  if (req.url === "/healthz") { res.writeHead(200); return res.end("ok"); }
  if (req.url === "/" || req.url.startsWith("/?")) {
    fs.readFile(INDEX, (err, buf) => {
      if (err) { res.writeHead(500); return res.end("index.html nao encontrado"); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      res.end(buf);
    });
    return;
  }
  res.writeHead(404); res.end("nao encontrado");
});

const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
const rooms = new Map(); // codigo -> { host: ws, guests: Map<cid, ws> }
let nextCid = 1;

function newCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let t = 0; t < 50; t++) {
    let s = ""; for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    if (!rooms.has(s)) return s;
  }
  return null;
}
const send = (ws, o) => { try { if (ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} };

wss.on("connection", (ws) => {
  ws.isAlive = true; ws.role = null; ws.code = null; ws.cid = null;
  ws.on("pong", () => { ws.isAlive = true; });
  ws.on("message", (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch (e) { return; }
    if (!m || typeof m !== "object") return;

    if (m.op === "host" && !ws.role) {
      if (rooms.size >= MAX_ROOMS) return send(ws, { op: "full" });
      const code = newCode(); if (!code) return send(ws, { op: "full" });
      rooms.set(code, { host: ws, guests: new Map() });
      ws.role = "host"; ws.code = code;
      return send(ws, { op: "hosted", code });
    }
    if (m.op === "join" && !ws.role) {
      const r = rooms.get(String(m.code || "").toUpperCase());
      if (!r) return send(ws, { op: "nohost" });
      if (r.guests.size >= MAX_GUESTS) return send(ws, { op: "full" });
      const cid = String(nextCid++);
      ws.role = "guest"; ws.code = String(m.code).toUpperCase(); ws.cid = cid;
      r.guests.set(cid, ws);
      send(ws, { op: "joined" });
      return send(r.host, { op: "guest-open", cid });
    }
    const r = rooms.get(ws.code); if (!r) return;
    if (ws.role === "guest" && m.op === "msg") {
      send(r.host, { op: "guest-msg", cid: ws.cid, data: m.data });
    } else if (ws.role === "host" && m.op === "to") {
      const g = r.guests.get(String(m.cid)); if (g) send(g, { op: "data", data: m.data });
    }
  });
  ws.on("close", () => {
    const r = rooms.get(ws.code); if (!r) return;
    if (ws.role === "host") {
      for (const g of r.guests.values()) { send(g, { op: "host-closed" }); try { g.close(); } catch (e) {} }
      rooms.delete(ws.code);
    } else if (ws.role === "guest") {
      r.guests.delete(ws.cid); send(r.host, { op: "guest-close", cid: ws.cid });
    }
  });
  ws.on("error", () => {});
});

// derruba conexoes mortas e mantem as vivas ativas (hospedagem gratuita fecha conexoes ociosas)
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; try { ws.ping(); } catch (e) {}
  }
}, 25000);

server.listen(PORT, () => console.log("Amigos de Merda no ar na porta " + PORT));
