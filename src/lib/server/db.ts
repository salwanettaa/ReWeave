import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalDb = globalThis as typeof globalThis & { reweavePrisma?: PrismaClient };
const connectionString = process.env.DATABASE_URL ?? "postgresql://reweave:reweave@127.0.0.1:5432/reweave";
const adapter = new PrismaPg({ connectionString });

export const db = globalDb.reweavePrisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalDb.reweavePrisma = db;

export function databaseAvailable() { return Boolean(process.env.DATABASE_URL); }
