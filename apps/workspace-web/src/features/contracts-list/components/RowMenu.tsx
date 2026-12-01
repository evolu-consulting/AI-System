// CR-197 mục 9: menu «⋯» CHUNG của một hợp đồng (bảng máy tính + thẻ điện thoại) — Xem · Kiểm tra tệp · Xoá.
import type { ContractListRow } from "@ai/contracts/pack-contracts";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ai/web-kit/ui/kit/dropdown-menu";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ai/web-kit/ui/kit/tooltip";
import { Link } from "@tanstack/react-router";
import { type SyntheticEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import { rowMenuEntries } from "../lib/row-menu";
import { EyeIcon } from "./ChildRows";

// Sự kiện React vẫn nổi qua portal ⇒ chặn để bấm menu không mở dòng / không kích phím tắt của dòng.
const stop = (e: SyntheticEvent) => e.stopPropagation();

export function RowMenu({
  r,
  onDelete,
  onVerify,
  className,
}: {
  r: ContractListRow;
  onDelete?: ((id: string) => void) | undefined;
  onVerify?: ((r: { id: string; title: string }) => void) | undefined;
  className?: string;
}) {
  const { t } = useTranslation();
  const deleting = useRef(false);
  const More = ICONS.moreActions;
  const label = `${t("contracts.list.rowMore")} — ${r.title}`;
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="quiet"
              size="icon"
              className={cn("border-0 bg-transparent", className)}
              aria-label={label}
              data-testid="row-more"
              onClick={stop}
              onKeyDown={stop}
            >
              <More className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("contracts.list.rowMore")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="end"
        onClick={stop}
        onKeyDown={stop}
        // Chọn Xoá ⇒ hộp xác nhận giữ focus của nó, menu không trả focus về nút ⋯.
        onCloseAutoFocus={(e) => {
          if (!deleting.current) return;
          deleting.current = false;
          e.preventDefault();
        }}
      >
        {rowMenuEntries(r, Boolean(onVerify)).map((en) => {
          switch (en.kind) {
            case "view":
              return (
                <DropdownMenuItem key="view" asChild>
                  <Link
                    to="/contracts/c/$id"
                    params={{ id: r.id }}
                    data-testid="row-view"
                    data-contract={r.title}
                  >
                    <EyeIcon />
                    {t("contracts.list.viewContract")}
                  </Link>
                </DropdownMenuItem>
              );
            case "verify":
              return (
                <DropdownMenuItem
                  key="verify"
                  data-testid="row-verify"
                  onSelect={() => onVerify?.(r)}
                >
                  <ICONS.search className="size-4" />
                  {t("contracts.verify.rowItem")}
                </DropdownMenuItem>
              );
            case "separator":
              return <DropdownMenuSeparator key="sep" />;
            default:
              // Khoá bằng aria-disabled (không dùng `disabled` của Radix: bàn phím bỏ qua ⇒ không đọc được lý do).
              return (
                <DropdownMenuItem
                  key="delete"
                  danger
                  data-testid="row-delete"
                  data-contract={r.title}
                  {...(en.blocked
                    ? { "aria-disabled": true, "aria-describedby": `del-why-${r.id}` }
                    : {})}
                  className={en.blocked ? "h-auto items-start" : undefined}
                  onSelect={(e) => {
                    if (en.blocked) return e.preventDefault();
                    deleting.current = true;
                    onDelete?.(r.id);
                  }}
                >
                  <ICONS.remove className="size-4 shrink-0" />
                  <span className="flex min-w-0 flex-col">
                    <span className={en.blocked ? "opacity-60" : undefined}>
                      {t("contracts.list.deleteContract")}
                    </span>
                    {en.blocked && (
                      <span
                        id={`del-why-${r.id}`}
                        className="max-w-64 whitespace-normal text-xs text-dim"
                      >
                        {t("contracts.del.hasVersions")}
                      </span>
                    )}
                  </span>
                </DropdownMenuItem>
              );
          }
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
