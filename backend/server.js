const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const rateLimit = require("express-rate-limit");

// Resolve the backend environment file relative to this server, not the shell's
// current working directory. This also makes GEMINI_API_KEY available when the
// process is started from the repository root or a process manager.
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// Fail closed if critical secrets are missing
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("FATAL: JWT_SECRET must be set to at least 32 characters.");
  process.exit(1);
}

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  // Public page rendering makes several read-only API calls per visit; throttle writes,
  // but never make normal content reads disappear for all visitors sharing one IP.
  skip: (req) => ["GET", "HEAD", "OPTIONS"].includes(req.method),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later." },
});

// Middleware
const allowedOrigins = new Set(
  (process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),
);
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  next();
});
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, "")))
        return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Health checks remain available to deploy/restart monitors even during API throttling.
app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "degraded",
    database: databaseConnected ? "connected" : "disconnected",
    timestamp: new Date(),
  });
});

// Apply rate limiting to all API routes
app.use("/api/", apiLimiter);

// Static uploads directory
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    maxAge: "1y",
    immutable: true,
    fallthrough: false,
  }),
);

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/equipments", require("./routes/equipments"));
app.use("/api/public", require("./routes/public"));
app.use("/api/settings", require("./routes/settings"));
app.use("/api/contact", require("./routes/contact"));
app.use("/api/media", require("./routes/media"));

// Return upload validation failures as JSON instead of Express's HTML error page.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ error: "Images must be smaller than 15 MB." });
  }
  if (
    err.name === "MulterError" ||
    /valid image file/i.test(err.message || "")
  ) {
    return res.status(400).json({ error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ error: "Request body contains invalid JSON." });
  }
  if (err.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ error: err.message });
  }
  console.error("Unhandled API error:", err.message);
  return res.status(500).json({ error: "The request could not be completed." });
});

// Connect to MongoDB and start server
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/millennium_blog";

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB successfully.");
    app.listen(PORT, () => {
      console.log(`Backend server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
