/**
 * Esquema completo do banco de dados do Studio Fatima Pereira.
 *
 * Convenções:
 * - Todo valor em dinheiro é guardado em CENTAVOS (inteiro), nunca em float.
 * - Datas/horas são guardadas como timestamptz (UTC) e exibidas no fuso
 *   America/Sao_Paulo.
 * - Taxas percentuais são guardadas em pontos-base (1% = 100).
 *
 * Tabelas usadas a partir da etapa 2 (financeiro, despesas) já existem aqui
 * para que o modelo seja estável desde o início.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ */
/* Acesso                                                              */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  /** Muda quando a senha é trocada; invalida sessões antigas. */
  sessionVersion: integer("session_version").notNull().default(1),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("users_email_unique").on(sql`lower(${t.email})`)]);

/** Linha única (id = 1) com as configurações do negócio. */
export const settings = pgTable("settings", {
  id: smallint("id").primaryKey().default(1),
  businessName: text("business_name").notNull().default("Studio Fatima Pereira"),
  phone: text("phone"),
  address: text("address"),
  /** Prazo em meses para manter dados de clientes inativos (LGPD, art. 15/16). */
  clientRetentionMonths: integer("client_retention_months").notNull().default(60),
  openingHour: smallint("opening_hour").notNull().default(8),
  closingHour: smallint("closing_hour").notNull().default(20),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Cadastros                                                           */
/* ------------------------------------------------------------------ */

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone"),
  birthday: date("birthday"),
  notes: text("notes"),
  /** Autorização para contato de lembretes/promoções (WhatsApp, SMS). */
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  marketingConsentAt: timestamp("marketing_consent_at", { withTimezone: true }),
  /** Preenchido quando os dados pessoais foram eliminados a pedido (LGPD, art. 18). */
  anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("clients_name_idx").on(sql`lower(${t.name})`),
  index("clients_phone_idx").on(t.phone),
]);

export const feeTypeEnum = pgEnum("fee_type", ["fixo", "percentual"]);

export const professionals = pgTable("professionals", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone"),
  specialty: text("specialty"),
  startDate: date("start_date"),
  active: boolean("active").notNull().default(true),
  /** A própria proprietária: seus atendimentos são 100% receita própria. */
  isOwner: boolean("is_owner").notNull().default(false),
  feeType: feeTypeEnum("fee_type").notNull().default("fixo"),
  /** fixo: centavos por atendimento. percentual: pontos-base (1500 = 15%). */
  feeValue: integer("fee_value").notNull().default(0),
  /** Cor usada na agenda. */
  color: text("color").notNull().default("#d8a7b1"),
  /** Dados do contrato de parceria (Lei 12.592/2012, art. 1º-A). */
  contractSignedAt: date("contract_signed_at"),
  contractNotes: text("contract_notes"),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Histórico de taxas de cada profissional (nunca é alterado, só acrescido). */
export const professionalFeeHistory = pgTable("professional_fee_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  professionalId: uuid("professional_id").notNull().references(() => professionals.id, { onDelete: "cascade" }),
  feeType: feeTypeEnum("fee_type").notNull(),
  feeValue: integer("fee_value").notNull(),
  validFrom: timestamp("valid_from", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("fee_history_prof_idx").on(t.professionalId, t.validFrom)]);

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category"),
  durationMinutes: integer("duration_minutes").notNull(),
  priceCents: integer("price_cents").notNull(),
  active: boolean("active").notNull().default(true),
  description: text("description"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Agenda                                                              */
/* ------------------------------------------------------------------ */

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "agendado",
  "confirmado",
  "em_atendimento",
  "concluido",
  "cancelado",
  "nao_compareceu",
]);

export const appointments = pgTable("appointments", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "restrict" }),
  professionalId: uuid("professional_id").notNull().references(() => professionals.id, { onDelete: "restrict" }),
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: "restrict" }),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  priceCents: integer("price_cents").notNull(),
  status: appointmentStatusEnum("status").notNull().default("agendado"),
  notes: text("notes"),
  cancelReason: text("cancel_reason"),
  completedAt: timestamp("completed_at", { withTimezone: true }),

  /* Retrato financeiro congelado no momento da conclusão. Nunca é
     recalculado por mudanças posteriores na taxa do profissional. */
  feeType: feeTypeEnum("fee_type"),
  feeValue: integer("fee_value"),
  /** Taxa devida à proprietária por este atendimento. */
  feeCents: integer("fee_cents"),
  /** Valor destinado ao profissional. */
  professionalShareCents: integer("professional_share_cents"),
  /** Receita da proprietária (taxa, ou valor integral quando ela atende). */
  ownerRevenueCents: integer("owner_revenue_cents"),
  performedByOwner: boolean("performed_by_owner"),

  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("appointments_starts_idx").on(t.startsAt),
  index("appointments_prof_idx").on(t.professionalId, t.startsAt),
  index("appointments_client_idx").on(t.clientId, t.startsAt),
  index("appointments_status_idx").on(t.status),
]);

/** Histórico de tudo que acontece com um agendamento. */
export const appointmentHistory = pgTable("appointment_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  appointmentId: uuid("appointment_id").notNull().references(() => appointments.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  fromStatus: appointmentStatusEnum("from_status"),
  toStatus: appointmentStatusEnum("to_status"),
  details: jsonb("details"),
  createdAt: createdAt(),
}, (t) => [index("appointment_history_appt_idx").on(t.appointmentId, t.createdAt)]);

/* ------------------------------------------------------------------ */
/* Financeiro (telas na etapa 2)                                       */
/* ------------------------------------------------------------------ */

export const paymentMethodEnum = pgEnum("payment_method", [
  "dinheiro",
  "pix",
  "debito",
  "credito",
  "outro",
]);

/** Pagamento das taxas feito por um profissional à proprietária. */
export const feePayments = pgTable("fee_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  professionalId: uuid("professional_id").notNull().references(() => professionals.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(),
  paidAt: date("paid_at").notNull(),
  method: paymentMethodEnum("method").notNull().default("pix"),
  notes: text("notes"),
  createdAt: createdAt(),
}, (t) => [index("fee_payments_prof_idx").on(t.professionalId, t.paidAt)]);

/** Quanto de cada pagamento quita cada atendimento. */
export const feePaymentAllocations = pgTable("fee_payment_allocations", {
  id: uuid("id").primaryKey().defaultRandom(),
  feePaymentId: uuid("fee_payment_id").notNull().references(() => feePayments.id, { onDelete: "cascade" }),
  appointmentId: uuid("appointment_id").notNull().references(() => appointments.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(),
}, (t) => [index("fee_alloc_appt_idx").on(t.appointmentId)]);

/** Forma de pagamento usada pela cliente em cada atendimento. */
export const appointmentPayments = pgTable("appointment_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  appointmentId: uuid("appointment_id").notNull().references(() => appointments.id, { onDelete: "cascade" }),
  method: paymentMethodEnum("method").notNull(),
  amountCents: integer("amount_cents").notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
});

export const expenseCategories = pgTable("expense_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  description: text("description").notNull(),
  categoryId: uuid("category_id").references(() => expenseCategories.id, { onDelete: "set null" }),
  amountCents: integer("amount_cents").notNull(),
  dueDate: date("due_date").notNull(),
  paidAt: date("paid_at"),
  method: paymentMethodEnum("method"),
  recurring: boolean("recurring").notNull().default(false),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("expenses_due_idx").on(t.dueDate)]);

export type Client = typeof clients.$inferSelect;
export type Professional = typeof professionals.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type AppointmentStatus = (typeof appointmentStatusEnum.enumValues)[number];
export type FeeType = (typeof feeTypeEnum.enumValues)[number];
