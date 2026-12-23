import Stripe from "stripe";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";

const orders = () => getDB().collection("orders");
const payments = () => getDB().collection("payments");
const products = () => getDB().collection("products");

export const fulfillPaidSession = async (session: Stripe.Checkout.Session) => {
  const orderId = session.metadata?.orderId;
  if (!orderId || !ObjectId.isValid(orderId)) return;
  if (session.payment_status !== "paid") return;

  const order = await orders().findOne({
    _id: new ObjectId(orderId),
    stripeSessionId: session.id,
  });
  if (!order) return;

  const now = new Date();

  if (
    session.amount_total !== Math.round(order.total * 100) ||
    session.currency !== order.currency
  ) {
    console.error(`Payment amount mismatch for order ${orderId}`);
    await orders().updateOne(
      { _id: order._id, paymentStatus: "pending" },
      { $set: { paymentStatus: "failed", orderStatus: "cancelled", updatedAt: now } }
    );
    return;
  }

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? session.id);

  await payments().updateOne(
    { transactionId },
    {
      $setOnInsert: {
        orderId: order._id,
        buyerId: order.buyerId,
        transactionId,
        gateway: "stripe",
        sessionId: session.id,
        amount: order.total,
        currency: order.currency,
        status: "paid",
        validatedAt: now,
        gatewayDetails: {
          paymentStatus: session.payment_status,
          paymentMethodTypes: session.payment_method_types ?? [],
          amountTotalCents: session.amount_total,
        },
        createdAt: now,
      },
    },
    { upsert: true }
  );

  const result = await orders().updateOne(
    { _id: order._id, paymentStatus: "pending" },
    {
      $set: {
        paymentStatus: "paid",
        orderStatus: "completed",
        paidAt: now,
        updatedAt: now,
      },
    }
  );

  if (result.modifiedCount === 1) {
    await products().bulkWrite(
      order.items.map((item: { productId: ObjectId; quantity: number }) => ({
        updateOne: {
          filter: { _id: item.productId },
          update: { $inc: { totalSales: item.quantity } },
        },
      }))
    );
  }
};

export const handleStripeEvent = async (event: Stripe.Event) => {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfillPaidSession(event.data.object);
      break;

    case "checkout.session.expired":
      await orders().updateOne(
        { stripeSessionId: event.data.object.id, paymentStatus: "pending" },
        {
          $set: {
            paymentStatus: "cancelled",
            orderStatus: "cancelled",
            updatedAt: new Date(),
          },
        }
      );
      break;

    case "checkout.session.async_payment_failed":
      await orders().updateOne(
        { stripeSessionId: event.data.object.id, paymentStatus: "pending" },
        {
          $set: {
            paymentStatus: "failed",
            orderStatus: "cancelled",
            updatedAt: new Date(),
          },
        }
      );
      break;

    default:
      break;
  }
};