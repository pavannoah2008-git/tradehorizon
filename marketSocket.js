import { WebSocketServer, WebSocket } from "ws";

// Sets up:
//  - an upstream connection to Finnhub's real-time trade WebSocket
//  - a local WebSocket server that the frontend connects to
// Live trades received from Finnhub are relayed straight to all connected
// frontend clients, so the browser never needs the API key.
export function attachMarketSocket(httpServer) {
  const watchlist = (process.env.WATCHLIST || "AAPL,TSLA,AMZN,GOOGL,MSFT,NVDA,META,NFLX")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws/market" });
  const clients = new Set();

  wss.on("connection", (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify({ type: "hello", watchlist }));
    ws.on("close", () => clients.delete(ws));
  });

  function broadcast(payload) {
    const msg = JSON.stringify(payload);
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  }

  function connectUpstream() {
    const key = process.env.FINNHUB_API_KEY;
    if (!key || key === "your_finnhub_api_key_here") {
      console.warn("FINNHUB_API_KEY not set — live WebSocket price relay disabled.");
      return;
    }

    const upstream = new WebSocket(`wss://ws.finnhub.io?token=${key}`);

    upstream.on("open", () => {
      console.log("Connected to Finnhub live trade feed.");
      watchlist.forEach((symbol) => {
        upstream.send(JSON.stringify({ type: "subscribe", symbol }));
      });
    });

    upstream.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "trade" && Array.isArray(msg.data)) {
          msg.data.forEach((tick) => {
            broadcast({ type: "tick", symbol: tick.s, price: tick.p, volume: tick.v, time: tick.t });
          });
        }
      } catch (err) {
        console.error("Failed to parse upstream market message:", err.message);
      }
    });

    upstream.on("close", () => {
      console.warn("Finnhub feed disconnected. Reconnecting in 5s...");
      setTimeout(connectUpstream, 5000);
    });

    upstream.on("error", (err) => {
      console.error("Finnhub feed error:", err.message);
      upstream.close();
    });
  }

  connectUpstream();
  return wss;
}
