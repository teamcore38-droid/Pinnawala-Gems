import { MongoClient } from "mongodb";

const mongoUrl = process.env.MONGO_URL;

let client = null;
let database = null;

if (mongoUrl) {
  client = new MongoClient(mongoUrl);
  database = client.db("pinnawala_gems");
} else {
  console.warn("Warning: MONGO_URL is not set. Database endpoints will return 503 until it is configured.");
}

export async function connectDatabase() {
  if (!client) {
    return;
  }

  await client.connect();
  console.log("MongoDB connected successfully.");
}

export function getCollection(name) {
  if (!database) {
    const error = new Error(`Database is not configured. Set MONGO_URL to use the ${name} endpoint.`);
    error.status = 503;
    throw error;
  }

  return database.collection(name);
}
