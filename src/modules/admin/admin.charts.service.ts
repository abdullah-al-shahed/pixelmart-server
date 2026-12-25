import { getDB } from "../../config/db";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function getAdminCharts() {
  const db = getDB();

  // last 6 months, including the current one
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const rows = await db
    .collection("user")
    .aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const registrations = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const hit = rows.find((r) => r._id.y === d.getFullYear() && r._id.m === d.getMonth() + 1);
    return { month: MONTHS[d.getMonth()], count: hit ? hit.count : 0 };
  });

  const categories = await db
    .collection("products")
    .aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: { $ifNull: ["$categoryName", "Uncategorized"] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, name: "$_id", count: 1 } },
    ])
    .toArray();

  return { registrations, categories };
}