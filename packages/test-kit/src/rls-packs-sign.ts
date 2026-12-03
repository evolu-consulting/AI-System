// CR-181/182/191 · TD-339 · bảng ký trên tài liệu, liên kết ký đối tác, cài đặt kết nối của gói `contracts` (migration 0121–0129) khai cho bộ RLS.
// Cha khai trước con; hàng ghi qua role dùng cha giả (RLS WITH CHECK chặn trước FK). RLS các bảng này chỉ theo tenant ⇒ không có khái niệm
// «người được giao» (khác `msg_conv_prefs`: RLS theo người, kiểm ở rls-packs-contracts-user.int.test.ts).
import type { Sql } from "./db";
import { one, rnd, who } from "./rls-packs-helpers";
import type { RlsTable } from "./rls-suite";

const PARTS = '[{"page":1,"x":0.1,"y":0.1,"w":0.2,"h":0.1}]';
const SHA = "a".repeat(64);
const HASH = "decode(md5(random()::text) || md5(random()::text), 'hex')";

const contract = (o: Sql, t: string): Promise<string> =>
  one(
    o,
    "insert into contracts.contracts (tenant_id, title, status, created_by) values ($1, 'HD', 'done', $2)",
    [t, who],
  );
const file = (o: Sql, t: string): Promise<string> =>
  one(
    o,
    "insert into contracts.files (tenant_id, org, file_id, name, mime, size_bytes, created_by) values ($1, $2, $3, 'a.pdf', 'application/pdf', 1, $4)",
    [t, `t_${t}`, crypto.randomUUID(), who],
  );
/** Tài liệu cần ký: HĐ + tệp + `sign_docs`. */
async function doc(o: Sql, t: string): Promise<{ c: string; f: string }> {
  const c = await contract(o, t);
  const f = await file(o, t);
  await o.unsafe(
    "insert into contracts.sign_docs (tenant_id, contract_id, file_id, set_by) values ($1, $2, $3, $4)",
    [t, c, f, who],
  );
  return { c, f };
}
async function version(o: Sql, t: string): Promise<string> {
  const { c, f } = await doc(o, t);
  return one(
    o,
    "insert into contracts.sign_versions (tenant_id, contract_id, file_id, seq, out_file_id, sha256, signed_by) values ($1, $2, $3, 1, $4, $5, $6)",
    [t, c, f, await file(o, t), SHA, who],
  );
}
const link = async (o: Sql, t: string): Promise<string> =>
  one(
    o,
    `insert into contracts.partner_sign_links (tenant_id, contract_id, contact_id, token_hash, expires_at, created_by)
     values ($1, $2, $3, ${HASH}, now() + interval '7 days', $4)`,
    [t, await contract(o, t), crypto.randomUUID(), who],
  );

export const signTables: RlsTable[] = [
  {
    name: "sign_docs", // khoá chính ghép (contract_id, file_id) ⇒ dò theo contract_id
    pk: "contract_id",
    seed: async (o, t) => (await doc(o, t)).c,
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.sign_docs (tenant_id, contract_id, file_id, set_by) values ($1, $2, $3, $4)",
        [t, rnd(pk), crypto.randomUUID(), who],
      ),
  },
  {
    name: "sign_versions",
    seed: version,
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.sign_versions (id, tenant_id, contract_id, file_id, seq, out_file_id, sha256, signed_by) values ($1, $2, $3, $4, 1, $5, $6, $7)",
        [rnd(pk), t, crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), SHA, who],
      ),
  },
  {
    name: "sign_fields",
    seed: async (o, t) => {
      const { c, f } = await doc(o, t);
      return one(
        o,
        "insert into contracts.sign_fields (tenant_id, contract_id, file_id, side, signer_kind, signer_ref, parts, created_by) values ($1, $2, $3, 'A', 'user', $4, $5::text::jsonb, $6)",
        [t, c, f, who, PARTS, who],
      );
    },
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.sign_fields (id, tenant_id, contract_id, file_id, side, signer_kind, signer_ref, parts, created_by) values ($1, $2, $3, $4, 'A', 'user', $5, $6::text::jsonb, $7)",
        [rnd(pk), t, crypto.randomUUID(), crypto.randomUUID(), who, PARTS, who],
      ),
  },
  {
    name: "sign_marks",
    seed: async (o, t) =>
      one(
        o,
        "insert into contracts.sign_marks (tenant_id, version_id, signer_id, placement, parts, user_signature_id) values ($1, $2, $3, 'free', $4::text::jsonb, $5)",
        [t, await version(o, t), who, PARTS, crypto.randomUUID()],
      ),
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.sign_marks (id, tenant_id, version_id, signer_id, placement, parts, user_signature_id) values ($1, $2, $3, $4, 'free', $5::text::jsonb, $6)",
        [rnd(pk), t, crypto.randomUUID(), who, PARTS, crypto.randomUUID()],
      ),
  },
  {
    name: "partner_sign_links",
    seed: link,
    insert: (tx, t, pk) =>
      tx.unsafe(
        `insert into contracts.partner_sign_links (id, tenant_id, contract_id, contact_id, token_hash, expires_at, created_by)
         values ($1, $2, $3, $4, ${HASH}, now() + interval '7 days', $5)`,
        [rnd(pk), t, crypto.randomUUID(), crypto.randomUUID(), who],
      ),
  },
  {
    name: "partner_quick_signatures",
    seed: async (o, t) =>
      one(
        o,
        "insert into contracts.partner_quick_signatures (tenant_id, link_id, method, png) values ($1, $2, 'type', decode('01', 'hex'))",
        [t, await link(o, t)],
      ),
    insert: (tx, t, pk) =>
      tx.unsafe(
        "insert into contracts.partner_quick_signatures (id, tenant_id, link_id, method, png) values ($1, $2, $3, 'type', decode('01', 'hex'))",
        [rnd(pk), t, crypto.randomUUID()],
      ),
  },
  {
    name: "connect_settings", // khoá chính = tenant_id
    pk: "tenant_id",
    seed: async (o, t) =>
      (
        (await o.unsafe(
          "insert into contracts.connect_settings (tenant_id) values ($1) returning tenant_id::text as id",
          [t],
        )) as unknown as { id: string }[]
      )[0]?.id as string,
    insert: (tx, t) =>
      tx.unsafe("insert into contracts.connect_settings (tenant_id) values ($1)", [t]),
  },
];
