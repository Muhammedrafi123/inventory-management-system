import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
import path from "node:path";

config({ path: path.resolve(process.cwd(), "../.env") });
config();

export const prisma = new PrismaClient();
