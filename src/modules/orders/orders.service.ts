import { ObjectId } from "mongodb";
import { env } from "../../config/env";
import { getDB } from "../../config/db";
import { stripe } from "../../config/stripe";
import { ApiError } from "../../utils/ApiError";
import { fulfillPaidSession } from "../payments/payments.service";
import { Order, OrderItem } from "./orders.model";
import { Product } from "../products/products.model";

const orders = () => getDB().collection("orders");

const COMMISSION_RATE = 0.1;
const toCents = (n: number) => Math.round(n * 100);

const HIDE_PRIVATE = { stripeSessionId: 0 } as const;

export const createCheckoutSession = async (
  user: { id: string; name: string; email: string },
  input: Record<string, unknown>
) => {
  const ids = Array.isArray(input.productIds)
    ? [...new Set(input.productIds.map(String))]
    : [];
  if (ids.length === 0 || ids.length > 20) {
    throw new ApiError(400, "Your cart must have between 1 and 20 products");
  }
  if (!ids.every((id) => ObjectId.isValid(id))) {
    throw new ApiError(400, "Invalid product in cart");
  }
  const objectIds = ids.map((id) => new ObjectId(id));
  const buyerId = new ObjectId(user.id);

  const products = await getDB()
    .collection<Product>("products")
    .find({ _id: { $in: objectIds }, status: "approved" })
    .toArray();
  if (products.length !== ids.length) {
    throw new ApiError(
      400,
      "Some products in your cart are no longer available. Please review your cart."
    );
  }
  if (products.some((p) => p.sellerId.equals(buyerId))) {
    throw new ApiError(400, "You cannot buy your own product");
  }

  const alreadyOwned = await orders().findOne({
    buyerId,
    paymentStatus: "paid",
    "items.productId": { $in: objectIds },
  });
  if (alreadyOwned) {
    throw new ApiError(409, "You have already purchased one of these products");
  }

  let subtotalC = 0;
  let totalC = 0;
  const items: OrderItem[] = products.map((p) => {
    const priceC = toCents(p.price);
    const finalC = toCents(p.finalPrice);
    const commissionC = Math.round(finalC * COMMISSION_RATE);
    subtotalC += priceC;
    totalC += finalC;
    return {
      productId: p._id!,
      sellerId: p.sellerId,
      sellerName: p.sellerName,
      name: p.name,
      thumbnail: p.thumbnail,
      fileType: p.fileType,
      price: p.price,
      finalPrice: p.finalPrice,
      quantity: 1,
      commission: commissionC / 100,
      netEarning: (finalC - commissionC) / 100,
    };
  });

  const now = new Date();
  const order: Order = {
    buyerId,
    buyerName: user.name,
    buyerEmail: user.email,
    items,
    subtotal: subtotalC / 100,
    discount: (subtotalC - totalC) / 100,
    total: totalC / 100,
    currency: "usd",
    paymentStatus: "pending",
    orderStatus: "processing",
    createdAt: now,
    updatedAt: now,
  };
  const inserted = await orders().insertOne(order);
  const orderId = inserted.insertedId;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: orderId.toString(),
      metadata: { orderId: orderId.toString(), buyerId: user.id },
      line_items: items.map((item) => ({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: toCents(item.finalPrice),
          product_data: { name: item.name, images: [item.thumbnail] },
        },
      })),
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${env.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.clientUrl}/payment/cancelled?order=${orderId.toString()}`,
    });

    await orders().updateOne(
      { _id: orderId },
      { $set: { stripeSessionId: session.id } }
    );

    if (!session.url) throw new Error("Stripe returned no checkout url");
    return { url: session.url, orderId: orderId.toString() };
  } catch (err) {
    console.error("Stripe checkout failed:", err);
    await orders().deleteOne({ _id: orderId });
    throw new ApiError(502, "Could not start the payment. Please try again.");
  }
};

export const verifyCheckout = async (userId: string, sessionId: string) => {
  const buyerId = new ObjectId(userId);
  const order = await orders().findOne({
    stripeSessionId: sessionId,
    buyerId,
  });
  if (!order) throw new ApiError(404, "Order not found");

  if (order.paymentStatus === "pending") {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid") {
      await fulfillPaidSession(session);
    } else if (session.status === "expired") {
      await orders().updateOne(
        { _id: order._id, paymentStatus: "pending" },
        {
          $set: {
            paymentStatus: "cancelled",
            orderStatus: "cancelled",
            updatedAt: new Date(),
          },
        }
      );
    }
  }

  return orders().findOne({ _id: order._id }, { projection: HIDE_PRIVATE });
};

export const listMyOrders = async (
  userId: string,
  q: Record<string, unknown>
) => {
  const page = Math.max(Math.floor(Number(q.page) || 1), 1);
  const limit = Math.min(Math.max(Math.floor(Number(q.limit) || 10), 1), 50);
  const filter = { buyerId: new ObjectId(userId) };

  const [data, total] = await Promise.all([
    orders()
      .find(filter, { projection: HIDE_PRIVATE })
      .sort({ createdAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    orders().countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
};

export const getMyOrder = async (userId: string, id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid order id");
  const order = await orders().findOne(
    { _id: new ObjectId(id), buyerId: new ObjectId(userId) },
    { projection: HIDE_PRIVATE }
  );
  if (!order) throw new ApiError(404, "Order not found");

  const payment = await getDB()
    .collection("payments")
    .findOne(
      { orderId: order._id },
      {
        projection: {
          transactionId: 1,
          gateway: 1,
          amount: 1,
          currency: 1,
          status: 1,
          validatedAt: 1,
        },
      }
    );

  return { order, payment };
};