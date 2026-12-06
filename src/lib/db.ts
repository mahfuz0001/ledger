import "server-only";
import { neon } from "@neondatabase/serverless";
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Database not configured. Add DATABASE_URL to .env.local.");
  return neon(process.env.DATABASE_URL);
}
