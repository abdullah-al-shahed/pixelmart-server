import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { slugify } from "../../utils/slugify";
import { isHttpUrl, toStr } from "../../utils/validators";

export const FILE_TYPES = ["HTML", "ZIP", "FIG", "PSD", "AI", "PNG", "SVG", "PDF", "PPTX"];
const MAX_FILE_MB = 200;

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

const sizeToMb = (label: string): number | null => {
  const m = /^(\d+(?:\.\d+)?)\s?(KB|MB|GB)$/i.exec(label);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = String(m[2]).toUpperCase();
  if (unit === "KB") return n / 1024;
  if (unit === "GB") return n * 1024;
  return n;
};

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

  const thumbnail = toStr(input.thumbnail);
  if (!isHttpUrl(thumbnail)) {
    throw new ApiError(400, "A valid thumbnail image is required");
  }

  const previewImages = toList(input.previewImages);
  if (previewImages.length < 1 || previewImages.length > 6) {
    throw new ApiError(400, "Add 1 to 6 preview images");
  }
  if (!previewImages.every(isHttpUrl)) {
    throw new ApiError(400, "Preview images must be valid links");
  }

  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    throw new ApiError(400, "Regular price must be a positive number");
  }

  let discountPrice: number | undefined;
  const rawDiscount = input.discountPrice;
  if (rawDiscount !== undefined && rawDiscount !== null && rawDiscount !== "" && Number(rawDiscount) !== 0) {
    discountPrice = Number(rawDiscount);
    if (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price) {
      throw new ApiError(400, "Discount price must be more than 0 and less than the regular price");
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

  const fileSize = toStr(input.fileSize);
  const mb = sizeToMb(fileSize);
  if (mb === null) {
    throw new ApiError(400, "File size must look like '24 MB'");
  }
  if (mb > MAX_FILE_MB) {
    throw new ApiError(400, `File size cannot exceed ${MAX_FILE_MB} MB`);
  }

  const fileKey = toStr(input.fileKey);
  if (!fileKey.startsWith(`files/${sellerId}/`) || fileKey.includes("..")) {
    throw new ApiError(400, "Please upload the product file first");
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
    fileSize,
    fileKey,
  };
};