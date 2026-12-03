// CR-190/191 · TD-339 · RLS «theo người» và «nội bộ» của gói contracts: `msg_conv_prefs` (0126: chỉ hàng của CHÍNH người xem) và
// `connect_settings` (0129: người ngoài/đối tác không đọc, không ghi). Suite theo tenant (rls-packs.int.test.ts) không đặt `app.user_id`
// nên không đi được bảng đầu; bảng sau còn cần ca «người ngoài» ⇒ viết riêng.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { tenantId, userId } from "./builders";
import { asRole, cloneDb, openOwner, pgCode, type Sql } from "./db";

const A = tenantId(941);
const B = tenantId(942);
const U1 = userId(941); // người tạo ưu tiên hội thoại, tenant A
const U2 = userId(942); // đồng nghiệp cùng tenant A (người được giao khác người tạo)
const U3 = userId(943); // người của tenant B
const CONV = "0193a000-0000-7000-8000-00000000c041";
const ORG = "0193a000-0000-7000-8000-000000000a41";

let owner: Sql;
beforeAll(async () => {
  await cloneDb("full");
  owner = openOwner(2);
  await owner.unsafe(`
    truncate contracts.msg_conv_prefs, contracts.connect_settings;
    insert into contracts.msg_conv_prefs (tenant_id, user_id, conv_kind, conv_id, pinned_at)
      values ('${A}', '${U1}', 'partner', '${CONV}', now());
    insert into contracts.connect_settings (tenant_id, invite_by) values ('${A}', 'admin'), ('${B}', 'all')`);
});
afterAll(async () => {
  await owner.end({ timeout: 2 });
});

/** Chạy dưới role `contracts_rw`, tenant + người xem (+ công ty ngoài nếu có) như `withPackScope`; hoàn tác. */
const as = <R>(tenant: string, user: string, ext: string, fn: (tx: Sql) => Promise<R>) =>
  asRole(
    "contracts_rw",
    tenant,
    async (tx) => {
      await tx.unsafe(
        "select set_config('app.user_id', $1, true), set_config('app.ext_org_id', $2, true)",
        [user, ext],
      );
      return fn(tx);
    },
    { rollback: true },
  );
const count = (tenant: string, user: string, ext: string, table: string) =>
  as(
    tenant,
    user,
    ext,
    async (tx) =>
      ((await tx.unsafe(`select count(*)::int as n from contracts.${table}`))[0]?.n as number) ??
      -1,
  );
const ins = (user: string) =>
  `insert into contracts.msg_conv_prefs (tenant_id, user_id, conv_kind, conv_id, marked_unread_at)
   values (current_setting('app.tenant_id')::uuid, '${user}', 'partner', '0193a000-0000-7000-8000-00000000c042', now())`;

describe("contracts.msg_conv_prefs · RLS theo người", () => {
  it("CR-190 · chủ thấy hàng của mình; đồng nghiệp cùng tenant (khác người tạo) và tenant B (dù mạo user_id của chủ) thấy 0", async () => {
    expect([
      await count(A, U1, "internal", "msg_conv_prefs"),
      await count(A, U2, "internal", "msg_conv_prefs"),
      await count(B, U1, "internal", "msg_conv_prefs"),
      await count(B, U3, "internal", "msg_conv_prefs"),
    ]).toEqual([1, 0, 0, 0]);
  });
  it("CR-190 · người ngoài (đối tác) mạo user_id của chủ vẫn thấy 0 và không ghi được", async () => {
    expect(await count(A, U1, ORG, "msg_conv_prefs")).toBe(0);
    expect(await pgCode(() => as(A, U1, ORG, (tx) => tx.unsafe(ins(U1))))).toBe("42501");
  });
  it("CR-190 · ghi: chỉ cho chính mình; đồng nghiệp không sửa/xoá được hàng của chủ; không ghi thay người khác; tenant B không ghi vào A", async () => {
    expect(await pgCode(() => as(A, U1, "internal", (tx) => tx.unsafe(ins(U1))))).toBeNull();
    expect(await pgCode(() => as(A, U2, "internal", (tx) => tx.unsafe(ins(U1))))).toBe("42501");
    const n = await as(A, U2, "internal", async (tx) => [
      (await tx.unsafe("update contracts.msg_conv_prefs set pinned_at = null")).count,
      (await tx.unsafe("delete from contracts.msg_conv_prefs")).count,
    ]);
    expect(n).toEqual([0, 0]);
    expect(
      await pgCode(() =>
        as(B, U1, "internal", (tx) =>
          tx.unsafe(
            `insert into contracts.msg_conv_prefs (tenant_id, user_id, conv_kind, conv_id) values ('${A}', '${U1}', 'partner', '${CONV}')`,
          ),
        ),
      ),
    ).toBe("42501");
    expect(await count(A, U1, "internal", "msg_conv_prefs")).toBe(1); // hàng của chủ còn nguyên
  });
});

describe("contracts.connect_settings · chỉ nội bộ", () => {
  it("CR-191 · người nội bộ thấy đúng hàng tenant mình; người ngoài (đối tác) thấy 0 và không ghi/sửa được", async () => {
    expect(await count(A, U1, "internal", "connect_settings")).toBe(1);
    expect(await count(A, U2, "internal", "connect_settings")).toBe(1); // không phụ thuộc người tạo
    expect(await count(A, U1, ORG, "connect_settings")).toBe(0);
    expect(
      (
        await as(A, U1, ORG, (tx) =>
          tx.unsafe("update contracts.connect_settings set invite_by = 'all'"),
        )
      ).count,
    ).toBe(0);
    expect(
      await pgCode(() =>
        as(A, U1, ORG, (tx) =>
          tx.unsafe(
            "insert into contracts.connect_settings (tenant_id) values (current_setting('app.tenant_id')::uuid)",
          ),
        ),
      ),
    ).toBe("42501");
  });
});
