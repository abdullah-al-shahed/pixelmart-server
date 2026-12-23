import { randomUUID } from "crypto";
import { supabase, BUCKETS } from "../../config/supabase";
import { ApiError } from "../../utils/ApiError";
import { toStr } from "../../utils/validators";
import {
  FILE_TYPES,
  IMAGE_EXTENSIONS,
  MAX_FILE_BYTES,
  MAX_IMAGE_BYTES,
} from "./uploads.config";

export const createSignedUpload = async (
  user: { id: string; role: string },
  input: Record<string, unknown>
) => {
  const kind = toStr(input.kind);
  const filename = toStr(input.filename);
  const size = Number(input.size);
  const ext = filename.includes(".")
    ? (filename.split(".").pop() ?? "").toLowerCase()
    : "";

  if (!Number.isFinite(size) || size <= 0) {
    throw new ApiError(400, "File size is required");
  }

  let bucket: string;
  let path: string;

  if (kind === "image") {
    if (!IMAGE_EXTENSIONS.includes(ext)) {
      throw new ApiError(400, "Images must be JPG, PNG or WEBP");
    }
    if (size > MAX_IMAGE_BYTES) {
      throw new ApiError(400, "Images cannot be larger than 5 MB");
    }
    bucket = BUCKETS.images;
    path = `images/${user.id}/${randomUUID()}.${ext}`;
  } else if (kind === "file") {
    if (user.role !== "seller") {
      throw new ApiError(403, "Only sellers can upload product files");
    }
    if (!FILE_TYPES.map((t) => t.toLowerCase()).includes(ext)) {
      throw new ApiError(400, `Allowed file types: ${FILE_TYPES.join(", ")}`);
    }
    if (size > MAX_FILE_BYTES) {
      throw new ApiError(400, "Product files cannot be larger than 50 MB");
    }
    bucket = BUCKETS.files;
    path = `files/${user.id}/${randomUUID()}.${ext}`;
  } else {
    throw new ApiError(400, "Upload kind must be 'image' or 'file'");
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (error || !data) {
    console.error("🔥 SUPABASE ERROR:", error);
    throw new ApiError(502, "Could not prepare the upload. Please try again.");
  }

  return {
    bucket,
    path: data.path,
    token: data.token,
    publicUrl:
      kind === "image"
        ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
        : undefined,
  };
};

export const getStoredFileSize = async (key: string): Promise<number | null> => {
  const slash = key.lastIndexOf("/");
  if (slash < 1) return null;
  const dir = key.slice(0, slash);
  const name = key.slice(slash + 1);

  const { data, error } = await supabase.storage
    .from(BUCKETS.files)
    .list(dir, { search: name, limit: 10 });
  if (error || !data) return null;

  const file = data.find((f) => f.name === name);
  const size = file?.metadata?.size;
  return typeof size === "number" ? size : null;
};