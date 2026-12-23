import { getDB } from "../../config/db";

export const ensureOrderIndexes = async () => {
  const db = getDB();
  await db.collection("orders").createIndexes([
    { key: { buyerId: 1, createdAt: -1 } },
    { key: { "items.sellerId": 1, paymentStatus: 1, createdAt: -1 } },
    { key: { stripeSessionId: 1 }, unique: true, sparse: true },
  ]);
  await db.collection("payments").createIndexes([
    { key: { transactionId: 1 }, unique: true },
    { key: { orderId: 1 } },
  ]);
};