import { Filter, ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { Product } from "./products.model";

const col = () => getDB().collection<Product>("products");

const PUBLIC_PROJECTION = { fileKey: 0 } as const;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toNumber = (v: unknown): number | undefined => {
  if (v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const SORTS: Record<string, Record<string, 1 | -1>> = {
  price_asc: { finalPrice: 1, _id: 1 },
  price_desc: { finalPrice: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  popular: { totalSales: -1, _id: 1 },
};

export const listProducts = async (q: Record<string, unknown>) => {
  const page = Math.max(Math.floor(toNumber(q.page) ?? 1), 1);
  const limit = Math.min(Math.max(Math.floor(toNumber(q.limit) ?? 12), 1), 50);

  const filter: Record<string, unknown> = { status: "approved" };

  const search = String(q.search ?? "").trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: rx },
      { shortDescription: rx },
      { description: rx },
      { tags: rx },
      { sellerName: rx },
    ];
  }

  const category = String(q.category ?? "").trim();
  if (category) filter.categorySlug = category;

  const minPrice = toNumber(q.minPrice);
  const maxPrice = toNumber(q.maxPrice);
  if (minPrice !== undefined || maxPrice !== undefined) {
    const range: Record<string, number> = {};
    if (minPrice !== undefined) range.$gte = minPrice;
    if (maxPrice !== undefined) range.$lte = maxPrice;
    filter.finalPrice = range;
  }

  const rating = toNumber(q.rating);
  if (rating !== undefined) filter.avgRating = { $gte: rating };

  const fileType = String(q.fileType ?? "").trim();
  if (fileType) {
    filter.fileType = new RegExp(`^${escapeRegex(fileType)}$`, "i");
  }

  const sort = SORTS[String(q.sort ?? "newest")] ?? SORTS.newest;
  const typedFilter = filter as Filter<Product>;

  const [data, total] = await Promise.all([
    col()
      .find(typedFilter, { projection: PUBLIC_PROJECTION })
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    col().countDocuments(typedFilter),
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

export const getFeatured = () =>
  col()
    .find({ status: "approved" }, { projection: PUBLIC_PROJECTION })
    .sort({ avgRating: -1, totalSales: -1, _id: 1 })
    .limit(6)
    .toArray();

export const getTrending = () =>
  col()
    .find({ status: "approved" }, { projection: PUBLIC_PROJECTION })
    .sort({ totalSales: -1, _id: 1 })
    .limit(8)
    .toArray();

export const getApprovedById = async (id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid product id");
  const product = await col().findOne(
    { _id: new ObjectId(id), status: "approved" },
    { projection: PUBLIC_PROJECTION }
  );
  if (!product) throw new ApiError(404, "Product not found");
  return product;
};