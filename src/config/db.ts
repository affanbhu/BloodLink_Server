
import "dotenv/config";
import { MongoClient, Db } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from the .env file");
}

const client = new MongoClient(MONGODB_URI);

let database: Db;

export async function connectDB(): Promise<Db> {
  try {
    await client.connect();

    database = client.db("bloodlink");

    await database.command({ ping: 1 });

    console.log("MongoDB connected successfully!");
    console.log(`Database: ${database.databaseName}`);

    return database;
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
}

export function getDB(): Db {
  if (!database) {
    throw new Error("Database is not connected yet");
  }

  return database;
}

export function getMongoClient(): MongoClient {
  return client;
}
