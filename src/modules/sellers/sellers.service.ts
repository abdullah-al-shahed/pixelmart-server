import { getDB } from "../../config/db";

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