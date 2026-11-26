// CR-196 A14a · tab «Nhân viên»: chip Đang làm/Đã khoá/Đã nghỉ/Tất cả, lọc phòng + nhóm quyền, tìm, bảng/thẻ, menu ⋯, phân trang máy chủ.
// Chỉ đọc khi không có Nhân viên: Quản trị (ẩn cột email, nút Thêm, menu ⋯). Máy chủ luôn kiểm lại quyền.
import type { StaffRow } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { Skeleton } from "@ai/web-kit/ui/kit/skeleton";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/features/auth/hooks/use-session";
import { Pager } from "~/features/table";
import { useIsMobile } from "~/shared/ui/use-is-mobile";
import { useCompanyLevels } from "../lib/use-company-levels";
import { useRoles } from "../roles/use-roles";
import { useSuggestRoles, useTitles } from "../titles";
import { localName } from "../titles/titles-logic";
import { reopenStaff, resetStaffPassword } from "./api";
import { MoveDialog } from "./MoveDialog";
import { StaffFilters } from "./StaffFilters";
import { StaffList } from "./StaffList";
import { type Chip, chipStatus, type MenuAction, showEmailCol, staffErrorKey } from "./staff.lib";
import { type TempPassword, TempPasswordDialog } from "./TempPasswordDialog";
import { useDepartments, useReloadStaff, useStaffList } from "./use-staff";

export function StaffTab() {
  const { t, i18n } = useTranslation();
  const lv = useCompanyLevels();
  const selfId = useSession((s) => s.me?.id ?? "");
  const mobile = useIsMobile();
  const reload = useReloadStaff();
  const [chip, setChip] = useState<Chip>("active");
  const [dept, setDept] = useState("");
  const [role, setRole] = useState("");
  const [qRaw, setQRaw] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [moving, setMoving] = useState<StaffRow | null>(null);
  const [temp, setTemp] = useState<TempPassword | null>(null);
  useEffect(() => {
    const h = setTimeout(() => {
      setQ(qRaw.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(h);
  }, [qRaw]);

  const list = useStaffList({
    q,
    status: chipStatus(chip),
    role_id: role || undefined,
    department_id: dept || undefined,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const depts = useDepartments();
  const roles = useRoles();
  const titles = useTitles();
  const suggestRoles = useSuggestRoles();
  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const ctx = {
    canAdmin: lv.canStaffAdmin,
    canPerm: lv.canPermAdmin,
    selfId,
    titles: titles.data?.items ?? [],
    suggestRoles,
    reload,
  };

  const reset = useMutation({
    mutationFn: (r: StaffRow) => resetStaffPassword(r.user_id).then((x) => ({ r, x })),
    onSuccess: ({ r, x }) => {
      toast.success(t("company.staff.toast.passwordReset", { name: r.display_name }));
      setTemp({
        title: t("company.staff.reset.doneTitle", { name: r.display_name }),
        username: r.username,
        password: x.temp_password,
      });
    },
    onError: (e) => toast.error(t(staffErrorKey(e).key)),
  });
  const reopen = useMutation({
    mutationFn: (r: StaffRow) => reopenStaff(r.user_id).then((x) => ({ r, x })),
    onSuccess: ({ r, x }) => {
      toast.success(t("company.staff.toast.reopened", { name: r.display_name }));
      setTemp({
        title: t("company.staff.create.doneTitle"),
        username: x.username,
        password: x.temp_password,
      });
      reload();
    },
    onError: (e) => toast.error(t(staffErrorKey(e).key)),
  });
  const onAction = (a: MenuAction, r: StaffRow) => {
    if (a === "move") setMoving(r);
    else if (a === "reset") reset.mutate(r);
    else if (a === "reopen") reopen.mutate(r);
  };
  const filtered = q || dept || role || chip !== "all";
  return (
    <section className="flex flex-col gap-4" data-testid="company-staff-tab">
      {!lv.canStaffAdmin && <p className="m-0 text-sm text-dim">{t("company.common.viewOnly")}</p>}
      <StaffFilters
        chip={chip}
        setChip={(c) => {
          setChip(c);
          setPage(1);
        }}
        counts={list.data?.counts}
        departments={depts.map((d) => ({ id: d.group_id, name: d.name }))}
        dept={dept}
        setDept={(v) => {
          setDept(v);
          setPage(1);
        }}
        roles={(roles.data?.items ?? []).map((r) => ({
          id: r.id,
          name: localName(r.name, i18n.language),
        }))}
        role={role}
        setRole={(v) => {
          setRole(v);
          setPage(1);
        }}
        q={qRaw}
        setQ={setQRaw}
      />
      <div className="overflow-x-auto rounded-lg border border-rule bg-panel max-sm:overflow-x-hidden">
        {list.isPending && (
          <Skeleton className="m-3 h-24" aria-label={t("company.common.loading")} />
        )}
        {list.isError && (
          <div className="flex items-center gap-3 p-4" role="alert">
            <span>{t("company.common.loadError")}</span>
            <Button variant="outline" size="sm" onClick={() => list.refetch()}>
              {t("company.common.retry")}
            </Button>
          </div>
        )}
        {list.isSuccess && rows.length > 0 && (
          <StaffList
            rows={rows}
            ctx={ctx}
            showEmail={showEmailCol(lv.canStaffAdmin)}
            mobile={mobile}
            onAction={onAction}
          />
        )}
        {list.isSuccess && rows.length === 0 && (
          <p className="m-0 px-3 py-4 text-body text-dim">
            {filtered ? t("company.staff.emptyFiltered") : t("company.staff.empty")}
          </p>
        )}
        <Pager
          t={{
            page,
            pages: Math.max(1, Math.ceil(total / pageSize)),
            setPage,
            total,
            pageSize,
            setPageSize: (n) => {
              setPageSize(n);
              setPage(1);
            },
          }}
        />
      </div>
      <MoveDialog row={moving} onClose={() => setMoving(null)} onChanged={reload} />
      <TempPasswordDialog value={temp} onClose={() => setTemp(null)} />
    </section>
  );
}
