// CR-197 · PersonSelect — ô chọn người dùng chung (phần trình bày). Không gọi API: dữ liệu, trạng thái, chữ và callback qua props.
// Nút mở là combobox; danh sách là listbox; ô tìm giữ focus, ↑ ↓ Home End Enter đi qua aria-activedescendant (mẫu như Combobox).
import { Check, ChevronDown, Loader2, X } from "lucide-react";
import * as React from "react";
import { Button } from "./button";
import { cn } from "./cn";
import { ICONS } from "./icons";
import { Input } from "./input";
import { PersonAvatar } from "./person-avatar";
import {
  buildEntries,
  entryKey,
  keyAction,
  type ListState,
  listState,
  type PersonEntry,
  type PersonSelectOption,
  resolveActive,
} from "./person-select-logic";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export type { PersonSelectOption } from "./person-select-logic";

export type PersonSelectLabels = {
  search: string;
  empty: string;
  loading: string;
  loadingMore: string;
  more: string;
  error: string;
  retry: string;
};

export type PersonSelectProps = {
  id?: string | undefined;
  testId?: string | undefined;
  ariaLabel: string;
  ariaInvalid?: boolean | undefined;
  ariaDescribedBy?: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Mã người đang chọn ("" = chưa chọn). */
  value: string;
  /** Người đang chọn (để vẽ trên nút khi chưa có trong danh sách). */
  selected?: PersonSelectOption | undefined;
  /** Chữ khi chưa chọn ai. */
  placeholder: string;
  /** Có chữ ⇒ đầu danh sách có dòng «bỏ chọn» mang chữ này. */
  clearLabel?: string | undefined;
  options: PersonSelectOption[];
  /** Đang tải lần đầu (hoặc tải lại theo chữ tìm). */
  loading: boolean;
  error: boolean;
  /** Chữ gõ chưa áp dụng cho danh sách ⇒ Enter không chọn. */
  stale: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (id: string, name: string) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  labels: PersonSelectLabels;
  /** Đầy hàng như ô chọn khác; popover rộng bằng ô. Không ⇒ nút vừa nội dung, popover ≥ 288px. */
  fill?: boolean | undefined;
};

function OptionRow(p: {
  entry: PersonEntry;
  domId: string;
  active: boolean;
  selected: boolean;
  clearLabel: string;
  onHover: () => void;
  onPick: () => void;
}) {
  const e = p.entry;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: bàn phím đi qua ô tìm (aria-activedescendant)
    <div
      id={p.domId}
      role="option"
      tabIndex={-1}
      aria-selected={p.selected}
      data-active={p.active || undefined}
      data-slot="person-select-option"
      onMouseMove={p.onHover}
      onClick={p.onPick}
      className="flex min-h-10 cursor-default items-center gap-3 rounded-sm px-2 py-1.5 text-md max-sm:min-h-11 data-[active]:bg-accent data-[active]:text-accent-foreground"
    >
      {e.kind === "clear" ? (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-input text-muted-foreground">
            <X aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground italic">
            {p.clearLabel}
          </span>
        </>
      ) : (
        <>
          <PersonAvatar
            name={e.option.name}
            id={e.option.id}
            src={e.option.avatar}
            size={32}
            interactive={false}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{e.option.name}</span>
            {e.option.subtitle && (
              <span className="block truncate text-muted-foreground text-xs">
                {e.option.subtitle}
              </span>
            )}
          </span>
          {p.selected && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
        </>
      )}
    </div>
  );
}

function useActiveRow(p: {
  entries: PersonEntry[];
  value: string;
  query: string;
  optId: (key: string) => string;
}) {
  // Chỉ lưu dòng người dùng đã tới bằng phím/chuột; còn lại suy ra từ dữ liệu (resolveActive).
  const [activeKey, setActiveKey] = React.useState<string | null>(null);
  const byKey = React.useRef(false);
  const activeIdx = resolveActive(p.entries, activeKey, p);
  const activeId = activeIdx >= 0 ? entryKey(p.entries[activeIdx] as PersonEntry) : null;
  // Dòng sáng bằng phím phải nằm trong vùng nhìn thấy.
  React.useEffect(() => {
    if (!byKey.current || activeId === null) return;
    byKey.current = false;
    document.getElementById(p.optId(activeId))?.scrollIntoView({ block: "nearest" });
  });
  return { activeKey, setActiveKey, activeIdx, activeId, byKey };
}

function ListStatus(p: {
  state: ListState;
  hasMore: boolean;
  loadingMore: boolean;
  labels: PersonSelectLabels;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const { state, labels } = p;
  if (state === "loading")
    return (
      <p role="status" className="flex items-center gap-2 px-2 py-3 text-muted-foreground text-sm">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        {labels.loading}
      </p>
    );
  if (state === "empty")
    return (
      <p role="status" className="px-2 py-3 text-muted-foreground text-sm">
        {labels.empty}
      </p>
    );
  if (state === "error")
    return (
      <div role="alert" className="flex flex-col items-start gap-2 px-2 py-3 text-sm">
        <span className="text-danger">{labels.error}</span>
        <Button variant="quiet" size="sm" onClick={p.onRetry}>
          {labels.retry}
        </Button>
      </div>
    );
  if (!p.hasMore) return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="mt-1 w-full"
      busy={p.loadingMore}
      onClick={p.onLoadMore}
    >
      {p.loadingMore ? labels.loadingMore : labels.more}
    </Button>
  );
}

export function PersonSelect(p: PersonSelectProps) {
  const uid = React.useId();
  const listId = `${uid}-list`;
  const optId = (key: string) => `${uid}-o-${key || "none"}`;
  const clearable = p.clearLabel !== undefined;
  const entries = React.useMemo(() => buildEntries(p.options, clearable), [p.options, clearable]);
  const { activeKey, setActiveKey, activeIdx, activeId, byKey } = useActiveRow({
    entries,
    value: p.value,
    query: p.query,
    optId,
  });
  const state = listState({ loading: p.loading, error: p.error, count: p.options.length });

  const pick = (e: PersonEntry) => {
    setActiveKey(null);
    if (e.kind === "clear") p.onSelect("", "");
    else p.onSelect(e.option.id, e.option.name);
  };
  const onInputKey = (ev: React.KeyboardEvent) => {
    const a = keyAction({
      key: ev.key,
      entries,
      activeKey,
      stale: p.stale,
      value: p.value,
      query: p.query,
    });
    if (a.type === "move") {
      ev.preventDefault();
      byKey.current = true;
      setActiveKey(a.key);
    } else if (a.type === "select") {
      ev.preventDefault();
      pick(a.entry);
    } else if (ev.key === "Enter") {
      ev.preventDefault(); // không chọn gì thì cũng không gửi form bao ngoài
    }
  };
  const onTriggerKey = (ev: React.KeyboardEvent) => {
    if (!p.open && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
      ev.preventDefault();
      p.onOpenChange(true);
    }
  };
  const hasValue = Boolean(p.value);
  const shown = hasValue ? (p.options.find((o) => o.id === p.value) ?? p.selected) : undefined;
  const name = shown?.name ?? "";
  return (
    <Popover
      open={p.open}
      onOpenChange={(o) => {
        setActiveKey(null); // mở/đóng ⇒ bỏ dòng sáng của lần trước
        p.onOpenChange(o);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={p.id}
          data-testid={p.testId}
          data-slot="person-select-trigger"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={p.open}
          aria-controls={p.open ? listId : undefined}
          aria-label={p.ariaLabel}
          aria-invalid={p.ariaInvalid ? true : undefined}
          aria-describedby={p.ariaDescribedBy}
          onKeyDown={onTriggerKey}
          className={cn(
            "flex h-[var(--control-md)] items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-md text-foreground outline-none transition-colors duration-[var(--duration-fast)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-invalid:border-error-border max-sm:min-h-11",
            p.fill ? "w-full" : "w-auto max-w-full",
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {hasValue && (
              <PersonAvatar
                name={name}
                id={p.value}
                src={shown?.avatar}
                size={24}
                interactive={false}
              />
            )}
            <span className={cn("min-w-0 truncate text-left", !hasValue && "text-placeholder")}>
              {hasValue ? name : p.placeholder}
            </span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        className={cn(
          "p-2",
          p.fill
            ? "w-[var(--radix-popover-trigger-width)] min-w-60"
            : "w-auto min-w-72 max-w-[calc(100vw-1rem)]",
        )}
      >
        <div className="relative mb-2">
          <ICONS.search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            autoComplete="off"
            value={p.query}
            onChange={(e) => {
              setActiveKey(null); // đổi chữ tìm ⇒ dòng sáng tính lại từ kết quả mới
              p.onQueryChange(e.target.value);
            }}
            onKeyDown={onInputKey}
            placeholder={p.labels.search}
            aria-label={p.labels.search}
            aria-controls={listId}
            aria-activedescendant={activeId !== null ? optId(activeId) : undefined}
            className="pl-9 focus-visible:border-transparent focus-visible:ring-offset-0"
          />
        </div>
        {/* Trong Dialog: chặn sự kiện cuộn nổi lên khoá cuộn của Dialog (danh sách nằm ngoài Dialog, qua portal). */}
        <div
          data-testid="person-pick-list"
          className="max-h-60 overflow-y-auto overscroll-contain"
          style={{ scrollbarGutter: "stable" }}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <div
            id={listId}
            role="listbox"
            aria-label={p.ariaLabel}
            aria-busy={p.loading || p.stale || undefined}
            className={cn("flex flex-col gap-0.5", p.stale && "opacity-60")}
          >
            {entries.map((e, i) => {
              const key = entryKey(e);
              return (
                <React.Fragment key={key || "__clear"}>
                  <OptionRow
                    entry={e}
                    domId={optId(key)}
                    active={i === activeIdx}
                    selected={e.kind === "person" ? e.option.id === p.value : !hasValue}
                    clearLabel={p.clearLabel ?? ""}
                    onHover={() => setActiveKey(key)}
                    onPick={() => pick(e)}
                  />
                  {e.kind === "clear" && state === "ready" && (
                    <div role="presentation" className="my-1 h-px bg-border" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <ListStatus
            state={state}
            hasMore={p.hasMore}
            loadingMore={p.loadingMore}
            labels={p.labels}
            onLoadMore={p.onLoadMore}
            onRetry={p.onRetry}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
