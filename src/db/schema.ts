import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";
export const matches = pgTable("matches", {
  id: serial().primaryKey(),
  name: text().notNull(),
  kills: integer().notNull(),
  deaths: integer().notNull(),
  arena: integer().notNull(),
});
