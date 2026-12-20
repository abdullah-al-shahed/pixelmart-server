import { getDB } from "../../config/db";

export const ensureProductIndexes = async () => {
  const col = getDB().collection("products");
  await col.createIndexes([
    { key: { status: 1, createdAt: -1 } },
    { key: { status: 1, finalPrice: 1 } },
    { key: { status: 1, totalSales: -1 } },
    { key: { status: 1, categorySlug: 1, finalPrice: 1 } },
    { key: { sellerId: 1, status: 1 } },
  ]);
};