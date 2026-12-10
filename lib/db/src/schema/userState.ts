import { pgTable, text, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userStateTable = pgTable("user_state", {
  userId: text("user_id")
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  state: text("state").notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});

export const insertUserStateSchema = createInsertSchema(userStateTable);
export type InsertUserState = z.infer<typeof insertUserStateSchema>;
export type UserStateRow = typeof userStateTable.$inferSelect;
