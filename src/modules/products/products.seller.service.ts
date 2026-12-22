import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { toStr } from "../../utils/validators";
import { Product, ProductStatus } from "./products.model";
import { parseProductInput } from "./products.validation";

const typed = () => getDB().collection<Product>("products");
const raw = () => getDB().collection("products");

const STATUSES: ProductStatus[] = ["pending", "approved", "rejected", "archived"];

const toObjectId = (id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid product id");
  return new ObjectId(id);
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createProduct = async (
  seller: { id: string; name: string },
  input: Record<string, unknown>
) => {
  const parsed = await parseProductInput(seller.id, input);

  const user = await getDB()
    .collection("user")
    .findOne(
      { _id: new ObjectId(seller.id) },
      { projection: { sellerProfile: 1 } }
    );
  const sellerName = String(user?.sellerProfile?.storeName ?? seller.name);

  const now = new Date();
  const doc: Product = {
    ...parsed,
    sellerId: new ObjectId(seller.id),
    sellerName,
    status: "pending",
    totalSales: 0,
    avgRating: 0,
    reviewCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  const result = await typed().insertOne(doc);
  return { ...doc, _id: result.insertedId };
};

export const listMyProducts = async (
  sellerId: string,
  q: Record<string, unknown>
) => {
  const page = Math.max(Math.floor(Number(q.page) || 1), 1);
  const limit = Math.min(Math.max(Math.floor(Number(q.limit) || 10), 1), 50);
  const owner = new ObjectId(sellerId);

  const filter: Record<string, unknown> = { sellerId: owner };
  const status = toStr(q.status) as ProductStatus;
  if (STATUSES.includes(status)) filter.status = status;
  const search = toStr(q.search);
  if (search) filter.name = new RegExp(escapeRegex(search), "i");

  const [data, total, grouped] = await Promise.all([
    raw()
      .find(filter)
      .sort({ createdAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    raw().countDocuments(filter),
    raw()
      .aggregate([
        { $match: { sellerId: owner } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const counts: Record<string, number> = {
    pending: 0,
    approved: 0,
    rejected: 0,
    archived: 0,
  };
  grouped.forEach((g) => {
    counts[String(g._id)] = g.count;
  });

  return {
    data,
    counts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
};

export const getMyProduct = async (sellerId: string, id: string) => {
  const product = await raw().findOne({
    _id: toObjectId(id),
    sellerId: new ObjectId(sellerId),
  });
  if (!product) throw new ApiError(404, "Product not found");
  return product;
};

export const updateMyProduct = async (
  sellerId: string,
  id: string,
  input: Record<string, unknown>
) => {
  const _id = toObjectId(id);
  const parsed = await parseProductInput(sellerId, input);
  const { discountPrice, ...rest } = parsed;

  const set: Record<string, unknown> = {
    ...rest,
    status: "pending",
    updatedAt: new Date(),
  };
  const unset: Record<string, ""> = { rejectionReason: "" };
  if (discountPrice !== undefined) set.discountPrice = discountPrice;
  else unset.discountPrice = "";

  const result = await raw().findOneAndUpdate(
    {
      _id,
      sellerId: new ObjectId(sellerId),
      status: { $ne: "archived" },
    },
    { $set: set, $unset: unset },
    { returnDocument: "after" }
  );
  if (!result) throw new ApiError(404, "Product not found");
  return result;
};

export const archiveMyProduct = async (sellerId: string, id: string) => {
  const result = await raw().updateOne(
    {
      _id: toObjectId(id),
      sellerId: new ObjectId(sellerId),
      status: { $ne: "archived" },
    },
    { $set: { status: "archived", updatedAt: new Date() } }
  );
  if (result.matchedCount === 0) throw new ApiError(404, "Product not found");
};