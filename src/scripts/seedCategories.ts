import { connectDB } from "../config/db";
import { slugify } from "../utils/slugify";

const names = [
  "Website Templates",
  "UI Kits",
  "Source Code",
  "Graphics",
  "Illustrations",
  "E-books",
  "Presentation Templates",
];

const run = async () => {
  const db = await connectDB();
  for (const name of names) {
    const slug = slugify(name);
    await db.collection("categories").updateOne(
      { slug },
      {
        $setOnInsert: {
          name,
          slug,
          description: "",
          isActive: true,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
  }
  console.log("Categories seeded");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});