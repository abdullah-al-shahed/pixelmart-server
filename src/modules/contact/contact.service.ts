import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { isEmail, toStr } from "../../utils/validators";

export async function saveMessage(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = toStr(b.name);
  const email = toStr(b.email).toLowerCase();
  const message = toStr(b.message);

  if (name.length < 2 || name.length > 60) throw new ApiError(400, "Name must be 2 to 60 characters");
  if (!isEmail(email)) throw new ApiError(400, "Enter a valid email address");
  if (message.length < 10 || message.length > 1000) {
    throw new ApiError(400, "Message must be 10 to 1000 characters");
  }

  const result = await getDB()
    .collection("messages")
    .insertOne({ name, email, message, createdAt: new Date() });
  return { _id: result.insertedId };
}