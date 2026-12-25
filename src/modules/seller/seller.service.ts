import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";

const r2 = (n: number) => Math.round((n ?? 0) * 100) / 100;

// sellerId string বা ObjectId, যেভাবেই সেভ থাকুক মিলবে
function idVariants(id: string): (string | ObjectId)[] {
  return ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id];
}

// paid order থেকে শুধু এই seller-এর item
function paidItems(ids: (string | ObjectId)[]) {
  return [
    { $match: { paymentStatus: "paid", "items.sellerId": { $in: ids } } },
    { $unwind: "$items" },
    { $match: { "items.sellerId": { $in: ids } } },
  ];
}

function lastMonths(count: number) {
  const out: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    out.push({
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    });
  }
  return out;
}

export async function getSellerStats(sellerId: string) {
  const db = getDB();
  const ids = idVariants(sellerId);
  const base = paidItems(ids);

  const [totalsAgg, monthlyAgg, topAgg, productAgg] = await Promise.all([
    db
      .collection("orders")
      .aggregate([
        ...base,
        {
          $group: {
            _id: null,
            gross: { $sum: "$items.finalPrice" },
            commission: { $sum: "$items.commission" },
            net: { $sum: "$items.netEarning" },
            units: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        ...base,
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } },
            net: { $sum: "$items.netEarning" },
          },
        },
      ])
      .toArray(),
    db
      .collection("orders")
      .aggregate([
        ...base,
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            units: { $sum: 1 },
            net: { $sum: "$items.netEarning" },
          },
        },
        { $sort: { net: -1 } },
        { $limit: 5 },
      ])
      .toArray(),
    db
      .collection("products")
      .aggregate([
        { $match: { sellerId: { $in: ids } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const t = totalsAgg[0];
  const byMonth = new Map(monthlyAgg.map((m) => [m._id as string, m.net as number]));
  const counts: Record<string, number> = {};
  let total = 0;
  for (const p of productAgg) {
    counts[p._id as string] = p.count;
    total += p.count;
  }

  return {
    totals: {
      gross: r2(t?.gross),
      commission: r2(t?.commission),
      net: r2(t?.net),
      units: t?.units ?? 0,
    },
    monthly: lastMonths(6).map((m) => ({
      label: m.label,
      value: r2(byMonth.get(m.key) ?? 0),
    })),
    topProducts: topAgg.map((p) => ({
      productId: String(p._id),
      name: p.name as string,
      units: p.units as number,
      net: r2(p.net),
    })),
    products: {
      total,
      approved: counts.approved ?? 0,
      pending: counts.pending ?? 0,
      rejected: counts.rejected ?? 0,
    },
  };
}

export async function listSales(sellerId: string) {
  const ids = idVariants(sellerId);
  return getDB()
    .collection("orders")
    .aggregate([
      ...paidItems(ids),
      { $sort: { paidAt: -1 } },
      { $limit: 200 },
      {
        $project: {
          _id: 0,
          orderId: "$_id",
          paidAt: 1,
          buyerName: 1,
          productId: "$items.productId",
          name: "$items.name",
          quantity: "$items.quantity",
          amount: "$items.finalPrice",
          commission: "$items.commission",
          net: "$items.netEarning",
        },
      },
    ])
    .toArray();
}

export async function listSellerReviews(sellerId: string) {
  const db = getDB();
  const products = await db
    .collection("products")
    .find({ sellerId: { $in: idVariants(sellerId) } }, { projection: { name: 1 } })
    .toArray();
  if (products.length === 0) return [];

  const names = new Map(products.map((p) => [String(p._id), p.name as string]));
  const reviews = await db
    .collection("reviews")
    .find(
      { productId: { $in: products.map((p) => p._id) }, status: "visible" },
      { projection: { buyerId: 0, status: 0 } }
    )
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  return reviews.map((r) => ({
    ...r,
    productName: names.get(String(r.productId)) ?? "Unknown product",
  }));
}

export async function getSellerHighlights(sellerId: string) {
  const db = getDB();
  const ids: (string | ObjectId)[] = ObjectId.isValid(sellerId)
    ? [sellerId, new ObjectId(sellerId)]
    : [sellerId];

  const products = await db
    .collection("products")
    .find({ sellerId: { $in: ids } }, { projection: { fileKey: 0 } })
    .toArray();

  let weighted = 0;
  let reviewTotal = 0;
  for (const p of products) {
    const n = typeof p.reviewCount === "number" ? p.reviewCount : 0;
    const a = typeof p.avgRating === "number" ? p.avgRating : 0;
    weighted += a * n;
    reviewTotal += n;
  }

  const bestSelling = products
    .filter((p) => typeof p.totalSales === "number" && p.totalSales > 0)
    .sort((a, b) => b.totalSales - a.totalSales)
    .slice(0, 5)
    .map((p) => ({
      id: String(p._id),
      name: p.name ?? p.title ?? "Untitled",
      thumbnail:
        p.thumbnail ?? p.image ?? (Array.isArray(p.images) ? p.images[0] : null) ?? null,
      totalSales: p.totalSales,
      price: p.finalPrice ?? p.price ?? 0,
    }));

  return {
    avgRating: reviewTotal ? Math.round((weighted / reviewTotal) * 10) / 10 : 0,
    reviewCount: reviewTotal,
    bestSelling,
  };
}