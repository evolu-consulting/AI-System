// CR-199 · gợi ý và cảnh báo dưới ô «Cấp quản lý» (hộp Chuyển phòng ban, hộp Thêm nhân viên). Bấm «Gợi ý» mới gán, không tự gán.
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { useTranslation } from "react-i18next";
import type { Head } from "./heads";

/** Nút chữ «Gợi ý: <tên>»: chỉ hiện khi ô trống và có gợi ý. */
export function SuggestHead(p: {
  empty: boolean;
  suggest: Head | null;
  onPick: (h: Head) => void;
}) {
  const { t } = useTranslation();
  if (!p.empty || !p.suggest) return null;
  const h = p.suggest;
  return (
    <button
      type="button"
      data-testid="head-suggest"
      onClick={() => p.onPick(h)}
      className="inline-flex w-fit cursor-pointer items-center rounded-sm border-0 bg-transparent p-0 text-sm text-foreground underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 max-sm:min-h-11"
    >
      {t("company.staff.manager.suggest", { name: h.name })}
    </button>
  );
}

/** Cảnh báo vàng: giá trị đang chọn là quản lý cũ không phải trưởng phòng (vẫn giữ được). */
export function ManagerWarn(p: { show: boolean; name: string }) {
  const { t } = useTranslation();
  if (!p.show) return null;
  const Warn = ICONS.warning;
  return (
    <p
      role="status"
      data-testid="manager-not-head"
      className="m-0 mt-1 flex items-start gap-1.5 text-sm text-warning"
    >
      <Warn className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {t("company.staff.manager.notHead", { name: p.name })}
    </p>
  );
}
