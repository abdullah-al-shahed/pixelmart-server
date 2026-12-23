import { ObjectId } from "mongodb";

export interface OrderItem {
  productId: ObjectId;
  sellerId: ObjectId;
  sellerName: string;
  name: string;
  thumbnail: string;
  fileType: string;
  price: number;
  finalPrice: number;
  quantity: number;
  commission: number;
  netEarning: number;
}

export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled";
export type OrderStatus = "processing" | "completed" | "cancelled";

export interface Order {
  _id?: ObjectId;
  buyerId: ObjectId;
  buyerName: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  currency: "usd";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  stripeSessionId?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}