// CR-148 · thẻ nhỏ khi rê chuột / focus bàn phím lên ảnh đại diện hoặc tên: ảnh đại diện, tên, phòng ban, chức vụ. Dữ liệu là thẻ đã đọc THEO LÔ
// (`usePersonCards`), thẻ chưa về ⇒ chỉ hiện tên. Trình bày thuần, không gọi mạng.
// CR-197 · mục 13: hiện sau 600 ms (rời chuột, cuộn, bấm, Esc ⇒ ẩn ngay và huỷ hẹn giờ); focus chỉ khi bằng bàn phím; không hiện khi chạm;
// thẻ là Popover của kit (portal vào body, tự lật/dịch theo mép màn hình) nên không đổi bố cục và không bị vùng cuộn cắt; chỉ dòng đang chờ/hiện mới nghe `scroll`.
import type { PersonCard } from "@ai/contracts/people";
import { Popover, PopoverAnchor, PopoverContent } from "@ai/web-kit/ui/kit/popover";
import { PersonAvatar } from "@ai/web-kit/ui/PersonAvatar";
import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { createDelay, realTimers, type Side, TIP_DELAY_MS, tipSide } from "../lib/timing";

/** Ô neo ảo: chữ nhật của phần ảnh/tên (hoặc nút dòng) lúc bắt đầu chờ. */
export type TipAnchor = {
  ref: { current: { getBoundingClientRect: () => DOMRect } };
  side: Side;
};

/** Neo là CẢ DÒNG (không chỉ phần ảnh/tên đang rê) để thẻ không che dòng đang xem. */
const rowOf = (el: Element): Element => el.closest("[data-row-key]") ?? el;

const keyboardFocus = (el: Element): boolean => {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
};

export function usePersonTip() {
  const id = useId();
  const [pos, setPos] = useState<TipAnchor | null>(null);
  const [watch, setWatch] = useState(false);
  const delay = useRef<ReturnType<typeof createDelay> | null>(null);
  const anchor = useRef<Element | null>(null);
  if (!delay.current)
    delay.current = createDelay(TIP_DELAY_MS, realTimers, () => {
      // Đo lại lúc sắp hiện (danh sách có thể đã xếp lại); dòng không còn trong trang ⇒ không hiện.
      const el = anchor.current;
      if (!el?.isConnected) return;
      const r = el.getBoundingClientRect();
      const side = tipSide(r, { w: innerWidth, h: innerHeight });
      setPos({ ref: { current: { getBoundingClientRect: () => r } }, side });
    });
  const hide = useRef(() => {});
  hide.current = () => {
    delay.current?.cancel();
    setPos(null);
    setWatch(false);
  };
  const request = (el: Element) => {
    anchor.current = rowOf(el);
    setWatch(true);
    delay.current?.start();
  };
  useEffect(() => {
    const d = delay.current;
    return () => d?.cancel();
  }, []);
  useEffect(() => {
    if (!watch) return;
    const off = () => hide.current();
    window.addEventListener("scroll", off, true);
    return () => window.removeEventListener("scroll", off, true);
  }, [watch]);
  return {
    open: pos !== null,
    pos,
    /** `aria-describedby` chỉ trỏ tới thẻ khi thẻ đang hiện. */
    tipId: id,
    describedBy: pos ? id : undefined,
    /** Gắn vào phần ảnh + tên. Chạm trên điện thoại ⇒ không hiện. */
    hover: {
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType !== "touch") request(e.currentTarget);
      },
      onPointerLeave: () => hide.current(),
      onPointerDown: () => hide.current(),
    },
    /** Gắn vào phần tử focus được (nút dòng). */
    focus: {
      onFocus: (e: FocusEvent) => {
        if (keyboardFocus(e.currentTarget)) request(e.currentTarget);
      },
      onBlur: () => hide.current(),
      onPointerDown: () => hide.current(),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key === "Escape") hide.current();
      },
    },
  };
}

/** Dòng nhóm không có thẻ người: bộ xử lý rỗng. */
export function useRowTip(isGroup: boolean) {
  const tip = usePersonTip();
  return {
    pos: isGroup ? null : tip.pos,
    tipId: tip.tipId,
    describedBy: isGroup ? undefined : tip.describedBy,
    hover: isGroup ? {} : tip.hover,
    focus: isGroup ? {} : tip.focus,
  };
}

export function PersonTip({
  id,
  anchor,
  name,
  card,
}: {
  id: string;
  anchor: TipAnchor;
  name: string;
  card: PersonCard | undefined;
}) {
  const { t } = useTranslation();
  const keep = (e: Event) => e.preventDefault();
  return (
    <Popover open>
      <PopoverAnchor virtualRef={anchor.ref} />
      <PopoverContent
        id={id}
        role="tooltip"
        data-testid="person-tip"
        side={anchor.side}
        align="start"
        sideOffset={6}
        collisionPadding={8}
        onOpenAutoFocus={keep}
        onCloseAutoFocus={keep}
        className="pointer-events-none flex w-60 items-center gap-3 border-rule-soft bg-panel p-3 motion-reduce:animate-none"
      >
        <PersonAvatar name={name} src={card?.avatar} size={44} testId="person-tip-avatar" />
        <span className="min-w-0 flex-1">
          <span
            className="block line-clamp-2 break-words text-[14px] font-semibold"
            data-testid="person-tip-name"
          >
            {card?.display_name ?? name}
          </span>
          {card && (
            <>
              <span className="block truncate text-label text-dim" data-testid="person-tip-dept">
                {card.department?.name ?? t("contracts.messages.noDept")}
              </span>
              {card.job_title && (
                <span className="block truncate text-label text-dim" data-testid="person-tip-title">
                  {card.job_title}
                </span>
              )}
            </>
          )}
        </span>
      </PopoverContent>
    </Popover>
  );
}
