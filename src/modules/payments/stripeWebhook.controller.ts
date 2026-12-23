import { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../../config/env";
import { stripe } from "../../config/stripe";
import { handleStripeEvent } from "./payments.service";

export const stripeWebhook = async (req: Request, res: Response) => {
  if (!env.stripeWebhookSecret) {
    res.status(503).json({ success: false, message: "Webhook is not configured" });
    return;
  }

  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string") {
    res.status(400).json({ success: false, message: "Missing signature" });
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      env.stripeWebhookSecret
    );
  } catch {
    res.status(400).json({ success: false, message: "Invalid signature" });
    return;
  }

  await handleStripeEvent(event);
  res.json({ received: true });
};