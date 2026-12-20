import { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify, errors } from "jose";
import { ObjectId } from "mongodb";
import { env } from "../config/env";
import { getDB } from "../config/db";
import { ApiError } from "../utils/ApiError";

export type Role = "admin" | "seller" | "buyer";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        role: Role;
        status: string;
      };
    }
  }
}

const jwks = createRemoteJWKSet(new URL(`${env.authUrl}/api/auth/jwks`));

export const verifyToken = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Missing authorization token");
  }
  const token = header.slice(7);

  let userId: string;
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.authUrl,
      audience: env.authUrl,
    });
    if (!payload.sub) throw new Error("Token has no subject");
    userId = payload.sub;
  } catch (err) {
    if (err instanceof errors.JWTExpired) {
      throw new ApiError(401, "Token expired");
    }
    throw new ApiError(401, "Invalid token");
  }

  if (!ObjectId.isValid(userId)) {
    throw new ApiError(401, "Invalid token");
  }

  const user = await getDB()
    .collection("user")
    .findOne({ _id: new ObjectId(userId) });

  if (!user) throw new ApiError(401, "User not found");
  if (user.status === "blocked") {
    throw new ApiError(403, "Your account has been blocked");
  }

  req.user = {
    id: userId,
    email: user.email,
    name: user.name,
    role: (user.role ?? "buyer") as Role,
    status: user.status ?? "active",
  };
  next();
};

const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new ApiError(401, "Authentication required");
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, "You do not have permission to do this");
    }
    next();
  };

export const verifyAdmin = requireRole("admin");
export const verifySeller = requireRole("seller");
export const verifyBuyer = requireRole("buyer");