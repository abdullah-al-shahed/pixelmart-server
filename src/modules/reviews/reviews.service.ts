import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { toStr } from "../../utils/validators";

const reviews = () => getDB().collection("reviews");

export async function ensureReviewIndexes() {
  await reviews().createIndex({ productId: 1, buyerId: 1 }, { unique: true });
  await reviews().createIndex({ productId: 1, status: 1, createdAt: -1 });
}

function parseInput(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const rating = Number(b.rating);
  const comment = toStr(b.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, "Rating must be a whole number from 1 to 5");
  }
  if (comment.length < 3 || comment.length > 1000) {
    throw new ApiError(400, "Comment must be 3 to 1000 characters");
  }
  return { rating, comment };
}

function toOid(id: string, label = "id") {
  if (!ObjectId.isValid(id)) throw new ApiError(400, `Invalid ${label}`);
  return new ObjectId(id);
}

async function hasPurchased(buyerId: string, productId: ObjectId) {
  const buyerIds: (string | ObjectId)[] = [buyerId];
  if (ObjectId.isValid(buyerId)) buyerIds.push(new ObjectId(buyerId));
  const order = await getDB()
    .collection("orders")
    .findOne(
      {
        buyerId: { $in: buyerIds },
        paymentStatus: "paid",
        "items.productId": { $in: [productId, productId.toString()] },
      },
      { projection: { _id: 1 } },
    );
  return Boolean(order);
}

// product-এর avgRating ও reviewCount নতুন করে হিসাব
export async function recalcProduct(productId: ObjectId) {
  const [agg] = await reviews()
    .aggregate([
      { $match: { productId, status: "visible" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ])
    .toArray();
  await getDB()
    .collection("products")
    .updateOne(
      { _id: productId },
      {
        $set: {
          avgRating: agg ? Math.round(agg.avg * 10) / 10 : 0,
          reviewCount: agg ? agg.count : 0,
        },
      },
    );
}

export async function listProductReviews(productId: string) {
  const oid = toOid(productId, "product id");
  return reviews()
    .find(
      { productId: oid, status: "visible" },
      { projection: { buyerId: 0, status: 0, removedReason: 0, productId: 0 } },
    )
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
}

export async function getReviewStatus(buyerId: string, productId: string) {
  const oid = toOid(productId, "product id");
  const mine = await reviews().findOne(
    { productId: oid, buyerId },
    { projection: { buyerId: 0 } },
  );
  const purchased = await hasPurchased(buyerId, oid);
  return { canReview: purchased && !mine, myReview: mine };
}

export async function createReview(
  user: { id: string; name: string },
  body: unknown,
) {
  const b = (body ?? {}) as Record<string, unknown>;
  const productId = toOid(toStr(b.productId), "product id");
  const { rating, comment } = parseInput(body);

  const product = await getDB()
    .collection("products")
    .findOne({ _id: productId }, { projection: { sellerId: 1 } });
  if (!product) throw new ApiError(404, "Product not found");
  if (String(product.sellerId) === user.id) {
    throw new ApiError(403, "You cannot review your own product");
  }
  if (!(await hasPurchased(user.id, productId))) {
    throw new ApiError(
      403,
      "Only buyers who purchased this product can review it",
    );
  }

  const now = new Date();
  try {
    const result = await reviews().insertOne({
      productId,
      buyerId: user.id,
      buyerName: user.name,
      rating,
      comment,
      status: "visible",
      createdAt: now,
      updatedAt: now,
    });
    await recalcProduct(productId);
    return { _id: result.insertedId };
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      throw new ApiError(409, "You have already reviewed this product");
    }
    throw err;
  }
}

export async function updateReview(buyerId: string, id: string, body: unknown) {
  const _id = toOid(id, "review id");
  const { rating, comment } = parseInput(body);
  const existing = await reviews().findOne({ _id, buyerId, status: "visible" });
  if (!existing) throw new ApiError(404, "Review not found");

  await reviews().updateOne(
    { _id },
    { $set: { rating, comment, updatedAt: new Date() } },
  );
  await recalcProduct(existing.productId as ObjectId);
  return { _id };
}

export async function deleteReview(buyerId: string, id: string) {
  const _id = toOid(id, "review id");
  const existing = await reviews().findOne({ _id, buyerId });
  if (!existing) throw new ApiError(404, "Review not found");

  await reviews().deleteOne({ _id });
  await recalcProduct(existing.productId as ObjectId);
}
export async function getLatestReviews(limit = 8) {
  const db = getDB();

  return db
    .collection("reviews")
    .aggregate([
      {
        $match: {
          status: { $ne: "removed" },
          comment: { $type: "string", $ne: "" },
        },
      },
      { $sort: { createdAt: -1 } },

      //=======================
      { $limit: limit },
      {
        $addFields: {
          buyerOid: { $toObjectId: "$buyerId" },
          productOid: { $toObjectId: "$productId" },
        },
      },
      {
        $lookup: {
          from: "user",
          localField: "buyerOid",
          foreignField: "_id",
          as: "buyer",
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "productOid",
          foreignField: "_id",
          as: "product",
        },
      },

      //========

      { $unwind: "$buyer" },
      { $unwind: "$product" },
      { $match: { "product.status": "approved" } },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          rating: 1,
          comment: 1,
          createdAt: 1,
          reviewerName: "$buyer.name",
          reviewerImage: "$buyer.image",
          productId: { $toString: "$product._id" },
          productTitle: "$product.title",
          productSlug: "$product.slug",
        },
      },
    ])
    .toArray();
}
