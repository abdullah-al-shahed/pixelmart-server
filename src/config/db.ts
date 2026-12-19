import { MongoClient, Db } from "mongodb";
import { env } from "./env";

const client = new MongoClient(env.mongodbUri);

let db: Db | null = null;

export const connectDB = async (): Promise<Db> => {
  if (db) return db;
  await client.connect();
  db = client.db(env.dbName);
  console.log(`MongoDB connected: ${env.dbName}`);
  return db;
};

export const getDB = (): Db => {
  if (!db) {
    throw new Error("Database not connected. Call connectDB() first.");
  }
  return db;
};