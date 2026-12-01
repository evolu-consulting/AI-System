// CR-184 · ô chọn người gọn (avatar + họ tên) cùng kiểu «Phụ trách»: nút mở danh sách có ô tìm (ở máy chủ, gõ có trễ) + tải dần («Xem thêm»).
// `fetchPage(q, offset)` như `PersonSearchSelect`. CR-197: phần trình bày là `PersonSelect` (web-kit); file này chỉ lo tìm, tải dần, thẻ người theo lô.
import type { PersonCard } from "@ai/contracts/people";
import { PersonSelect, type PersonSelectOption } from "@ai/web-kit/ui/kit/person-select";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePeopleCards } from "~/features/contract-shared/people";
import type { PersonPage } from "./PersonSearchSelect";

type Props = {
  /** `Field` truyền `id`, `aria-describedby`, `aria-invalid` vào đây ⇒ nằm trên đúng nút mở (focus được). */
  id?: string;
  testId?: string;
  "aria-describedby"?: string | undefined;
  "aria-invalid"?: boolean | "true" | "false" | undefined;
  /** Khoá cache riêng của nguồn. */
  source: string;
  fetchPage: (q: string, offset: number, signal?: AbortSignal) => Promise<PersonPage>;
  value: string;
  valueName?: string | undefined;
  onChange: (id: string, name: string) => void;
  /** Chữ khi chưa chọn ai (cũng là mục «bỏ chọn» đầu danh sách nếu `clearable`). */
  placeholder: string;
  clearable?: boolean;
  excludeId?: string | undefined;
  ariaLabel: string;
  /** Dáng như ô chọn (Select): đầy hàng, popover rộng bằng ô (CR-196). */
  fill?: boolean;
};

const toOption = (id: string, name: string, card?: PersonCard): PersonSelectOption => ({
  id,
  name,
  subtitle: card?.job_title ?? undefined,
  avatar: card?.avatar,
});

export function PersonPick(p: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const h = setTimeout(() => setQ(raw.trim()), 250);
    return () => clearTimeout(h);
  }, [raw]);
  const list = useInfiniteQuery({
    queryKey: ["person-pick", p.source, q],
    queryFn: ({ pageParam, signal }) => p.fetchPage(q, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => last.next ?? undefined,
    staleTime: 30_000,
    enabled: open,
  });
  const people = (list.data?.pages ?? [])
    .flatMap((x) => x.items)
    .filter((m) => m.id !== p.excludeId);
  const cards = usePeopleCards([p.value, ...people.map((m) => m.id)]);
  const onOpenChange = (o: boolean) => {
    setOpen(o);
    if (!o) setRaw("");
  };
  return (
    <PersonSelect
      id={p.id}
      testId={p.testId}
      ariaLabel={p.ariaLabel}
      ariaDescribedBy={p["aria-describedby"]}
      ariaInvalid={p["aria-invalid"] === true || p["aria-invalid"] === "true"}
      fill={p.fill}
      open={open}
      onOpenChange={onOpenChange}
      value={p.value}
      selected={p.value ? toOption(p.value, p.valueName ?? "", cards.get(p.value)) : undefined}
      placeholder={p.placeholder}
      clearLabel={p.clearable ? p.placeholder : undefined}
      options={people.map((m) => toOption(m.id, m.name, cards.get(m.id)))}
      loading={list.isPending}
      error={list.isError}
      stale={raw.trim() !== q}
      hasMore={Boolean(list.hasNextPage)}
      loadingMore={list.isFetchingNextPage}
      query={raw}
      onQueryChange={setRaw}
      onSelect={(id, name) => {
        p.onChange(id, name);
        onOpenChange(false);
      }}
      onLoadMore={() => void list.fetchNextPage()}
      onRetry={() => void list.refetch()}
      labels={{
        search: t("contracts.paging.search"),
        empty: t("contracts.paging.none"),
        loading: t("contracts.paging.loading"),
        loadingMore: t("contracts.paging.loading"),
        more: t("contracts.paging.more"),
        error: t("contracts.paging.error"),
        retry: t("contracts.paging.retry"),
      }}
    />
  );
}
