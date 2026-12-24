import dotenv from "dotenv";

dotenv.config({ quiet: true });

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
  mongodbUri: required("MONGODB_URI"),
  dbName: process.env.DB_NAME ?? "pixelmart",
  clientUrl: required("CLIENT_URL"),
  authUrl: required("BETTER_AUTH_URL").replace(/\/$/, ""),
  supabaseUrl: required("SUPABASE_URL")
    .trim()
    .replace(/\/(rest|storage|auth)\/v1.*$/, "")
    .replace(/\/+$/, ""),
  supabaseServiceKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  stripeSecretKey: required("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-helium",
};
