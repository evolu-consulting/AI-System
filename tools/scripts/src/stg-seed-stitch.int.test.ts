// CR-202 · stg-seed Stitch: feature + entitlement + nhóm + catalog; người trong nhóm thấy app, người ngoài nhóm thì không; chạy lại không đổi.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createDb, type Db } from "@ai/db";
import { tenants, users } from "@ai/test-kit/builders";
import { cloneDb, openOwner, type Sql } from "@ai/test-kit/db";
import { urls, withCreds } from "@ai/test-kit/env";
import { myApps } from "../../../apps/admin-api/src/modules/app-catalog/app-catalog.service";
import { STITCH_FEATURE, STITCH_GROUP, seedStitch } from "./stg-seed-stitch";

const URL = "https://app-test.example.com/stitch";
let sql: Sql;
let db: Db;
let tid = "";
let tkey = "";
let adminId = "";
let withAccess = "";
let without = "";

beforeAll(async () => {
  await cloneDb("full");
  sql = openOwner(2);
  [tid] = (await tenants(sql, 1, 71)) as [string];
  [adminId, withAccess, without] = (await users(sql, tid, 3, { from: 71 })) as [
    string,
    string,
    string,
  ];
  const [t] = await sql<{ key: string }[]>`select key from admin.tenants where id = ${tid}::uuid`;
  tkey = (t as { key: string }).key;
  // Catalog của DB test có thể rỗng (seed khởi động admin-api chưa chạy) ⇒ test tự không dựa vào hàng stitch có sẵn.
  await sql`delete from admin.app_catalog where key = 'stitch'`;
  db = createDb(withCreds(urls().owner, "admin_api", "admin_api_dev_pw"), { max: 3 });
});
afterAll(async () => {
  await db.close();
  await sql.end();
});

const run = () =>
  seedStitch({
    db,
    tenantId: tid,
    tenantKey: tkey,
    actorId: adminId,
    url: URL,
    members: ["u72"],
  });
const stitchFor = async (userId: string) => {
  const r = await myApps(
    { db },
    { userId, tenantId: tid, tenantKey: tkey, role: "member", sid: null },
  );
  return r.items.some((a) => a.key === "stitch");
};

describe("CR-202 · stg-seed Stitch", () => {
  it("lần đầu: tạo feature + hàng catalog; người trong nhóm thấy Stitch, người ngoài nhóm không", async () => {
    const r = await run();
    expect(r.featureCreated).toBe(true);
    expect(r.catalog).toBe("inserted");
    expect(r.membersAdded).toEqual(["u72"]);
    expect(await stitchFor(withAccess)).toBe(true);
    expect(await stitchFor(without)).toBe(false);
    const [c] =
      await sql`select url, sso, enabled, required_feature from admin.app_catalog where key = 'stitch'`;
    expect(c).toMatchObject({
      url: URL,
      sso: true,
      enabled: true,
      required_feature: STITCH_FEATURE,
    });
  });

  it("chạy lại: không tạo trùng, không đổi gì", async () => {
    const r = await run();
    expect(r).toEqual({ featureCreated: false, membersAdded: [], catalog: "unchanged" });
    const [n] = await sql`select
      (select count(*)::int from admin.features where key = ${STITCH_FEATURE}) as f,
      (select count(*)::int from admin.groups where tenant_id = ${tid}::uuid and key = ${STITCH_GROUP}) as g,
      (select count(*)::int from admin.app_catalog where key = 'stitch') as c`;
    expect(n).toEqual({ f: 1, g: 1, c: 1 });
  });

  it("hàng catalog bị sửa lệch (URL, tắt) ⇒ chạy lại đưa về chuẩn", async () => {
    await sql`update admin.app_catalog set url = '', enabled = false where key = 'stitch'`;
    expect((await run()).catalog).toBe("updated");
    expect(await stitchFor(withAccess)).toBe(true);
  });
});
