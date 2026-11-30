// CR-196 N12 · lời hỏi «Mở lại tài khoản» trong hộp Thêm nhân viên (người đã nghỉ trùng). Tự cuộn vào vùng nhìn thấy
// (điện thoại 390px, bàn phím mở) để thấy trọn lời nhắc và nút.
import { Button } from "@ai/web-kit/ui/kit/button";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

type Props = { canPerm: boolean; busy: boolean; onReopen: () => void };

export function ReopenAsk(p: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, []);
  return (
    <div
      ref={ref}
      role="alert"
      data-testid="staff-reopen-ask"
      className="rounded-md border border-rule bg-panel p-3 text-sm"
    >
      <p className="m-0 mb-2">
        {t(p.canPerm ? "company.staff.create.reopenAsk" : "company.staff.create.reopenAskOther")}
      </p>
      {p.canPerm && (
        <Button size="sm" className="max-sm:min-h-11" busy={p.busy} onClick={p.onReopen}>
          {t("company.staff.create.reopenYes")}
        </Button>
      )}
    </div>
  );
}
