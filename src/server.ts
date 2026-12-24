import app from "./app";
import { env } from "./config/env";
import { connectDB } from "./config/db";
import { ensureProductIndexes } from "./modules/products/products.indexes";
import { ensureOrderIndexes } from "./modules/orders/orders.indexes";
import { ensureReviewIndexes } from "./modules/reviews/reviews.service";
const start = async () => {
  try {
    await connectDB();
    await ensureReviewIndexes();
    await ensureProductIndexes();
    await ensureOrderIndexes();
    app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

start();