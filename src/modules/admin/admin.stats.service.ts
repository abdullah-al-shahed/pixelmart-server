import { getDB } from "../../config/db";

const r2 = (n?: number) => Math.round((n ?? 0) * 100) / 100;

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

export async function getAdminStats() {
  const db = getDB();
  const paid = { paymentStatus: "paid" };

  const [roles, products, paidTotals, commission, monthlyAgg, reviews, pendingApps, top] =
    await Promise.all([
      db.collection("user").aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]).toArray(),
      db.collection("products").aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
      db
        .collection("orders")
        .aggregate([
          { $match: paid },
          { $group: { _id: null, revenue: { $sum: "$total" }, count: { $sum: 1 } } },
        ])
        .toArray(),
      db
        .collection("orders")
        .aggregate([
          { $match: paid },
          { $unwind: "$items" },
          { $group: { _id: null, commission: { $sum: "$items.commission" } } },
        ])
        .toArray(),
      db
        .collection("orders")
        .aggregate([
          { $match: paid },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } },
              total: { $sum: "$total" },
            },
          },
        ])
        .toArray(),
      db.collection("reviews").countDocuments({ status: "visible" }),
      db.collection("user").countDocuments({ "sellerApplication.status": "pending" }),
      db
        .collection("products")
        .find({ status: "approved" }, { projection: { name: 1, totalSales: 1 } })
        .sort({ totalSales: -1, _id: -1 })
        .limit(5)
        .toArray(),
    ]);

  const roleMap = Object.fromEntries(roles.map((r) => [r._id as string, r.count as number]));
  const productMap = Object.fromEntries(products.map((p) => [p._id as string, p.count as number]));
  const byMonth = new Map(monthlyAgg.map((m) => [m._id as string, m.total as number]));

  return {
    users: {
      total: Object.values(roleMap).reduce((a, b) => a + b, 0),
      buyer: roleMap.buyer ?? 0,
      seller: roleMap.seller ?? 0,
      admin: roleMap.admin ?? 0,
    },
    products: {
      total: Object.values(productMap).reduce((a, b) => a + b, 0),
      approved: productMap.approved ?? 0,
      pending: productMap.pending ?? 0,
    },
    orders: {
      paid: paidTotals[0]?.count ?? 0,
      revenue: r2(paidTotals[0]?.revenue),
      commission: r2(commission[0]?.commission),
    },
    reviews,
    pendingApplications: pendingApps,
    monthly: lastMonths(6).map((m) => ({
      label: m.label,
      value: r2(byMonth.get(m.key) ?? 0),
    })),
    topProducts: top.map((p) => ({
      productId: String(p._id),
      name: p.name as string,
      totalSales: (p.totalSales as number) ?? 0,
    })),
  };
}