-- Regras de integridade que o banco garante sozinho, mesmo que o código falhe.

CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
-- Dinheiro, durações e taxas nunca negativos; fim depois do início.
ALTER TABLE "services" ADD CONSTRAINT "services_price_nonneg" CHECK ("price_cents" >= 0);
--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_duration_pos" CHECK ("duration_minutes" > 0 AND "duration_minutes" <= 720);
--> statement-breakpoint
ALTER TABLE "professionals" ADD CONSTRAINT "professionals_fee_nonneg" CHECK ("fee_value" >= 0);
--> statement-breakpoint
ALTER TABLE "professionals" ADD CONSTRAINT "professionals_fee_pct_max" CHECK ("fee_type" <> 'percentual' OR "fee_value" <= 10000);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_price_nonneg" CHECK ("price_cents" >= 0);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_time_order" CHECK ("ends_at" > "starts_at");
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_completed_snapshot" CHECK (
  "status" <> 'concluido' OR ("fee_cents" IS NOT NULL AND "owner_revenue_cents" IS NOT NULL AND "professional_share_cents" IS NOT NULL AND "completed_at" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "fee_payments" ADD CONSTRAINT "fee_payments_amount_pos" CHECK ("amount_cents" > 0);
--> statement-breakpoint
ALTER TABLE "fee_payment_allocations" ADD CONSTRAINT "fee_alloc_amount_pos" CHECK ("amount_cents" > 0);
--> statement-breakpoint
ALTER TABLE "appointment_payments" ADD CONSTRAINT "appt_payments_amount_pos" CHECK ("amount_cents" > 0);
--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_amount_pos" CHECK ("amount_cents" > 0);
--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_single_row" CHECK ("id" = 1);
--> statement-breakpoint
-- Só pode existir uma profissional marcada como proprietária.
CREATE UNIQUE INDEX "professionals_single_owner" ON "professionals" ("is_owner") WHERE "is_owner";
--> statement-breakpoint
-- Impede dois atendimentos ativos do mesmo profissional no mesmo horário,
-- considerando a duração. Cancelados e faltas liberam o horário.
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_no_overlap"
  EXCLUDE USING gist (
    "professional_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("status" IN ('agendado', 'confirmado', 'em_atendimento', 'concluido'));
--> statement-breakpoint
-- Segurança (LGPD art. 46): no Supabase, as tabelas do schema "public" ficam
-- expostas pela API REST. Ativar RLS sem políticas bloqueia todo acesso por
-- essa API; o app acessa pelo usuário do banco, que não é afetado.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "clients" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "professionals" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "professional_fee_history" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "services" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "appointments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "appointment_history" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "fee_payments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "fee_payment_allocations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "appointment_payments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "expense_categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "expenses" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
INSERT INTO "settings" ("id") VALUES (1) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "expense_categories" ("name") VALUES
  ('Aluguel'), ('Energia'), ('Água'), ('Internet e telefone'), ('Materiais e produtos'),
  ('Esterilização e higiene'), ('Impostos e taxas'), ('Manutenção'), ('Marketing'), ('Outros');
