import { pgTable, text, bigint, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const passwordResetsTable = pgTable("password_resets", {
  email: text("email").primaryKey(),
  codeHash: text("code_hash").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  attempts: integer("attempts").notNull().default(0),
});

export const insertPasswordResetSchema = createInsertSchema(passwordResetsTable);
export type InsertPasswordReset = z.infer<typeof insertPasswordResetSchema>;
export type PasswordResetRow = typeof passwordResetsTable.$inferSelect;
