// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-196 đợt A · DỰNG CẤU HÌNH CÔNG TY, chạy MỘT lần sau `_ja-stack.ts` (backend thật + công ty `e2e-<khoá>-<hậu tố>` đã có). Mọi thứ đi ĐƯỜNG THẬT (API):
//   · `cr196s` (4 spec màn hình): người «Chưa đăng nhập» (moi.vao, tạo qua API Nhân viên ⇒ mật khẩu tạm) + người «Đã nghỉ» (cu.nghi, cho nghỉ qua hub);
//   · `cr196` (hành trình A1–A12): nhóm «Kế toán» + chức danh «Kế toán trưởng» (gợi ý nhóm Kế toán) + «Kế toán viên» — để A3/A4 chạy như kịch bản.
// An = giám đốc (Quản lý, người duy nhất có Phân quyền) · Bình/Quân/Khoa = nhóm Nhân viên. Xong ⇒ mở cổng "sẵn sàng" `CR196_READY_PORT`.
import postgres from "postgres";
import { apiLogin, tenantIdByKey } from "../_kit/api";
import { API, api, CO, envOf, HUB, WHO } from "./_cr196-kit";

const READY = Number(process.env.CR196_READY_PORT);
const log = (s: string): void => console.log(`[cr196] ${s}`);
type Json = Record<string, unknown>;

async function must(
  co: string,
  method: string,
  path: string,
  body?: unknown,
  base: "admin" | "hub" = "admin",
): Promise<Json> {
  const r = await api(co, WHO.an, method, path, body, base);
  if (r.status >= 300)
    throw new Error(`${method} ${path} → ${r.status}: ${JSON.stringify(r.json).slice(0, 200)}`);
  return r.json;
}

const DEFAULT_KEY: Record<string, string> = { "Nhân viên": "staff", "Quản lý": "manager" };

async function roleId(co: string, name: string): Promise<string> {
  const j = (await must(co, "GET", "/admin/company/roles")) as {
    items: { id: string; name: { vi: string }; key: string }[];
  };
  const id = j.items.find((r) => r.name.vi === name || r.key === DEFAULT_KEY[name])?.id;
  if (!id) throw new Error(`công ty ${co}: chưa có nhóm quyền «${name}»`);
  return id;
}

/** Seed tạo người dùng với locale mặc định 'en' (CR-052): đặt 'vi' để giao diện và tên nhóm mặc định hiện tiếng Việt. */
async function viLocale(): Promise<void> {
  const keys = Object.values(CO).map((k) => envOf(k).tenantKey);
  const sql = postgres(String(process.env.TEST_DATABASE_URL), { max: 1, onnotice: () => {} });
  try {
    await sql`update admin.users u set locale = 'vi' from admin.tenants t where t.key = any(${keys}) and u.tenant_id = t.id`;
  } finally {
    await sql.end();
  }
}

/**
 * Người của script seed được tạo là thành viên rồi mới nâng quản trị, nên nhóm quyền theo vai lúc tạo là «Nhân viên» (trigger A20 chỉ chạy khi INSERT).
 * Nhân sự Evolu (platform_admin, kèm lý do hỗ trợ) đặt An vào «Quản lý» bằng đường API thật — ghi «Lỗi sản phẩm» trong tasks.md.
 */
async function promoteAn(): Promise<void> {
  const e = envOf("x");
  const p = await apiLogin({
    base: API,
    tenantKey: "platform",
    username: e.adminUser,
    password: e.adminPw,
  });
  const h = {
    ...p.headers,
    "content-type": "application/json",
    "X-Support-Reason": encodeURIComponent("e2e dựng công ty"),
  };
  for (const co of Object.values(CO)) {
    const tid = await tenantIdByKey(API, p, envOf(co).tenantKey);
    const list = (await (
      await fetch(`${API}/admin/company/staff?tenant_id=${tid}&limit=100`, { headers: h })
    ).json()) as {
      items: { user_id: string; username: string }[];
    };
    const roles = (await (
      await fetch(`${API}/admin/company/roles?tenant_id=${tid}`, { headers: h })
    ).json()) as {
      items: { id: string; key: string }[];
    };
    const an = list.items.find((x) => x.username === WHO.an)?.user_id;
    const mgr = roles.items.find((r) => r.key === "manager")?.id;
    const r = await fetch(`${API}/admin/company/members/${an}/role?tenant_id=${tid}`, {
      method: "PUT",
      headers: h,
      body: JSON.stringify({ role_id: mgr }),
    });
    if (r.status >= 300)
      throw new Error(`promoteAn ${co}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
}

async function main(): Promise<void> {
  void HUB;
  await viLocale();
  await promoteAn();
  // cr196s: «Chưa đăng nhập» + «Đã nghỉ»
  const staff = await roleId(CO.slice, "Nhân viên");
  await must(CO.slice, "POST", "/admin/company/staff", {
    display_name: "Mới Vào",
    username: WHO.moiVao,
    role_id: staff,
  });
  const gone = (await must(CO.slice, "POST", "/admin/company/staff", {
    display_name: "Cũ Nghỉ",
    username: WHO.cuNghi,
    role_id: staff,
  })) as { user_id: string };
  const me = (await must(CO.slice, "GET", "/admin/company/staff?limit=100")) as {
    items: { user_id: string; username: string }[];
  };
  const an = me.items.find((x) => x.username === WHO.an)?.user_id;
  if (!an) throw new Error("cr196s: không thấy An trong danh sách nhân viên");
  await must(
    CO.slice,
    "POST",
    `/company/staff/${gone.user_id}/offboard`,
    { receiver_id: an },
    "hub",
  );
  // cr196: nhóm Kế toán + hai chức danh
  const ketoan = (await must(CO.journey, "POST", "/admin/company/roles", {
    name: { vi: "Kế toán", en: "Accountant" },
    levels: { contracts: "read", staff: "view", perm: "none", task: "own" },
  })) as { id: string };
  await must(CO.journey, "POST", "/admin/company/titles", {
    name: "Kế toán trưởng",
    suggested_role_id: ketoan.id,
  });
  const kt = (await must(CO.journey, "POST", "/admin/company/titles", {
    name: "Kế toán viên",
  })) as { id: string };
  const tp = (await must(CO.journey, "POST", "/admin/company/titles", {
    name: "Trưởng phòng Kinh doanh",
  })) as { id: string };
  // Khoa giữ «Kế toán viên» (A3 đổi tên ⇒ Khoa đổi theo), Bình giữ «Trưởng phòng Kinh doanh» (A2 gán thêm kiêm nhiệm).
  const ids = (await must(CO.journey, "GET", "/admin/company/staff?limit=100")) as {
    items: { user_id: string; username: string }[];
  };
  const uid = (u: string) => ids.items.find((x) => x.username === u)?.user_id;
  await must(CO.journey, "PUT", `/admin/company/members/${uid(WHO.khoa)}/titles`, {
    primary: kt.id,
    extras: [],
  });
  await must(CO.journey, "PUT", `/admin/company/members/${uid(WHO.binh)}/titles`, {
    primary: tp.id,
    extras: [],
  });
  Bun.serve({ port: READY, fetch: () => new Response("ok") });
  log(`sẵn sàng :${READY}`);
}

await main();
