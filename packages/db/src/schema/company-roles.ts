// CR-196 (0041) · Nhóm quyền công ty (tách khỏi admin.ts vì giới hạn 400 dòng).
import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { admin, tenants } from "./admin";

const tsz = (name: string) => timestamp(name, { withTimezone: true });
const versionCol = () => integer("version").notNull().default(1);

/** CR-196 (0041): Nhóm quyền công ty = mức 4 khu vực. CHECK/RLS/trigger + FK contracts_role_id → app_roles ở SQL 0041. */
export const companyRoles = admin.table(
  "company_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: jsonb("name").$type<{ vi: string; en?: string }>().notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    contractsLevel: text("contracts_level", { enum: ["none", "read", "write", "admin"] })
      .notNull()
      .default("none"),
    contractsRoleId: uuid("contracts_role_id"),
    staffLevel: text("staff_level", { enum: ["view", "admin"] })
      .notNull()
      .default("view"),
    permLevel: text("perm_level", { enum: ["none", "admin"] })
      .notNull()
      .default("none"),
    taskLevel: text("task_level", { enum: ["own", "assign", "all"] })
      .notNull()
      .default("own"),
    version: versionCol(),
    createdAt: tsz("created_at").notNull().defaultNow(),
    updatedAt: tsz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    unique("company_roles_tenant_id_uq").on(t.tenantId, t.id),
    unique("company_roles_tenant_key_uq").on(t.tenantId, t.key),
    uniqueIndex("company_roles_tenant_name_uq").on(t.tenantId, sql`lower(${t.name} ->> 'vi')`),
  ],
);
