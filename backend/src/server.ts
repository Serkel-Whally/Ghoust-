import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import listingsRouter from "./routes/listings";
import authRouter from "./routes/auth";
import vaultRouter from "./routes/vault";
import connectRouter from "./routes/connect";
import verificationRouter from "./routes/verification";
import spotlightRouter from "./routes/spotlight";
import spotlightRouter from "./routes/spotlight";
import { notFound } from "./middleware/notFound";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: frontendUrl.split(",").map((origin) => origin.trim()), credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "ghoust-api",
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? "connected" : "not-connected"
  });
});

app.get("/api", (_req, res) => {
  res.json({ name: "Ghoust API", message: "Access another side of the market.", version: "0.2.0" });
});

app.use("/api/auth", authRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/vault", vaultRouter);
app.use("/api/connect", connectRouter);
app.use("/api/verification", verificationRouter);
app.use("/api/spotlight", spotlightRouter);
app.use("/api/spotlight", spotlightRouter);
app.use(notFound);
app.use(errorHandler);

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri) {
    await mongoose.connect(mongoUri);
    console.info("Connected to MongoDB.");
  } else {
    console.warn("MONGODB_URI is not configured; marketplace endpoints require a database.");
  }

  app.listen(port, () => console.info(`Ghoust API listening on port ${port}`));
}

start().catch((error: unknown) => {
  console.error("Unable to start Ghoust API:", error);
  process.exit(1);
});
