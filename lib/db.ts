import { MongoClient, Db, Collection, ObjectId } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/stringroute";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    const client = new MongoClient(MONGODB_URI);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  const client = new MongoClient(MONGODB_URI);
  clientPromise = client.connect();
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db("stringroute");
}

export interface UserDoc {
  _id?: ObjectId;
  name: string;
  email: string;
  password: string;
  createdAt?: Date;
  data?: {
    name?: string;
    email?: string;
    password?: string;
  };
}

export interface RouteDoc {
  _id?: ObjectId;
  name?: string;
  path: string;
  method: string;
  statusCode?: number;
  responseJson: unknown;
  createdAt?: Date;
  updatedAt?: Date;
}

export async function getUsersCollection(): Promise<Collection<UserDoc>> {
  const db = await getDb();
  return db.collection<UserDoc>("users");
}

export async function getRoutesCollection(): Promise<Collection<RouteDoc>> {
  const db = await getDb();
  return db.collection<RouteDoc>("routes");
}

export { ObjectId };
export default clientPromise;
