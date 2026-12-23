import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";

export const SAFE_PAYMENT_FIELDS = {
  transactionId: 1,
  orderId: 1,
  amount: 1,
  currency: 1,
  status: 1,
  method: 1,
  buyerEmail: 1,
  paidAt: 1,
  createdAt: 1,
};

export async function findPaymentByOrder(orderId: ObjectId) {
  return getDB()
    .collection("payments")
    .findOne(
      { orderId: { $in: [orderId, orderId.toString()] } },
      { projection: SAFE_PAYMENT_FIELDS }
    );
}

// Buyer শুধু নিজের order-এর payment দেখতে পারবে
export async function getMyOrderPayment(buyerId: string, orderId: string) {
  if (!ObjectId.isValid(orderId)) throw new ApiError(400, "Invalid order id");
  const buyerIds: (string | ObjectId)[] = [buyerId];
  if (ObjectId.isValid(buyerId)) buyerIds.push(new ObjectId(buyerId));

  const order = await getDB()
    .collection("orders")
    .findOne(
      { _id: new ObjectId(orderId), buyerId: { $in: buyerIds } },
      { projection: { _id: 1 } }
    );
  if (!order) throw new ApiError(404, "Order not found");
  return findPaymentByOrder(order._id);
}