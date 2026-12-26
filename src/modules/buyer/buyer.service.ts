import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { lastMonths } from "../../utils/months";

const r2 = (n?: number) => Math.round((n ?? 0) * 100) / 100;

function idVariants(id: string): (string | ObjectId)[] {
  return ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id];
}

export async function getBuyerStats(buyerId: string) {
  const db = getDB();
  const match = { buyerId: { $in: idVariants(buyerId) }, paymentStatus: "paid" };
  
  const [totalsAgg, monthlyAgg, reviews, recent, downloads] = await Promise.all([
    db
      .collection("orders")
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            orders: { $sum: 1 },
            spent: { $sum: "$total" },
            products: { $sum: { $size: "$items" } },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } },
            total: { $sum: "$total" },
          },
        },
      ])
      .toArray(),
    db.collection("reviews").countDocuments({ buyerId }),
    db
      .collection("orders")
      .find(match, { projection: { total: 1, paidAt: 1, "items.name": 1 } })
      .sort({ paidAt: -1 })
      .limit(3)
      .toArray(),
      //==
          db
      .collection("orders")
      .aggregate([
        {
          $match: {
            buyerId: { $in: idVariants(buyerId) },
            paymentStatus: "paid",
            "items.lastDownloadedAt": { $exists: true },
          },
        },
        { $unwind: "$items" },
        { $match: { "items.lastDownloadedAt": { $exists: true } } },
        { $sort: { "items.lastDownloadedAt": -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            orderId: { $toString: "$_id" },
            productId: { $toString: "$items.productId" },
            name: "$items.name",
            at: "$items.lastDownloadedAt",
          },
        },
      ])
      .toArray(),
      //==
  ]);

  const t = totalsAgg[0];
  const byMonth = new Map(monthlyAgg.map((m) => [m._id as string, m.total as number]));

  return {
    totals: {
      orders: t?.orders ?? 0,
      spent: r2(t?.spent),
      products: t?.products ?? 0,
      reviews,
    },
    monthly: lastMonths(6).map((m) => ({
      label: m.label,
      value: r2(byMonth.get(m.key) ?? 0),
    })),
    recent: recent.map((o) => ({
      _id: String(o._id),
      total: o.total as number,
      paidAt: o.paidAt as string,
      names: ((o.items ?? []) as { name: string }[]).map((i) => i.name),
    })),
    downloads, //=====
  };
}

export async function listMyReviews(buyerId: string) {
  return getDB()
    .collection("reviews")
    .aggregate([
      { $match: { buyerId } },
      { $sort: { createdAt: -1 } },
      { $limit: 100 },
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
      // removedReason শুধু Admin দেখবে
      { $project: { product: 0, buyerId: 0, removedReason: 0 } },
    ])
    .toArray();
}