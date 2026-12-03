// esign-multi · int (quyền/tenant viết TRƯỚC code phần đó): nhiều nhà cung cấp song song (DocuSign GIẢ cục bộ + ký thử selfsign) —
// settings trả providers + default, chỉ owner đổi default (khả dụng), gửi ký theo provider chỉ định vs mặc định công ty, provider không
// khả dụng ⇒ 422, envelope cũ vẫn làm mới bằng provider LƯU sau khi đổi default; người ký công ty = tài khoản gửi (bỏ email client),
// "Ký ngay" chỉ người ký công ty (403); trang ký HTML + anchor; cách ly tenant (default theo công ty, không thấy envelope chéo).
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { selfsignProvider } from "../../../apps/hub-api/src/modules/packs/contracts/adapters/esign.selfsign";
import { type EsignCtx, startEsign } from "../cf-esign/_support/esign";
import { arrange, CBASE, insContract, insFile, P, pdf, T } from "../HD1/_support/hd1";

let c: EsignCtx;
beforeAll(async () => {
  c = await startEsign([selfsignProvider()]);
}, 120_000);
afterAll(async () => {
  await c?.stop();
});

const SET = "/pack/contracts/esign/settings";
const LAN_EMAIL = "lan@acme-multi.test";
const SIGNERS = [
  { role: "company", name: "Giả mạo", email: "spoof@evil.test" },
  { role: "partner", name: "Đối tác <B>", email: "b@partner.test" },
];
const RET = (id: string) => `http://localhost:3100/contracts/${id}`;

async function setup(): Promise<string> {
  await c.sql`truncate contracts.esign_envelopes`;
  await arrange(c);
  await c.sql`update contracts.approval_settings set esign_enabled = false, esign_default_provider = null`;
  await c.sql`update admin.users set email = ${LAN_EMAIL} where id = ${P.lan.id}`;
  const id = crypto.randomUUID();
  const rowId = crypto.randomUUID();
  const up = c.fb.put(pdf(), "hd.pdf", `t_${T.acme}`);
  await insFile(c.sql, T.acme, rowId, up.file_id, "hd.pdf");
  await insContract(c.sql, {
    id,
    tenant: T.acme,
    status: "active",
    fileId: rowId,
    title: "HĐ mua băng keo",
  });
  expect((await c.hubCall(P.lan, "PUT", SET, { enabled: true })).status).toBe(200);
  return id;
}
const codeOf = (r: { text: string }) => /"code"\s*:\s*"([A-Z_]+)"/.exec(r.text)?.[1] ?? r.text;

describe("esign-multi · cài đặt nhà cung cấp", () => {
  it("settings trả providers hiển thị (DocuSign ẩn) + default = khả dụng đầu tiên; owner đổi default; non-owner 403; không khả dụng 422", async () => {
    await setup();
    const s = await c.hubCall(P.tam, "GET", SET);
    expect(s.status).toBe(200);
    expect(s.json).toMatchObject({
      configured: true,
      enabled: true,
      default_provider: "selfsign",
      provider: "selfsign",
      // CR-182 · R3 · DocuSign ẩn khỏi danh sách chọn (adapter vẫn chạy cho phong bì cũ / chỉ định tường minh)
      providers: [{ key: "selfsign", label: "Ký thử", kind: "ca", available: true, legal: false }],
    });
    expect((s.json.providers as unknown[]).length).toBe(1);
    expect((await c.hubCall(P.hoa, "PUT", SET, { default_provider: "selfsign" })).status).toBe(403);
    const bad = await c.hubCall(P.lan, "PUT", SET, { default_provider: "misa" });
    expect({ s: bad.status, code: codeOf(bad) }).toEqual({
      s: 422,
      code: "ESIGN_PROVIDER_UNAVAILABLE",
    });
    const ok = await c.hubCall(P.lan, "PUT", SET, { default_provider: "selfsign" });
    expect(ok.status).toBe(200);
    expect(ok.json).toMatchObject({ enabled: true, default_provider: "selfsign", demo: true });
    // đổi cờ bật không xoá default
    const off = await c.hubCall(P.lan, "PUT", SET, { enabled: false });
    expect(off.json).toMatchObject({ enabled: false, default_provider: "selfsign" });
  });
});

describe("esign-multi · gửi ký theo nhà cung cấp", () => {
  it("vắng provider ⇒ mặc định công ty; chỉ định ⇒ dùng; người ký công ty = tài khoản; trang ký HTML + anchor", async () => {
    const id = await setup();
    const before = c.ds.creates.length;
    const sent = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
      signers: SIGNERS,
      provider: "docusign",
    });
    expect(sent.status).toBe(201);
    expect(sent.json.envelope).toMatchObject({ provider: "docusign", provider_label: "DocuSign" });
    expect(sent.json.envelope.signers[0]).toMatchObject({
      role: "company",
      email: LAN_EMAIL,
      embedded: true,
    });
    const body = c.ds.creates[before];
    expect(body?.recipients.signers.map((x) => x.email)).toEqual([LAN_EMAIL, "b@partner.test"]);
    expect(body?.documents[1]?.fileExtension).toBe("html");
    const html = Buffer.from(body?.documents[1]?.documentBase64 ?? "", "base64").toString("utf8");
    expect(html).toContain("TRANG KÝ / SIGNATURE PAGE");
    expect(html).toContain("Đối tác &lt;B&gt;");
    expect(html).not.toContain("spoof@evil.test");
    expect(body?.recipients.signers.map((x) => x.tabs?.signHereTabs?.[0]?.anchorString)).toEqual([
      "\\s1\\",
      "\\s2\\",
    ]);
    expect(body?.recipients.signers.map((x) => x.tabs?.dateSignedTabs?.[0]?.anchorString)).toEqual([
      "\\d1\\",
      "\\d2\\",
    ]);

    // HĐ thứ hai: vắng provider ⇒ mặc định công ty = selfsign (DocuSign ẩn không làm mặc định) ⇒ không gọi DocuSign
    const id2 = crypto.randomUUID();
    const f2 = crypto.randomUUID();
    const up = c.fb.put(pdf(), "hd2.pdf", `t_${T.acme}`);
    await insFile(c.sql, T.acme, f2, up.file_id, "hd2.pdf");
    await insContract(c.sql, {
      id: id2,
      tenant: T.acme,
      status: "active",
      fileId: f2,
      title: "HĐ 2",
    });
    const n = c.ds.creates.length;
    const s2 = await c.hubCall(P.lan, "POST", `${CBASE}/${id2}/esign`, {
      signers: SIGNERS,
    });
    expect(s2.status).toBe(201);
    expect(s2.json.envelope).toMatchObject({ provider: "selfsign", demo: true });
    expect(c.ds.creates.length).toBe(n);
  });

  it("provider không khả dụng / lạ ⇒ 422 ESIGN_PROVIDER_UNAVAILABLE; tài khoản không email ⇒ 422 ESIGN_SIGNER_NO_EMAIL", async () => {
    const id = await setup();
    for (const p of ["misa", "vnpt"]) {
      const r = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
        signers: SIGNERS,
        provider: p,
      });
      expect({ p, s: r.status, code: codeOf(r) }).toEqual({
        p,
        s: 422,
        code: "ESIGN_PROVIDER_UNAVAILABLE",
      });
    }
    await c.sql`update admin.users set email = null where id = ${P.hoa.id}`;
    try {
      const r = await c.hubCall(P.hoa, "POST", `${CBASE}/${id}/esign`, { signers: SIGNERS });
      expect({ s: r.status, code: codeOf(r) }).toEqual({ s: 422, code: "ESIGN_SIGNER_NO_EMAIL" });
    } finally {
      await c.sql`update admin.users set email = 'hoa@example.test' where id = ${P.hoa.id}`;
    }
  });

  it("đổi default sau khi gửi ⇒ envelope DocuSign cũ vẫn làm mới bằng DocuSign (provider lưu)", async () => {
    const id = await setup();
    expect(
      (
        await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
          signers: SIGNERS,
          provider: "docusign",
        })
      ).status,
    ).toBe(201);
    expect((await c.hubCall(P.lan, "PUT", SET, { default_provider: "selfsign" })).status).toBe(200);
    c.ds.fake.complete([...c.ds.fake.envelopes.keys()].at(-1) as string);
    const r = await c.hubCall(P.hoa, "POST", `${CBASE}/${id}/esign/refresh`);
    expect(r.status).toBe(200);
    expect(r.json.envelope).toMatchObject({
      provider: "docusign",
      status: "completed",
      has_signed_file: true,
    });
    expect(r.json.default_provider).toBe("selfsign");
  });
});

describe("esign-multi · Ký ngay chỉ người ký công ty", () => {
  it("user khác ⇒ 403 ESIGN_NOT_SIGNER; người gửi ⇒ ký thử hoàn tất; cách ký không khả dụng ⇒ 422", async () => {
    const id = await setup();
    expect((await c.hubCall(P.lan, "PUT", SET, { default_provider: "selfsign" })).status).toBe(200);
    expect(
      (await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, { signers: SIGNERS })).status,
    ).toBe(201);
    const other = await c.hubCall(P.hoa, "POST", `${CBASE}/${id}/esign/sign-url`, {
      return_url: RET(id),
    });
    expect({ s: other.status, code: codeOf(other) }).toEqual({ s: 403, code: "ESIGN_NOT_SIGNER" });
    // CR-125 · m4: chọn cách khả dụng KHÁC loại (vd DocuSign) là đổi cách ký có chủ đích (esign-switch.int); 422 chỉ cho cách không khả dụng.
    const wrong = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/sign-url`, {
      return_url: RET(id),
      provider: "misa",
    });
    expect({ s: wrong.status, code: codeOf(wrong) }).toEqual({
      s: 422,
      code: "ESIGN_PROVIDER_UNAVAILABLE",
    });
    const mine = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/sign-url`, {
      return_url: RET(id),
      provider: "selfsign",
    });
    expect(mine.status).toBe(200);
    const st = await c.hubCall(P.tam, "GET", `${CBASE}/${id}/esign`);
    expect(st.json.envelope).toMatchObject({ provider: "selfsign", status: "completed" });
  });
});

describe("CR-125 · Ký ngay theo thứ tự ký", () => {
  it("đối tác ký trước mà chưa ký ⇒ người ký công ty bấm Ký ngay = 409 ESIGN_NOT_YOUR_TURN, phong bì giữ nguyên (không hoàn tất)", async () => {
    const id = await setup();
    expect((await c.hubCall(P.lan, "PUT", SET, { default_provider: "selfsign" })).status).toBe(200);
    const partnerFirst = [SIGNERS[1], SIGNERS[0]];
    expect(
      (await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, { signers: partnerFirst })).status,
    ).toBe(201);
    const early = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/sign-url`, {
      return_url: RET(id),
    });
    expect({ s: early.status, code: codeOf(early) }).toEqual({
      s: 409,
      code: "ESIGN_NOT_YOUR_TURN",
    });
    const st = await c.hubCall(P.tam, "GET", `${CBASE}/${id}/esign`);
    expect(st.json.envelope.status).not.toBe("completed");
  });
});

describe("CR-125 · quay về từ DocuSign ⇒ làm mới một lần, ghi nhận người ký, đi tiếp", () => {
  const lastEnv = () => [...c.ds.fake.envelopes.keys()].at(-1) as string;
  it("giám đốc ký xong ở nhà cung cấp (webhook không tới) ⇒ refresh ghi signed_at và hết lượt, bấm lại trong 10 s không gọi nhà cung cấp (giữ hạn mức API)", async () => {
    const id = await setup();
    expect(
      (
        await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
          signers: SIGNERS,
          provider: "docusign",
        })
      ).status,
    ).toBe(201);
    c.ds.fake.completeSigner(lastEnv(), LAN_EMAIL);
    const r1 = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/refresh`);
    expect(r1.status).toBe(200);
    expect(r1.json.envelope.status).toBe("sent");
    expect(r1.json.envelope.signers[0]).toMatchObject({ is_you: true });
    expect(r1.json.envelope.signers[0].signed_at).not.toBeNull();
    expect(r1.json.envelope.signers[1].signed_at).toBeNull();
    // đối tác ký ngay sau đó, nhưng lần bấm thứ hai còn trong cửa sổ 10 s ⇒ trả trạng thái DB hiện có (idempotent, không gọi DocuSign)
    c.ds.fake.completeSigner(lastEnv(), "b@partner.test");
    const r2 = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/refresh`);
    expect(r2.status).toBe(200);
    expect(r2.json.envelope).toMatchObject({ status: "sent" });
    expect(r2.json.envelope.signers[1].signed_at).toBeNull();
  });

  it("phong bì hoàn tất ở nhà cung cấp ⇒ refresh đầu tiên chuyển hoàn tất + lưu bản đã ký, gọi lại idempotent", async () => {
    const id = await setup();
    expect(
      (
        await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
          signers: SIGNERS,
          provider: "docusign",
        })
      ).status,
    ).toBe(201);
    c.ds.fake.complete(lastEnv());
    const r1 = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/refresh`);
    expect(r1.json.envelope).toMatchObject({ status: "completed", has_signed_file: true });
    const r2 = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/refresh`);
    expect(r2.status).toBe(200);
    expect(r2.json.envelope).toMatchObject({ status: "completed", has_signed_file: true });
  });

  it("người ký trước (đối tác) đã ký ở nhà cung cấp nhưng hub chưa biết ⇒ Ký ngay của giám đốc không bị chặn lượt (hỏi nhà cung cấp một lần)", async () => {
    const id = await setup();
    const partnerFirst = [SIGNERS[1], SIGNERS[0]];
    expect(
      (
        await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, {
          signers: partnerFirst,
          provider: "docusign",
        })
      ).status,
    ).toBe(201);
    c.ds.fake.completeSigner(lastEnv(), "b@partner.test");
    const turn = await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign/sign-url`, {
      return_url: RET(id),
    });
    expect(turn.status).toBe(200);
    expect(turn.json.url).toContain("fake.docusign.test");
    const st = await c.hubCall(P.lan, "GET", `${CBASE}/${id}/esign`);
    expect(st.json.envelope.signers[0].signed_at).not.toBeNull();
  });
});
describe("esign-multi · cách ly tenant", () => {
  it("default theo công ty (beta không bị acme đổi); beta không thấy/ký/làm mới envelope của acme (404)", async () => {
    const id = await setup();
    expect((await c.hubCall(P.lan, "PUT", SET, { default_provider: "selfsign" })).status).toBe(200);
    expect(
      (await c.hubCall(P.lan, "POST", `${CBASE}/${id}/esign`, { signers: SIGNERS })).status,
    ).toBe(201);
    // CR-182 · R3 · DocuSign ẩn ⇒ mặc định hiệu lực luôn là selfsign; cách ly kiểm trên giá trị LƯU của từng công ty
    const stored = async (t: string) =>
      (
        await c.sql<
          { d: string | null }[]
        >`select esign_default_provider as d from contracts.approval_settings where tenant_id = ${t}`
      )[0]?.d ?? null;
    expect(await stored(T.beta)).toBeNull();
    expect(
      (await c.hubCall(P.an, "PUT", SET, { enabled: true, default_provider: "docusign" })).status,
    ).toBe(200);
    expect(await stored(T.beta)).toBe("docusign");
    expect(await stored(T.acme)).toBe("selfsign");
    expect((await c.hubCall(P.lan, "GET", SET)).json.default_provider).toBe("selfsign");
    for (const [m, p, body] of [
      ["GET", `${CBASE}/${id}/esign`, undefined],
      ["POST", `${CBASE}/${id}/esign/refresh`, undefined],
      ["POST", `${CBASE}/${id}/esign/sign-url`, { return_url: RET(id) }],
      ["POST", `${CBASE}/${id}/esign`, { signers: SIGNERS, provider: "selfsign" }],
    ] as const) {
      const r = await c.hubCall(P.an, m, p, body);
      expect({ p, s: r.status }).toEqual({ p, s: 404 });
    }
    const [x] = await c.sql<
      { n: number }[]
    >`select count(*)::int as n from contracts.esign_envelopes
      where tenant_id = ${T.beta}`;
    expect(x?.n).toBe(0);
  });
});
