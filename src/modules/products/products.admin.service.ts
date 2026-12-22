import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { toStr } from "../../utils/validators";

const raw = () => getDB().collection("products");

const STATUSES = ["pending", "approved", "rejected", "archived"];

const toObjectId = (id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid product id");
  return new ObjectId(id);
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listAllProducts = async (q: Record<string, unknown>) => {
  const page = Math.max(Math.floor(Number(q.page) || 1), 1);
  const limit = Math.min(Math.max(Math.floor(Number(q.limit) || 10), 1), 50);

  const filter: Record<string, unknown> = {};
  const status = toStr(q.status);
  if (STATUSES.includes(status)) filter.status = status;
  const search = toStr(q.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { sellerName: rx }];
  }

  const [data, total, grouped] = await Promise.all([
    raw()
      .find(filter, { projection: { fileKey: 0 } })
      .sort({ createdAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    raw().countDocuments(filter),
    raw()
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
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

export const setProductStatus = async (
  id: string,
  status: unknown,
  reasonInput: unknown
) => {
  if (status !== "approved" && status !== "rejected" && status !== "archived") {
    throw new ApiError(400, "Status must be approved, rejected or archived");
  }
  const reason = toStr(reasonInput);
  if (status === "rejected" && (reason.length < 5 || reason.length > 300)) {
    throw new ApiError(400, "A rejection reason of 5 to 300 characters is required");
  }

  const update =
    status === "rejected"
      ? { $set: { status, rejectionReason: reason, updatedAt: new Date() } }
      : {
          $set: { status, updatedAt: new Date() },
          $unset: { rejectionReason: "" as const },
        };

  const result = await raw().findOneAndUpdate(
    { _id: toObjectId(id) },
    update,
    { returnDocument: "after", projection: { fileKey: 0 } }
  );
  if (!result) throw new ApiError(404, "Product not found");
  return result;
};

export const deleteProduct = async (id: string) => {
  const result = await raw().deleteOne({ _id: toObjectId(id) });
  if (result.deletedCount === 0) throw new ApiError(404, "Product not found");
};