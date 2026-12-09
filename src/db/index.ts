import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida. Veja o arquivo .env.example.");
  // prepare:false é necessário no pooler de transações do Supabase.
  // connect_timeout: falha em 10s em vez de deixar a página carregando sem fim
  return postgres(url, { prepare: false, max: 5, connect_timeout: 10, idle_timeout: 20, max_lifetime: 60 * 5 });
}

const pg = globalForDb.pg ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.pg = pg;

export const db = drizzle(pg, { schema });
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
