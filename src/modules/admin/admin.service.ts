import { ObjectId, type Document, type Filter } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { toStr } from "../../utils/validators";
import {
  SAFE_PAYMENT_FIELDS,
  findPaymentByOrder,
} from "../payments/payments.query";
import { recalcProduct } from "../reviews/reviews.service";

const ROLES = ["buyer", "seller", "admin"];
const USER_STATUSES = ["active", "blocked"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled"];

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function paging(query: Record<string, unknown>) {
  const page = Math.max(parseInt(String(query.page ?? "1"), 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(String(query.limit ?? "10"), 10) || 10, 1),
    50
  );
  return { page, limit, skip: (page - 1) * limit };
}

const meta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(Math.ceil(total / limit), 1),
});

/* ---------- Users ---------- */

export async function listUsers(query: Record<string, unknown>) {
  const { page, limit, skip } = paging(query);
  const filter: Filter<Document> = {};

  const search = toStr(query.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const role = toStr(query.role);
  if (ROLES.includes(role)) filter.role = role;
  const status = toStr(query.status);
  if (USER_STATUSES.includes(status)) filter.status = status;

  const col = getDB().collection("user");
  const [items, total] = await Promise.all([
    col
      .find(filter, {
        projection: { name: 1, email: 1, role: 1, status: 1, image: 1, createdAt: 1 },
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    col.countDocuments(filter),
  ]);
  return { items, pagination: meta(page, limit, total) };
}
export async function getUserDetail(id: string) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid user id");
  const _id = new ObjectId(id);
  const db = getDB();

  const user = await db.collection("user").findOne(
    { _id },
    {
      projection: {
        name: 1, email: 1, role: 1, status: 1, image: 1, createdAt: 1,
        "sellerProfile.displayName": 1, "sellerProfile.bio": 1,
      },
    },
  );
  if (!user) throw new ApiError(404, "User not found");

  const ids: (string | ObjectId)[] = [id, _id];
  const [orders, paid, products, reviews] = await Promise.all([
    db.collection("orders").countDocuments({ buyerId: { $in: ids } }),
    db
      .collection("orders")
      .aggregate([
        { $match: { buyerId: { $in: ids }, paymentStatus: "paid" } },
        { $group: { _id: null, spent: { $sum: "$total" }, count: { $sum: 1 } } },
      ])
      .toArray(),
    db.collection("products").countDocuments({ sellerId: { $in: ids } }),
    db.collection("reviews").countDocuments({ buyerId: { $in: ids } }),
  ]);

  return {
    user,
    stats: {
      orders,
      paidOrders: paid[0]?.count ?? 0,
      totalSpent: paid[0]?.spent ?? 0,
      products,
      reviews,
    },
  };
}

export async function updateUser(adminId: string, targetId: string, body: unknown) {
  if (!ObjectId.isValid(targetId)) throw new ApiError(400, "Invalid user id");
  if (targetId === adminId) {
    throw new ApiError(400, "You cannot change your own role or status");
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const role = b.role !== undefined ? toStr(b.role) : undefined;
  const status = b.status !== undefined ? toStr(b.status) : undefined;

  if (role === undefined && status === undefined) {
    throw new ApiError(400, "Nothing to update");
  }
  if (role !== undefined && !ROLES.includes(role)) {
    throw new ApiError(400, "Invalid role");
  }
  if (status !== undefined && !USER_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid status");
  }

  const users = getDB().collection("user");
  const _id = new ObjectId(targetId);
  const target = await users.findOne({ _id });
  if (!target) throw new ApiError(404, "User not found");

  // শেষ active admin রক্ষা
  const losingAdmin =
    target.role === "admin" &&
    target.status !== "blocked" &&
    ((role !== undefined && role !== "admin") ||
      (status !== undefined && status !== "active"));
  if (losingAdmin) {
    const others = await users.countDocuments({
      role: "admin",
      status: { $ne: "blocked" },
      _id: { $ne: _id },
    });
    if (others === 0) {
      throw new ApiError(400, "At least one active admin is required");
    }
  }

  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (role !== undefined) set.role = role;
  if (status !== undefined) set.status = status;
  await users.updateOne({ _id }, { $set: set });
  return { _id };
}

/* ---------- Orders ---------- */

export async function listOrders(query: Record<string, unknown>) {
  const { page, limit, skip } = paging(query);
  const filter: Filter<Document> = {};

  const search = toStr(query.search).replace(/^#/, "");
  if (search) {
    const esc = escapeRegex(search);
    const rx = new RegExp(esc, "i");
    filter.$or = [
      // order ID (পুরো বা শেষ অংশ, যেমন #A1B2C3D4)
      {
        $expr: {
          $regexMatch: { input: { $toString: "$_id" }, regex: `${esc}$`, options: "i" },
        },
      },
      { buyerEmail: rx },
      { buyerName: rx },
    ];
  }
  const status = toStr(query.status);
  if (PAYMENT_STATUSES.includes(status)) filter.paymentStatus = status;

  const col = getDB().collection("orders");
  const [items, total] = await Promise.all([
    col
      .find(filter, { projection: { stripeSessionId: 0 } })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    col.countDocuments(filter),
  ]);
  return { items, pagination: meta(page, limit, total) };
}

export async function getOrderDetail(id: string) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid order id");
  const order = await getDB()
    .collection("orders")
    .findOne({ _id: new ObjectId(id) }, { projection: { stripeSessionId: 0 } });
  if (!order) throw new ApiError(404, "Order not found");
  const payment = await findPaymentByOrder(order._id);
  return { order, payment };
}

/* ---------- Payments ---------- */

export async function listPayments(query: Record<string, unknown>) {
  const { page, limit, skip } = paging(query);
  const filter: Filter<Document> = {};

  const search = toStr(query.search);
  if (search) {
    filter.transactionId = new RegExp(escapeRegex(search), "i");
  }
  const status = toStr(query.status);
  if (status && status.length <= 30) filter.status = status;

  const col = getDB().collection("payments");
  const [items, total, statuses] = await Promise.all([
    col
      .find(filter, { projection: SAFE_PAYMENT_FIELDS })
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    col.countDocuments(filter),
    col.distinct("status"),
  ]);

  //return { items, pagination: meta(page, limit, total), statuses };
  const extra = await col
    .find({ _id: { $in: items.map((i) => i._id) } }, { projection: { orderId: 1 } })
    .toArray();
  const toOid = (v: unknown) =>
    v instanceof ObjectId ? v : ObjectId.isValid(String(v)) ? new ObjectId(String(v)) : null;
  const orderOids = extra.map((e) => toOid(e.orderId)).filter((v): v is ObjectId => v !== null);
  const orders = orderOids.length
    ? await getDB()
        .collection("orders")
        .find({ _id: { $in: orderOids } }, { projection: { buyerEmail: 1 } })
        .toArray()
    : [];
  const emailByOrder = new Map(orders.map((o) => [String(o._id), o.buyerEmail as string]));
  const orderIdByPayment = new Map(extra.map((e) => [String(e._id), toOid(e.orderId)]));

  const enriched = items.map((p) => {
    const oid = orderIdByPayment.get(String(p._id));
    return {
      ...p,
      orderId: oid ? String(oid) : undefined,
      buyerEmail: oid ? emailByOrder.get(String(oid)) : undefined,
    };
  });

  return { items: enriched, pagination: meta(page, limit, total), statuses };

}
/* ---------- Reviews moderation ---------- */

export async function listReviews(query: Record<string, unknown>) {
  const { page, limit, skip } = paging(query);
  const match: Filter<Document> = {};

  const search = toStr(query.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    match.$or = [{ comment: rx }, { buyerName: rx }];
  }
  const status = toStr(query.status);
  if (status === "visible" || status === "removed") match.status = status;

  const col = getDB().collection("reviews");
  const [items, total] = await Promise.all([
    col
      .aggregate([
        { $match: match },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $addFields: {
            productName: { $ifNull: [{ $first: "$product.name" }, "Deleted product"] },
          },
        },
        { $project: { product: 0, buyerId: 0 } },
      ])
      .toArray(),
    col.countDocuments(match),
  ]);
  return { items, pagination: meta(page, limit, total) };
}

export async function removeReview(id: string, body: unknown) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid review id");
  const reason = toStr((body as Record<string, unknown> | undefined)?.reason);
  if (reason.length < 5 || reason.length > 300) {
    throw new ApiError(400, "A reason of 5 to 300 characters is required");
  }

  const col = getDB().collection("reviews");
  const _id = new ObjectId(id);
  const review = await col.findOne({ _id });
  if (!review) throw new ApiError(404, "Review not found");
  if (review.status === "removed") throw new ApiError(400, "Review is already removed");

  await col.updateOne(
    { _id },
    { $set: { status: "removed", removedReason: reason, removedAt: new Date() } }
  );
  await recalcProduct(review.productId as ObjectId);
  return { _id };
}

export async function restoreReview(id: string) {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid review id");
  const col = getDB().collection("reviews");
  const _id = new ObjectId(id);
  const review = await col.findOne({ _id });
  if (!review) throw new ApiError(404, "Review not found");

  await col.updateOne(
    { _id },
    { $set: { status: "visible" }, $unset: { removedReason: "", removedAt: "" } }
  );
  await recalcProduct(review.productId as ObjectId);
  return { _id };
}