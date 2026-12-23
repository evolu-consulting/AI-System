// PK-FR-10 · TF5 · nav-v2 · CR-120 · điện thoại: cùng các mục của menu trái (sinh từ manifest) ở thanh dưới, tầm ngón cái; tối đa 5 cột.
// CR-125 · x1: mục "Chờ tôi" (số đỏ = HĐ chờ chính mình ký + duyệt, cùng đọc `GET /my-work` với thẻ Tổng quan) thế chỗ "Sản phẩm & Giá" —
// giám đốc ra ngoài vẫn biết vào đâu để ký. Chỉ khi gói Sổ Hợp Tác bật.

import { UnreadBadge } from "@ai/messages-web/components/UnreadBadge";
import { useUnreadTotal } from "@ai/messages-web/hooks/use-unread";
import { Sheet, SheetContent, SheetTitle } from "@ai/web-kit/ui/kit/sheet";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, Menu } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useInbox } from "~/features/overview/hooks/use-inbox";
import { waitingBadge } from "~/features/overview/lib/waiting";
import type { NavEntry } from "~/shared/kernel/module-manifest";
import { bottomSlots, pickBottomItems } from "~/shell/bottom-nav";
import { MODULES } from "~/shell/modules";
import { buildShellNav, type ShellNavGroup } from "~/shell/nav";
import { useFlowCaps } from "~/shell/use-flow-caps";
import { useNavPath } from "~/shell/use-nav-path";
import { useIsExternal, useShellPacks } from "~/shell/use-shell-packs";
import { Group } from "./Sidebar";
import { ToolLinks } from "./ToolLinks";

const ITEM =
  "relative flex h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-xs text-dim aria-[current=page]:font-semibold aria-[current=page]:text-act";

function WaitingItem() {
  const { t } = useTranslation();
  const n = waitingBadge(useInbox().count);
  return (
    <Link to="/contracts/approvals" className={ITEM} data-testid="bottom-waiting">
      <span className="relative">
        <ClipboardCheck width={19} height={19} />
        {n && (
          <span
            data-testid="bottom-waiting-count"
            className="tnum absolute -right-3 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-late px-1 text-micro font-bold leading-none text-white"
          >
            {n}
          </span>
        )}
      </span>
      <span className="max-w-full truncate">{t("contracts.nav.waiting")}</span>
    </Link>
  );
}

/** CR-132 · mục «Tin nhắn» ở thanh dưới: số đỏ = tổng chưa đọc (cùng một query với menu trái và nút khoang). */
function UnreadIcon({ icon: Icon }: { icon: NavEntry["icon"] }) {
  return (
    <span className="relative">
      <Icon width={19} height={19} />
      <UnreadBadge count={useUnreadTotal()} className="absolute -right-3 -top-2" />
    </span>
  );
}

/** CR-201 · ô «Thêm»: khung từ dưới lên liệt kê ĐỦ mục thanh trái (cùng `buildShellNav` + quyền + số đỏ như Sidebar); bấm một mục ⇒ đóng khung. */
function MoreItem({
  groups,
  badgeOf,
}: {
  groups: readonly ShellNavGroup[];
  badgeOf: (c: string) => number;
}) {
  const { t } = useTranslation();
  const pathname = useNavPath();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        className={ITEM}
        data-testid="bottom-more"
        onClick={() => setOpen(true)}
      >
        <Menu width={19} height={19} />
        <span className="max-w-full truncate">{t("contracts.shell.navMore")}</span>
      </button>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        closeLabel={t("contracts.common.close")}
        className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl border-t-0 bg-panel p-3 md:hidden"
      >
        <SheetTitle className="px-3 pb-1 text-label font-semibold">
          {t("contracts.shell.navMore")}
        </SheetTitle>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: bắt click nổi bọt từ các <a> bên trong để đóng khung */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: bắt click nổi bọt từ các <a> bên trong để đóng khung */}
        <div
          data-testid="bottom-more-sheet"
          className="flex flex-col gap-1"
          onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        >
          {groups.map((g, i) => (
            <Group key={g.key} g={g} wide pathname={pathname} first={i === 0} badgeOf={badgeOf} />
          ))}
          <ToolLinks wide first={groups.length === 0} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function BottomNav() {
  const { t } = useTranslation();
  const packs = useShellPacks();
  const contracts = packs.contracts === true;
  const external = useIsExternal();
  const pathname = useNavPath();
  // user ngoài: `/pack/nav` bị Hub chặn — không gọi (cùng luật với Sidebar; cùng một yêu cầu, không thêm API).
  const { hasCap, badgeOf } = useFlowCaps(
    !external && (packs.community === true || packs.contracts === true),
    pathname,
  );
  const groups = useMemo(
    () => buildShellNav(MODULES, (p) => packs[p] === true, hasCap, external),
    [packs, hasCap, external],
  );
  const items = useMemo(() => {
    const all = groups.flatMap((g) => g.items);
    return pickBottomItems(
      contracts ? all.filter((n) => !n.to.endsWith("/products")) : all,
      bottomSlots(contracts),
    );
  }, [groups, contracts]);
  const cols = items.length + (contracts ? 1 : 0) + 1;
  return (
    <nav
      aria-label={t("contracts.shell.navBottom")}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      className="fixed inset-x-0 bottom-0 z-20 grid border-t border-rule bg-panel md:hidden"
    >
      {items.map((n) => (
        <Link
          key={n.to}
          to={n.to as never}
          activeOptions={{ exact: n.exact === true }}
          className={ITEM}
        >
          {n.unread ? <UnreadIcon icon={n.icon} /> : <n.icon width={19} height={19} />}
          <span className="max-w-full truncate">{t(n.shortLabelKey ?? n.labelKey)}</span>
        </Link>
      ))}
      {contracts && <WaitingItem />}
      <MoreItem groups={groups} badgeOf={badgeOf} />
    </nav>
  );
}
