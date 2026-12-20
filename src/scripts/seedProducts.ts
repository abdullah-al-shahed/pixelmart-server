import { ObjectId } from "mongodb";
import { connectDB } from "../config/db";
import { slugify } from "../utils/slugify";

const sellers = [
  { id: new ObjectId(), name: "Pixel Studio" },
  { id: new ObjectId(), name: "Nova Creative" },
  { id: new ObjectId(), name: "CodeCraft" },
];

const items = [
  ["Aurora Landing Page Kit", "Website Templates", 49, 39, "HTML", "24 MB"],
  ["Dashboard UI Kit Pro", "UI Kits", 59, 0, "FIG", "48 MB"],
  ["Next.js SaaS Starter", "Source Code", 99, 79, "ZIP", "12 MB"],
  ["Gradient Mesh Pack", "Graphics", 19, 0, "PNG", "180 MB"],
  ["Flat Character Illustrations", "Illustrations", 29, 25, "SVG", "35 MB"],
  ["Mastering UX E-book", "E-books", 15, 0, "PDF", "8 MB"],
  ["Startup Pitch Deck", "Presentation Templates", 24, 19, "PPTX", "20 MB"],
  ["Mobile App UI Kit", "UI Kits", 45, 0, "FIG", "60 MB"],
  ["Portfolio Website Template", "Website Templates", 35, 29, "HTML", "15 MB"],
  ["React Admin Panel", "Source Code", 79, 0, "ZIP", "9 MB"],
  ["3D Icon Set", "Graphics", 39, 32, "PNG", "220 MB"],
  ["Business Presentation Pack", "Presentation Templates", 29, 0, "PPTX", "30 MB"],
] as const;

const run = async () => {
  const db = await connectDB();
  const products = db.collection("products");
  const now = new Date();

  const docs = items.map(([name, cat, price, discount, fileType, fileSize], i) => {
    const seller = sellers[i % sellers.length]!;
    const finalPrice = discount > 0 ? discount : price;
    return {
      name,
      slug: slugify(name),
      categoryId: new ObjectId(),
      categoryName: cat,
      categorySlug: slugify(cat),
      sellerId: seller.id,
      sellerName: seller.name,
      shortDescription: `${name}, ready to use and easy to customize.`,
      description: `${name} is a high quality digital product built for designers and developers. Includes full documentation and free updates.`,
      thumbnail: `https://picsum.photos/seed/pixelmart${i}/640/480`,
      previewImages: [
        `https://picsum.photos/seed/pixelmart${i}a/1200/800`,
        `https://picsum.photos/seed/pixelmart${i}b/1200/800`,
      ],
      price,
      ...(discount > 0 ? { discountPrice: discount } : {}),
      finalPrice,
      tags: [slugify(cat), "digital", "premium"],
      fileType,
      fileSize,
      fileKey: `seed/${slugify(name)}.zip`,
      status: "approved",
      totalSales: Math.floor(Math.random() * 200),
      avgRating: Number((3.5 + Math.random() * 1.5).toFixed(1)),
      reviewCount: Math.floor(Math.random() * 40),
      createdAt: new Date(now.getTime() - i * 86400000),
      updatedAt: now,
    };
  });

  await products.insertMany(docs);
  console.log(`Seeded ${docs.length} products`);
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});