import { ObjectId } from "mongodb";
import { env } from "../../config/env";
import { getDB } from "../../config/db";
import { BUCKETS } from "../../config/supabase";
import { ApiError } from "../../utils/ApiError";
import { slugify } from "../../utils/slugify";
import { toStr } from "../../utils/validators";
import {
  FILE_TYPES,
  MAX_FILE_BYTES,
  formatBytes,
} from "../uploads/uploads.config";
import { getStoredFileSize } from "../uploads/uploads.service";

export interface ParsedProduct {
  name: string;
  slug: string;
  categoryId: ObjectId;
  categoryName: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  thumbnail: string;
  previewImages: string[];
  price: number;
  discountPrice?: number;
  finalPrice: number;
  tags: string[];
  fileType: string;
  fileSize: string;
  fileKey: string;
}

const toList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(toStr).filter(Boolean);
  if (typeof value === "string") {
    return value.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

const imageBase = (sellerId: string) =>
  `${env.supabaseUrl}/storage/v1/object/public/${BUCKETS.images}/images/${sellerId}/`;

export const parseProductInput = async (
  sellerId: string,
  input: Record<string, unknown>
): Promise<ParsedProduct> => {
  const name = toStr(input.name);
  if (name.length < 3 || name.length > 100) {
    throw new ApiError(400, "Product name must be 3 to 100 characters");
  }

  const categoryId = toStr(input.categoryId);
  if (!ObjectId.isValid(categoryId)) {
    throw new ApiError(400, "Please choose a valid category");
  }
  const category = await getDB()
    .collection("categories")
    .findOne({ _id: new ObjectId(categoryId), isActive: true });
  if (!category) throw new ApiError(400, "Please choose a valid category");

  const shortDescription = toStr(input.shortDescription);
  if (shortDescription.length < 20 || shortDescription.length > 200) {
    throw new ApiError(400, "Short description must be 20 to 200 characters");
  }

  const description = toStr(input.description);
  if (description.length < 50 || description.length > 5000) {
    throw new ApiError(400, "Full description must be 50 to 5000 characters");
  }

  const base = imageBase(sellerId);
  const thumbnail = toStr(input.thumbnail);
  if (!thumbnail.startsWith(base)) {
    throw new ApiError(400, "Please upload a thumbnail image");
  }

  const previewImages = toList(input.previewImages);
  if (previewImages.length < 1 || previewImages.length > 6) {
    throw new ApiError(400, "Add 1 to 6 preview images");
  }
  if (!previewImages.every((u) => u.startsWith(base))) {
    throw new ApiError(400, "Preview images must be uploaded through PixelMart");
  }

  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    throw new ApiError(400, "Regular price must be a positive number");
  }

  let discountPrice: number | undefined;
  const rawDiscount = input.discountPrice;
  if (
    rawDiscount !== undefined &&
    rawDiscount !== null &&
    rawDiscount !== "" &&
    Number(rawDiscount) !== 0
  ) {
    discountPrice = Number(rawDiscount);
    if (
      !Number.isFinite(discountPrice) ||
      discountPrice <= 0 ||
      discountPrice >= price
    ) {
      throw new ApiError(
        400,
        "Discount price must be more than 0 and less than the regular price"
      );
    }
  }

  const tags = [...new Set(toList(input.tags).map((t) => t.toLowerCase()))];
  if (tags.length < 1 || tags.length > 10 || tags.some((t) => t.length > 30)) {
    throw new ApiError(400, "Add 1 to 10 tags, each up to 30 characters");
  }

  const fileType = toStr(input.fileType).toUpperCase();
  if (!FILE_TYPES.includes(fileType)) {
    throw new ApiError(400, `File type must be one of: ${FILE_TYPES.join(", ")}`);
  }

  const fileKey = toStr(input.fileKey);
  if (!fileKey.startsWith(`files/${sellerId}/`) || fileKey.includes("..")) {
    throw new ApiError(400, "Please upload the product file first");
  }
  if (!fileKey.toLowerCase().endsWith(`.${fileType.toLowerCase()}`)) {
    throw new ApiError(400, "The uploaded file does not match the selected file type");
  }

  const bytes = await getStoredFileSize(fileKey);
  if (bytes === null) {
    throw new ApiError(400, "Uploaded file not found. Please upload it again.");
  }
  if (bytes > MAX_FILE_BYTES) {
    throw new ApiError(400, "Product files cannot be larger than 50 MB");
  }

  return {
    name,
    slug: slugify(name),
    categoryId: new ObjectId(categoryId),
    categoryName: String(category.name),
    categorySlug: String(category.slug),
    shortDescription,
    description,
    thumbnail,
    previewImages,
    price,
    ...(discountPrice !== undefined ? { discountPrice } : {}),
    finalPrice: discountPrice ?? price,
    tags,
    fileType,
    fileSize: formatBytes(bytes),
    fileKey,
  };
};