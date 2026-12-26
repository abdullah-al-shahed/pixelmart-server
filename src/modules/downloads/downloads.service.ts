import path from "node:path";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { supabase, BUCKETS } from "../../config/supabase";
import { ApiError } from "../../utils/ApiError";
import { slugify } from "../../utils/slugify";

const LINK_TTL_SECONDS = 60;

export async function createDownloadLink(
  buyerId: string,
  orderId: string,
  productId: string
) {
  if (!ObjectId.isValid(orderId) || !ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid id");
  }

  const db = getDB();

  // buyerId string বা ObjectId, যেভাবেই সেভ থাকুক মিলবে
  const buyerIds: (string | ObjectId)[] = [buyerId];
  if (ObjectId.isValid(buyerId)) buyerIds.push(new ObjectId(buyerId));

  const order = await db.collection("orders").findOne({
    _id: new ObjectId(orderId),
    buyerId: { $in: buyerIds },
    paymentStatus: "paid",
  });
  if (!order) throw new ApiError(404, "Paid order not found");

  const items = (order.items ?? []) as { productId: unknown }[];
  if (!items.some((i) => String(i.productId) === productId)) {
    throw new ApiError(403, "This product is not part of the order");
  }

  const product = await db
    .collection("products")
    .findOne(
      { _id: new ObjectId(productId) },
      { projection: { fileKey: 1, name: 1 } }
    );
  if (!product?.fileKey) {
    throw new ApiError(404, "This file is no longer available");
  }

  const ext = path.extname(String(product.fileKey));
  const filename = `${slugify(String(product.name)) || "download"}${ext}`;

  const { data, error } = await supabase.storage
    .from(BUCKETS.files)
    .createSignedUrl(String(product.fileKey), LINK_TTL_SECONDS, {
      download: filename,
    });
  if (error || !data) {
    throw new ApiError(502, "Could not create the download link");
  }

  await db
    .collection("orders")
    .updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { "items.$[it].lastDownloadedAt": new Date() } },
      { arrayFilters: [{ "it.productId": { $in: [productId, new ObjectId(productId)] } }] }
    )
    .catch(() => undefined);
    

  return { url: data.signedUrl, expiresIn: LINK_TTL_SECONDS };
}