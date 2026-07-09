import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";

import authRoutes from "./routes/auth.js";
import marketRoutes from "./routes/market.js";
import tradeRoutes from "./routes/trade.js";
import { attachMarketSocket } from "./marketSocket.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

// Same-origin now (frontend + backend are one service), so CORS is mostly a
// no-op in production. Kept for local dev flexibility.
app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true, service: "tradehorizon" }));

app.use("/api/auth", authRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/trade", tradeRoutes);

// Serve the built React app (created by `npm run build` in /frontend).
const clientDist = path.join(__dirname, "frontend", "dist");
app.use(express.static(clientDist));

// Any route that isn't an /api or /ws route falls through to the React app,
// so client-side routing (react-router) works on refresh/direct links.
app.get(/^(?!\/api|\/ws).*/, (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

const server = http.createServer(app);
attachMarketSocket(server);

server.listen(PORT, () => {
  console.log(`TradeHorizon running on port ${PORT}`);
  console.log(`WebSocket relay available at ws://localhost:${PORT}/ws/market`);
});
