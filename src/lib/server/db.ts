import { PrismaClient } from "@prisma/client";

const globalDb = globalThis as typeof globalThis & { reweavePrisma?: PrismaClient };

export const db = globalDb.reweavePrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalDb.reweavePrisma = db;

export function databaseAvailable() { return Boolean(process.env.DATABASE_URL); }
