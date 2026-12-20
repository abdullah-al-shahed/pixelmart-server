import { ObjectId } from "mongodb";

export type ProductStatus = "pending" | "approved" | "rejected" | "archived";

export interface Product {
  _id?: ObjectId;
  name: string;
  slug: string;
  categoryId: ObjectId;
  categoryName: string;
  categorySlug: string;
  sellerId: ObjectId;
  sellerName: string;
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
  status: ProductStatus;
  rejectionReason?: string;
  totalSales: number;
  avgRating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}