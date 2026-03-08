import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core"

// 1️⃣ تعريف enum
export const roleEnum = pgEnum("role", ["SuperAdmin","admin", "teacher","Parent","student"])

export const users = pgTable("users", {
  id: serial("id").primaryKey(),

  email: text("email").notNull().unique(),

  password: text("password").notNull(),


  role: roleEnum("role").notNull().default("student"),

  otp: text("otp"),
  otpExpires: timestamp("otp_expires"),

  createdAt: timestamp("created_at").defaultNow()
})

export const refreshTokens = pgTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  token: text("token").notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
})