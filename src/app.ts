import express from "express";
import cors from "cors";
import { env } from "./config/env";
import routes from "./routes";
import { notFound } from "./middlewares/notFound";
import { errorHandler } from "./middlewares/errorHandler";
import { stripeWebhook } from "./modules/payments/stripeWebhook.controller";

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

app.post(
  "/api/v1/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "PixelMart API is running" });
});
app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

export default app;