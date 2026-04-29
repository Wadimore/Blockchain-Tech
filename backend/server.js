require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const routes = require("./routes");
const fabricService = require("./services/fabricService");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  next();
});

const corsAllowlist = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
  : ["http://localhost:3000", "http://localhost:5173"];

app.use(cors({
  origin: (origin, callback) => {
    // requests tanpa origin (mobile native, curl) — izinkan
    if (!origin) return callback(null, true);
    if (corsAllowlist.includes(origin)) return callback(null, true);
    // di luar production: izinkan semua origin lokal (localhost, 127.x, 192.168.x)
    if (process.env.NODE_ENV !== "production" &&
        /^https?:\/\/(localhost|127\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    callback(new Error(`CORS not allowed: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "ngrok-skip-browser-warning"],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/web/auth", rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: "Terlalu banyak percobaan, coba lagi nanti" },
}));
app.use("/api/auth", rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: "Terlalu banyak percobaan, coba lagi nanti" },
}));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Medical Blockchain API berjalan",
    version: "2.0.0",
    fabric: {
      channel: process.env.FABRIC_CHANNEL_NAME,
      chaincode: process.env.FABRIC_CHAINCODE_NAME,
    },
  });
});

app.use("/api", routes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint tidak ditemukan" });
});

app.use((err, req, res, next) => {
  console.error("[Server] Error:", err.stack);
  res.status(500).json({ success: false, message: "Terjadi kesalahan server" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n========================================`);
  console.log(` Medical Blockchain API running on port ${PORT}`);
  console.log(` http://localhost:${PORT}`);
  console.log(`========================================\n`);
});

process.on("SIGINT", async () => {
  console.log("\n[Server] Shutting down...");
  await fabricService.disconnect();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await fabricService.disconnect();
  process.exit(0);
});
