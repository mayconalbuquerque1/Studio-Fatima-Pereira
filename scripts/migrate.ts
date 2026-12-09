import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

async function main() {
  // Para migrações prefira a conexão de sessão (porta 5432); cai para DATABASE_URL.
  const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida");
  const { hostname, port } = new URL(url);
  console.log(`Atualizando banco em ${hostname}:${port || 5432}…`);
  // O pooler do Supabase às vezes falha por alguns segundos (ex.: EAUTHQUERY):
  // tenta de novo até 4 vezes com espera crescente.
  for (let attempt = 1; ; attempt++) {
    const client = postgres(url, { max: 1, prepare: false, connect_timeout: 15, onnotice: () => {} });
    try {
      await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
      await client.end({ timeout: 5 });
      console.log("Banco atualizado com sucesso.");
      return;
    } catch (err) {
      await client.end({ timeout: 1 }).catch(() => {});
      const e = err as { cause?: { message?: string; code?: string }; message?: string };
      const msg = e.cause?.message ?? e.cause?.code ?? e.message;
      if (attempt >= 4) throw err;
      const wait = attempt * 5;
      console.warn(`Tentativa ${attempt} falhou (${msg}). Nova tentativa em ${wait}s…`);
      await new Promise((r) => setTimeout(r, wait * 1000));
    }
  }
}

// Nunca deixa o deploy travado: desiste após 2 minutos.
setTimeout(() => {
  console.error("Tempo esgotado ao atualizar o banco. Confira MIGRATION_DATABASE_URL/DATABASE_URL.");
  process.exit(1);
}, 120_000).unref();

main().catch((err) => {
  console.error("Falha ao atualizar o banco:", err?.cause?.message ?? err?.cause?.code ?? err?.message ?? err);
  process.exit(1);
});
