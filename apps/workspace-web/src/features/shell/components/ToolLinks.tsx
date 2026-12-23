// CR-204 · nhóm «Công cụ hỗ trợ» ở thanh trái và ô «Thêm»: app NGOÀI nền tảng mà người dùng được mở (`GET /me/apps`, máy chủ đã
// lọc quyền). Không có ⇒ không vẽ gì (kể cả tiêu đề). Không phụ thuộc gói Sổ Hợp Tác. Mở app như nút «Ứng dụng»: xin mã SSO, tab mới.
import { appLabel, entryNext, entryUrl, type MeApp } from "@ai/web-kit/app-catalog/apps";
import { openInNewTab } from "@ai/web-kit/auth/open-tab";
import { handOffUrl } from "@ai/web-kit/auth/sso";
import { Icon } from "@ai/web-kit/ui/AppSwitcher";
import { useQuery } from "@tanstack/react-query";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { session } from "~/features/auth/lib/session";
import { GroupHeading, SideItem } from "./SideItem";

/** Catalog chưa có thuộc tính «app ngoài» ⇒ liệt kê khoá ở đây. App ngoài mới (Stitch kiểu CR-202) thêm một dòng. */
const TOOL_APP_KEYS: ReadonlySet<string> = new Set(["stitch"]);
export const MY_APPS_KEY = ["me", "apps"] as const;

export const toolApps = (apps: readonly MeApp[]): MeApp[] =>
  apps.filter((a) => TOOL_APP_KEYS.has(a.key) && a.url !== "");

/** Bấm thường ⇒ chuyển phiên sang tab mới; Ctrl/Cmd/Shift/nút giữa hoặc app không SSO ⇒ để trình duyệt mở `href`. */
export function openTool(
  app: MeApp,
  e: Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "preventDefault">,
): void {
  if (!app.sso || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  void openInNewTab(
    () =>
      handOffUrl({
        authed: true,
        grant: () => session.ssoGrant(app.key),
        fallbackBase: app.url,
        next: entryNext(app),
      }),
    entryUrl(app),
  );
}

export function ToolLinks({ wide, first }: { wide: boolean; first: boolean }) {
  const { t, i18n } = useTranslation();
  const apps = useQuery({
    queryKey: MY_APPS_KEY,
    queryFn: () => session.myApps().then((r) => r.items),
  });
  const tools = toolApps(apps.data ?? []);
  if (tools.length === 0) return null;
  return (
    <div data-testid="nav-group-tools" className="flex flex-col gap-1">
      <GroupHeading label={t("contracts.nav.group.tools")} wide={wide} first={first} />
      {tools.map((a) => (
        <SideItem
          key={a.key}
          href={entryUrl(a)}
          target={a.sso ? undefined : "_blank"}
          rel="noopener noreferrer"
          onClick={(e) => openTool(a, e)}
          icon={<Icon name={a.icon} size={20} />}
          label={appLabel(a, i18n.language)}
          wide={wide}
        />
      ))}
    </div>
  );
}
