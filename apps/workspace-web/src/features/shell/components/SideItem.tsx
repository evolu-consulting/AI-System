// CR-120 · CR-204 · khuôn MỘT tiêu đề nhóm và MỘT dòng menu trái, dùng chung cho mục module (`Sidebar`) và công cụ ngoài (`ToolLinks`).
import type { ComponentProps, ReactNode } from "react";
import { cn } from "~/lib/utils";

/** Tiêu đề nhóm khi thanh mở; thanh thu gọn chỉ còn vạch ngăn (nhóm đầu: không vạch). */
export function GroupHeading({
  label,
  wide,
  first,
}: {
  label: string;
  wide: boolean;
  first: boolean;
}) {
  if (!wide) return first ? null : <hr className="mx-3 my-1.5 border-rule-soft" />;
  return (
    <p
      className={cn(
        "px-3 pt-3 pb-1 text-micro font-semibold tracking-wide text-dim uppercase",
        first && "pt-1",
      )}
    >
      {label}
    </p>
  );
}

/** Dòng menu: biểu tượng + nhãn; thu gọn thì nhãn chỉ cho trình đọc màn hình và hiện khi rê chuột. `children` = phần đuôi (số đỏ). */
export function SideItem({
  icon,
  label,
  wide,
  children,
  ...anchor
}: ComponentProps<"a"> & { icon: ReactNode; label: string; wide: boolean }) {
  return (
    <a
      {...anchor}
      title={wide ? undefined : label}
      className="flex h-11 items-center gap-3 overflow-hidden rounded-[10px] px-3 text-body whitespace-nowrap text-ink-2 transition-colors hover:bg-sunk aria-[current=page]:bg-act-soft aria-[current=page]:font-semibold aria-[current=page]:text-act"
    >
      <span className="relative shrink-0">{icon}</span>
      <span className={wide ? "" : "sr-only"}>{label}</span>
      {children}
    </a>
  );
}
