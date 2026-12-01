// CR-197 · mục 14 · vòng tải ở giữa thân chat (không khung xám) và hiệu ứng hiện nội dung nhẹ (bỏ khi người dùng chọn giảm chuyển động).
import { type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function ChatLoading() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-0 flex-1 place-items-center" data-testid="chat-loading">
      <span
        role="status"
        aria-label={t("contracts.messages.chatLoading")}
        className="size-7 animate-spin rounded-full border-2 border-rule border-t-act motion-reduce:animate-none"
      />
    </div>
  );
}

/** Chỉ đổi độ mờ (không dịch chuyển) nên không làm sai vị trí cuộn. `on` = vừa chuyển từ vòng tải sang nội dung. */
export function Reveal({ on, children }: { on: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || typeof el.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
  }, [on]);
  return (
    <div ref={ref} className="flex min-h-0 flex-1 flex-col">
      {children}
    </div>
  );
}
