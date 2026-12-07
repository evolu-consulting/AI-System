// CR-202 · stg-seed Stitch: trên STAGING (stg-test) làm cho app ngoài «stitch» mở được ngay sau `up.sh`, không cần bấm ở Quản trị.
// Dùng ĐÚNG đường của nền tảng (không cơ chế thứ hai): feature = `createFeature` (features.service), entitlement + Group + grant =
// packs.repo (như enablePack), thành viên = grantGroup (như contracts-owner), hàng catalog = app-catalog.repo (insert/update).
// Idempotent; chạy lại không đổi gì khi đã đủ. Chỉ gọi từ deploy/stg-test/stg-seed.ts (đã chặn production). Không mật khẩu.
import type { FeatureCreateRequest } from "@ai/contracts/features";
import { type Db, withScope } from "@ai/db";
import { sql } from "drizzle-orm";
import { auditOf } from "../../../apps/admin-api/src/lib/audit/audit.write";
import type { Actor } from "../../../apps/admin-api/src/lib/auth-middleware";
import { configWrite } from "../../../apps/admin-api/src/lib/config/config-write";
import * as catalog from "../../../apps/admin-api/src/modules/app-catalog/app-catalog.repo";
import { DEFAULT_APPS } from "../../../apps/admin-api/src/modules/app-catalog/app-catalog.seed";
import { createFeature } from "../../../apps/admin-api/src/modules/features/features.service";
import * as packs from "../../../apps/admin-api/src/modules/packs/packs.repo";
import { grantGroup } from "./seed-community-demo.grant";

export const STITCH_FEATURE = "stitch-app";
export const STITCH_GROUP = "stitch-users";

/** URL Stitch của staging từ env (`APP_URL_STITCH` ‖ `S2_PUBLIC_STITCH_URL`): chỉ https, path đúng `/stitch`; khác ⇒ null (bỏ qua). */
export function stitchSeedUrl(env: Record<string, string | undefined>): string | null {
  const raw = (env.S2_PUBLIC_STITCH_URL ?? env.APP_URL_STITCH ?? "").trim().replace(/\/+$/, "");
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.pathname === "/stitch" && !u.search && !u.hash ? raw : null;
  } catch {
    return null;
  }
}

const FEATURE: FeatureCreateRequest = {
  key: STITCH_FEATURE,
  name: { vi: "Stitch – Kế toán", en: "Stitch – Accounting" },
  description: {},
  icon: "calculator",
  status: "on",
  command_ids: [],
};

export type StitchSeedInput = {
  db: Db;
  tenantId: string;
  tenantKey: string;
  actorId: string;
  url: string;
  /** Người được vào nhóm Stitch (nội bộ, đã có trong tenant). Người khác KHÔNG được cấp. */
  members: readonly string[];
};

export type StitchSeedResult = { featureCreated: boolean; membersAdded: string[]; catalog: string };

/** Hàng catalog Stitch chuẩn (khớp DEFAULT_APPS) + URL staging. */
const wantRow = (url: string) => {
  const d = DEFAULT_APPS.find((a) => a.key === "stitch");
  if (!d) throw new Error("stg-seed-stitch: DEFAULT_APPS thiếu hàng stitch");
  return {
    key: d.key,
    name: d.name,
    icon: d.icon,
    url,
    audience: d.audience,
    required_feature: STITCH_FEATURE,
    sso: true,
    sort_order: d.sortOrder,
    enabled: true,
  };
};

export async function seedStitch(i: StitchSeedInput): Promise<StitchSeedResult> {
  const call = {
    ctx: { db: i.db },
    scope: { kind: "platform" } as const,
    actor: { userId: i.actorId } as Actor, // features.service chỉ đọc actor.userId
  };
  // (a) feature `stitch-app` — không có ⇒ tạo bằng chính service Quản trị › Tính năng.
  const [f] = await withScope(
    i.db,
    call.scope,
    async (tx) =>
      (await tx.execute(
        sql`select id from admin.features where key = ${STITCH_FEATURE}`,
      )) as unknown as { id: string }[],
  );
  const featureId = f?.id ?? (await createFeature(call, FEATURE)).id;
  // (c) entitlement cho tenant + Group + grant (như enablePack, một tx config).
  await configWrite(call, "entitlement.save", async (tx, ch) => {
    const ent = await packs.enableEntitlements(tx, {
      tenantId: i.tenantId,
      featureIds: [featureId],
      actorId: i.actorId,
    });
    const grp = await packs.insertRoleGroups(tx, {
      tenantId: i.tenantId,
      actorId: i.actorId,
      rows: [{ key: STITCH_GROUP, name: { vi: "Người dùng Stitch", en: "Stitch users" } }],
    });
    const grants = await packs.insertRoleGrants(tx, {
      tenantId: i.tenantId,
      actorId: i.actorId,
      pairs: [{ grp: STITCH_GROUP, feat: STITCH_FEATURE }],
    });
    if (ent > 0) ch.changed({ entity: "entitlement", tenantId: i.tenantId });
    if (grp > 0) ch.changed({ entity: "group", tenantId: i.tenantId });
    if (grants > 0) ch.changed({ entity: "grant", tenantId: i.tenantId });
    // Bất biến: có sự kiện ⇔ có audit (như packAudit của enablePack).
    if (ent + grp + grants > 0)
      ch.audit(
        auditOf("grant", "entitlement", {
          entityId: featureId,
          entityName: STITCH_FEATURE,
          tenantId: i.tenantId,
          before: null,
          after: { feature_id: featureId, tenant_id: i.tenantId },
          summary: { op: "stg-seed.stitch", group: STITCH_GROUP, feature: STITCH_FEATURE },
        }),
      );
  });
  const membersAdded = await grantGroup(i.db, i.tenantKey, STITCH_GROUP, i.members);
  // (b) hàng catalog: chưa có ⇒ chèn; có rồi ⇒ chỉ sửa khi lệch (idempotent, không tăng version vô ích).
  const row = wantRow(i.url);
  const state = await withScope(i.db, call.scope, async (tx) => {
    const cur = await catalog.findOne(tx, "stitch");
    if (!cur) {
      await catalog.insert(tx, row, i.actorId);
      return "inserted";
    }
    const same =
      cur.url === row.url &&
      cur.enabled &&
      cur.sso &&
      cur.requiredFeature === STITCH_FEATURE &&
      cur.audience === row.audience;
    if (same) return "unchanged";
    await catalog.update(
      tx,
      "stitch",
      {
        url: row.url,
        enabled: true,
        sso: true,
        audience: row.audience,
        required_feature: STITCH_FEATURE,
      },
      i.actorId,
    );
    return "updated";
  });
  return { featureCreated: !f, membersAdded, catalog: state };
}
