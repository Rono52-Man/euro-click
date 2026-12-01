import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const orders=sqliteTable("orders",{id:integer("id").primaryKey({autoIncrement:true}),orderNumber:text("order_number").notNull().unique(),customerName:text("customer_name").notNull(),phone:text("phone").notNull(),email:text("email").notNull().default(""),routeType:text("route_type").notNull(),itemsJson:text("items_json").notNull().default("[]"),total:integer("total"),currency:text("currency").notNull().default("EUR"),status:text("status").notNull().default("new"),paymentStatus:text("payment_status").notNull().default("not_started"),sourceJson:text("source_json").notNull().default("{}"),notes:text("notes").notNull().default(""),createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),updatedAt:text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)});

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const adminUsers = sqliteTable("admin_users", {
  email: text("email").primaryKey(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
