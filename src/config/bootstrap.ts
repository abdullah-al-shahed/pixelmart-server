import { connectDB } from "./db";
import { ensureProductIndexes } from "../modules/products/products.indexes";
import { ensureOrderIndexes } from "../modules/orders/orders.indexes";
import { ensureReviewIndexes } from "../modules/reviews/reviews.service";

let ready: Promise<void> | null = null;

// DB সংযোগ ও index তৈরি একবারই হয়; ব্যর্থ হলে পরের request আবার চেষ্টা করে
export function bootstrap() {
  if (!ready) {
    ready = (async () => {
      await connectDB();
      await ensureProductIndexes();
      await ensureOrderIndexes();
      await ensureReviewIndexes();
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}