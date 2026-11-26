// CR-121 c14 · R2 · tab Thành viên: Người dùng là mặc định; Nhóm · Đối tác · Phân quyền · Agents là MỤC CON (bộ chọn trên cùng, `?view=`),
// không còn tab riêng. Mỗi mục nhúng màn có sẵn trong workspace công ty (cả platform_admin và tenant_admin; quyền ghi theo vai ở từng màn).

import { Button } from "@ai/web-kit/ui/kit/button";
import { useTranslation } from "react-i18next";
import { EmbeddedTab } from "../components/EmbeddedTab";
import { type MemberView, memberViewsFor } from "../lib/workspace-tabs";

export function MembersTab({
  view,
  onView,
}: {
  view: MemberView;
  onView: (v: MemberView) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-4" data-testid="members-tab">
      <div
        role="toolbar"
        aria-label={t("tenants.members.sections")}
        className="flex flex-wrap items-center gap-1"
      >
        {memberViewsFor(true).map((v) => (
          <Button
            key={v}
            size="sm"
            variant={view === v ? "outline" : "quiet"}
            aria-pressed={view === v}
            data-testid={`members-view-${v}`}
            onClick={() => onView(v)}
          >
            {t(`tenants.members.view.${v}`)}
          </Button>
        ))}
      </div>
      <EmbeddedTab key={view} tab={view} />
    </div>
  );
}
