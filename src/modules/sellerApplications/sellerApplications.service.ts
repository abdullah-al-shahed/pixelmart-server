import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { ApiError } from "../../utils/ApiError";
import { isEmail, isHttpUrl, toStr } from "../../utils/validators";
import { ApplicationStatus, SellerApplication } from "./sellerApplications.model";

const users = () => getDB().collection("user");

const toObjectId = (id: string) => {
  if (!ObjectId.isValid(id)) throw new ApiError(400, "Invalid user id");
  return new ObjectId(id);
};

const STATUSES: ApplicationStatus[] = ["pending", "approved", "rejected"];

export const submitApplication = async (
  userId: string,
  input: Record<string, unknown>
) => {
  const storeName = toStr(input.storeName);
  const storeDescription = toStr(input.storeDescription);
  const contactEmail = toStr(input.contactEmail);
  const portfolioUrl = toStr(input.portfolioUrl);
  const primaryCategory = toStr(input.primaryCategory);

  if (storeName.length < 3 || storeName.length > 60) {
    throw new ApiError(400, "Store name must be 3 to 60 characters");
  }
  if (storeDescription.length < 20 || storeDescription.length > 500) {
    throw new ApiError(400, "Store description must be 20 to 500 characters");
  }
  if (!isEmail(contactEmail)) {
    throw new ApiError(400, "A valid contact email is required");
  }
  if (portfolioUrl && !isHttpUrl(portfolioUrl)) {
    throw new ApiError(400, "Portfolio link must be a valid http(s) URL");
  }
  if (!primaryCategory) {
    throw new ApiError(400, "Please choose your main product category");
  }

  const application: SellerApplication = {
    storeName,
    storeDescription,
    contactEmail,
    portfolioUrl,
    primaryCategory,
    status: "pending",
    submittedAt: new Date(),
  };

  const result = await users().updateOne(
    {
      _id: toObjectId(userId),
      role: { $nin: ["seller", "admin"] },
      "sellerApplication.status": { $ne: "pending" },
    },
    { $set: { sellerApplication: application } }
  );

  if (result.matchedCount === 0) {
    throw new ApiError(409, "You already have a pending application");
  }
  return application;
};

export const getMyApplication = async (userId: string) => {
  const user = await users().findOne(
    { _id: toObjectId(userId) },
    { projection: { sellerApplication: 1 } }
  );
  return user?.sellerApplication ?? null;
};

export const listApplications = async (q: Record<string, unknown>) => {
  const page = Math.max(Math.floor(Number(q.page) || 1), 1);
  const limit = Math.min(Math.max(Math.floor(Number(q.limit) || 10), 1), 50);

  const filter: Record<string, unknown> = {
    sellerApplication: { $exists: true },
  };
  const status = toStr(q.status) as ApplicationStatus;
  if (STATUSES.includes(status)) {
    filter["sellerApplication.status"] = status;
  }

  const [data, total, grouped] = await Promise.all([
    users()
      .find(filter, {
        projection: { name: 1, email: 1, image: 1, role: 1, sellerApplication: 1 },
      })
      .sort({ "sellerApplication.submittedAt": -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    users().countDocuments(filter),
    users()
      .aggregate([
        { $match: { sellerApplication: { $exists: true } } },
        { $group: { _id: "$sellerApplication.status", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const counts = { pending: 0, approved: 0, rejected: 0 };
  grouped.forEach((g) => {
    if (STATUSES.includes(g._id)) counts[g._id as ApplicationStatus] = g.count;
  });

  return {
    data,
    counts,
    pagination: { total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) },
  };
};

export const reviewApplication = async (
  userId: string,
  decision: unknown,
  noteInput: unknown
) => {
  if (decision !== "approve" && decision !== "reject") {
    throw new ApiError(400, "Decision must be 'approve' or 'reject'");
  }
  const note = toStr(noteInput);
  if (decision === "reject" && !note) {
    throw new ApiError(400, "A reason is required when rejecting an application");
  }

  const _id = toObjectId(userId);
  const user = await users().findOne({
    _id,
    "sellerApplication.status": "pending",
  });
  if (!user) throw new ApiError(404, "No pending application found for this user");

  const app = user.sellerApplication as SellerApplication;
  const set: Record<string, unknown> = {
    "sellerApplication.status": decision === "approve" ? "approved" : "rejected",
    "sellerApplication.reviewedAt": new Date(),
    "sellerApplication.reviewNote": note,
  };

  if (decision === "approve") {
    set.role = "seller";
    set.sellerProfile = {
      storeName: app.storeName,
      bio: app.storeDescription,
      contact: app.contactEmail,
      logo: user.image ?? "",
    };
  }

  const result = await users().updateOne(
    { _id, "sellerApplication.status": "pending", role: { $ne: "admin" } },
    { $set: set }
  );
  if (result.matchedCount === 0) {
    throw new ApiError(409, "This application was already reviewed");
  }

  return { userId, status: set["sellerApplication.status"] };
};