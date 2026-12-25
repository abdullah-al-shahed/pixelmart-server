import { getDB } from "../../config/db";
import { ObjectId } from "mongodb";

export async function getFeaturedSellers(limit = 6) {
  const db = getDB();

  return db
    .collection("products")
    .aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: "$sellerId", productCount: { $sum: 1 } } },
      { $sort: { productCount: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "user",
          localField: "_id",
          foreignField: "_id",
          as: "seller",
        },
      },
      { $unwind: "$seller" },
      { $match: { "seller.status": { $ne: "blocked" } } },
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          displayName: {
            $ifNull: ["$seller.sellerProfile.displayName", "$seller.name"],
          },
          image: "$seller.image",
          productCount: 1,
        },
      },
    ])
    .toArray();
}

export async function getSellerPublicProfile(id: string) {
  if (!ObjectId.isValid(id)) return null;

  const db = getDB();
  const oid = new ObjectId(id);

  const seller = await db.collection("user").findOne(
    { _id: oid },
    {
      projection: {
        name: 1,
        image: 1,
        role: 1,
        status: 1,
        createdAt: 1,
        "sellerProfile.displayName": 1,
        "sellerProfile.bio": 1,
      },
    },
  );

  if (!seller || seller.role !== "seller" || seller.status === "blocked") {
    return null;
  }

  const products = await db
    .collection("products")
    .find(
      { status: "approved", sellerId: { $in: [oid, id] } },
      { projection: { fileKey: 0 } },
    )
    .sort({ createdAt: -1 })
    .toArray();

  const totalSales = products.reduce(
    (sum, p) => sum + (typeof p.totalSales === "number" ? p.totalSales : 0),
    0,
  );

  return {
    id,
    displayName: seller.sellerProfile?.displayName ?? seller.name,
    bio: seller.sellerProfile?.bio ?? null,
    image: seller.image ?? null,
    joinedAt: seller.createdAt ?? null,
    productCount: products.length,
    totalSales,
    products,
  };
}