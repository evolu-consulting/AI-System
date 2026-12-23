// CR-204 · nhóm «Công cụ hỗ trợ»: chỉ hiện khi `/me/apps` có app ngoài; thu gọn vẫn có tên đọc được; bấm đi qua SSO dùng chung.
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from "bun:test";
import type { MeApp } from "@ai/web-kit/app-catalog/apps";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { i18n, initI18n } from "~/app/i18n";
import { session } from "~/features/auth/lib/session";
import { MY_APPS_KEY, openTool, ToolLinks } from "./ToolLinks";

const stitch: MeApp = {
  key: "stitch",
  name: { vi: "Stitch – Kế toán", en: "Stitch – Accounting" },
  icon: "calculator",
  url: "https://app.x/stitch",
  sso: true,
};
const chat: MeApp = { ...stitch, key: "chat", name: { vi: "Chat AI" }, url: "https://chat.x" };

beforeAll(async () => {
  await initI18n();
  await i18n.changeLanguage("vi");
});
afterAll(async () => {
  await i18n.changeLanguage("en");
});

const render = (qc: QueryClient, wide = true): string =>
  renderToStaticMarkup(
    <QueryClientProvider client={qc}>
      <ToolLinks wide={wide} first={false} />
    </QueryClientProvider>,
  );

const withApps = (apps: MeApp[]): QueryClient => {
  const qc = new QueryClient();
  qc.setQueryData(MY_APPS_KEY, apps);
  return qc;
};

describe("CR-204 · ToolLinks", () => {
  test("có Stitch ⇒ tiêu đề «Công cụ hỗ trợ» + một dòng Stitch, app trong nền tảng không lặp lại ở đây", () => {
    const html = render(withApps([chat, stitch]));
    expect(html).toContain("Công cụ hỗ trợ");
    expect(html).toContain("Stitch – Kế toán");
    expect(html).toContain('href="https://app.x/stitch"');
    expect(html).not.toContain("Chat AI");
  });

  test("không có Stitch hoặc chưa tải xong ⇒ không vẽ gì", () => {
    expect(render(withApps([chat]))).toBe("");
    expect(render(new QueryClient())).toBe("");
  });

  test("/me/apps lỗi ⇒ không vẽ gì", async () => {
    const qc = new QueryClient();
    await qc.prefetchQuery({
      queryKey: MY_APPS_KEY,
      queryFn: () => Promise.reject(new Error("503")),
      retry: false,
    });
    expect(render(qc)).toBe("");
  });

  test("thanh thu gọn: tên vẫn đọc được (sr-only + title), không còn tiêu đề chữ", () => {
    const html = render(withApps([stitch]), false);
    expect(html).toContain('title="Stitch – Kế toán"');
    expect(html).toContain('<span class="sr-only">Stitch – Kế toán</span>');
    expect(html).not.toContain("Công cụ hỗ trợ");
  });
});

describe("CR-204 · openTool", () => {
  const g = globalThis as unknown as { window?: unknown };
  const orig = g.window;
  afterEach(() => {
    g.window = orig;
    mock.restore();
  });
  const click = (patch: Partial<Parameters<typeof openTool>[1]> = {}) => ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    preventDefault: mock(() => {}),
    ...patch,
  });
  const fakeWindow = () => {
    const tab = { location: { href: "" }, opener: 1, close: () => {} };
    const open = mock(() => tab);
    g.window = { open, location: { assign: () => {} } };
    return { tab, open };
  };

  test("bấm thường ⇒ xin mã SSO cho stitch và mở trang đích ở tab mới", async () => {
    const grant = spyOn(session, "ssoGrant").mockResolvedValue({
      code: "c1",
      target_url: "https://app.x/stitch",
    });
    const { tab } = fakeWindow();
    const e = click();
    openTool(stitch, e);
    await new Promise((r) => setTimeout(r, 0));
    expect(e.preventDefault).toHaveBeenCalled();
    expect(grant).toHaveBeenCalledWith("stitch");
    expect(tab.location.href).toStartWith("https://app.x/stitch/sso#");
    expect(tab.location.href).toContain("code=c1");
  });

  test("Ctrl+bấm ⇒ để trình duyệt mở liên kết, không xin mã", () => {
    const grant = spyOn(session, "ssoGrant");
    const { open } = fakeWindow();
    const e = click({ ctrlKey: true });
    openTool(stitch, e);
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(grant).not.toHaveBeenCalled();
  });
});
