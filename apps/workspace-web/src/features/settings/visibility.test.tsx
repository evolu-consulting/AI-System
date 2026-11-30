// CR-196 · N6: ô «Phạm vi xem hợp đồng» trong Cài đặt › Công ty (khôi phục sau khi OrgPage bị xoá).
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { orgKeys } from "../org/api";
import { VisibilityField } from "./components/VisibilityField";
import { changeMode, visibilityView } from "./lib/visibility";

let prevLng = "";
beforeAll(async () => {
  if (!i18n.isInitialized) return;
  prevLng = i18n.language;
  await i18n.changeLanguage("cimode");
});
afterAll(async () => {
  if (i18n.isInitialized && prevLng) await i18n.changeLanguage(prevLng);
});

function html(owner: boolean, data?: { mode: "tenant" | "org" }) {
  const qc = new QueryClient();
  if (data) qc.setQueryData(orgKeys.visibility, data);
  return renderToStaticMarkup(
    <QueryClientProvider client={qc}>
      <VisibilityField owner={owner} />
    </QueryClientProvider>,
  );
}

describe("visibilityView", () => {
  test("đang tải: không có giá trị, không sửa được", () => {
    const v = visibilityView({ data: undefined, isError: false }, true);
    expect(v).toEqual({ state: "loading", mode: null, canEdit: false });
  });
  test("lỗi đọc: không có giá trị, không sửa được", () => {
    const v = visibilityView({ data: undefined, isError: true }, true);
    expect(v).toEqual({ state: "error", mode: null, canEdit: false });
  });
  test("đọc được: hiện đúng mức server; chỉ admin gói sửa", () => {
    expect(visibilityView({ data: { mode: "org" }, isError: false }, true)).toEqual({
      state: "ready",
      mode: "org",
      canEdit: true,
    });
    expect(visibilityView({ data: { mode: "org" }, isError: false }, false).canEdit).toBe(false);
  });
});

describe("changeMode", () => {
  test("gọi PUT đúng giá trị và trả mức server", async () => {
    const calls: string[] = [];
    const r = await changeMode("org", async (m) => {
      calls.push(m);
      return { mode: m };
    });
    expect(calls).toEqual(["org"]);
    expect(r).toEqual({ ok: true, mode: "org" });
  });
  test("lưu lỗi: báo lỗi, không coi là đã lưu", async () => {
    const r = await changeMode("tenant", async () => {
      throw new Error("x");
    });
    expect(r).toEqual({ ok: false });
  });
});

describe("VisibilityField", () => {
  test("hiện mức hiện tại từ server", () => {
    const h = html(true, { mode: "org" });
    expect(h).toContain('data-value="org"');
    expect(h).not.toContain('disabled=""');
  });
  test("không phải admin gói: khoá", () => {
    expect(html(false, { mode: "tenant" })).toContain('disabled=""');
  });
  test("chưa đọc xong: không hiện mức mặc định, khoá", () => {
    const h = html(true);
    expect(h).not.toContain('data-value="tenant"');
    expect(h).not.toContain('data-value="org"');
    expect(h).toContain('disabled=""');
  });
});
