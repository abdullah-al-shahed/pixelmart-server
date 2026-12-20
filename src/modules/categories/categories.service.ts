import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { slugify } from "../../utils/slugify";
import { Category } from "./categories.model";

const col = () => getDB().collection<Category>("categories");

const toObjectId = (id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid category id");
  return new ObjectId(id);
};

export const listCategories = (onlyActive: boolean) =>
  col()
    .find(onlyActive ? { isActive: true } : {})
    .sort({ name: 1 })
    .toArray();

export const createCategory = async (input: {
  name?: string;
  description?: string;
}) => {
  const name = input.name?.trim();
  if (!name) throw new ApiError(400, "Category name is required");

  const slug = slugify(name);
  if (await col().findOne({ slug })) {
    throw new ApiError(409, "Category already exists");
  }

  const doc: Category = {
    name,
    slug,
    description: input.description?.trim() ?? "",
    isActive: true,
    createdAt: new Date(),
  };
  const result = await col().insertOne(doc);
  return { ...doc, _id: result.insertedId };
};

export const updateCategory = async (
  id: string,
  input: { name?: string; description?: string; isActive?: boolean }
) => {
  const update: Partial<Category> = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new ApiError(400, "Category name cannot be empty");
    update.name = name;
    update.slug = slugify(name);
  }
  if (input.description !== undefined) update.description = input.description;
  if (typeof input.isActive === "boolean") update.isActive = input.isActive;

  const result = await col().findOneAndUpdate(
    { _id: toObjectId(id) },
    { $set: update },
    { returnDocument: "after" }
  );
  if (!result) throw new ApiError(404, "Category not found");
  return result;
};

export const deleteCategory = async (id: string) => {
  const result = await col().deleteOne({ _id: toObjectId(id) });
  if (result.deletedCount === 0) throw new ApiError(404, "Category not found");
};