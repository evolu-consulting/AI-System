// CR-196 A14a · tab «Nhân viên»: chip Đang làm/Đã khoá/Đã nghỉ/Tất cả, lọc phòng + nhóm quyền, tìm, bảng/thẻ, menu ⋯, phân trang máy chủ.
// Không có Nhân viên: Quản trị ⇒ ẩn cột email, nút Thêm; menu ⋯ chỉ còn «Cấp lại mật khẩu» nếu máy chủ bật cờ (Q11). Máy chủ luôn kiểm lại quyền.
import type { StaffRow } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "~/features/auth/hooks/use-session";
import { useIsMobile } from "~/shared/ui/use-is-mobile";
import { showViewOnly } from "../lib/company-levels";
import { useCompanyLevels } from "../lib/use-company-levels";
import { useRoles } from "../roles/use-roles";
import { useSuggestRoles, useTitles } from "../titles";
import { localName } from "../titles/titles-logic";
import { AccountConfirm } from "./AccountConfirm";
import { AddStaffDialog } from "./AddStaffDialog";
import { DeleteConfirm } from "./DeleteConfirm";
import { MoveDialog } from "./MoveDialog";
import { OffboardDialog } from "./OffboardDialog";
import { StaffChips, StaffFilters } from "./StaffFilters";
import { StaffPanel } from "./StaffPanel";
import { type Chip, chipStatus, type MenuAction, showEmailCol } from "./staff.lib";
import { type TempPassword, TempPasswordDialog } from "./TempPasswordDialog";
import { useDepartments, useHeadIds, useReloadStaff, useStaffList } from "./use-staff";
import { useStaffActions } from "./use-staff-actions";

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
  const [leaving, setLeaving] = useState<StaffRow | null>(null);
  const [adding, setAdding] = useState(false);
  const isPlatform = useSession((s) => s.me?.role === "platform_admin");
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
  const heads = useHeadIds();
  const roles = useRoles();
  const titles = useTitles();
  const suggestRoles = useSuggestRoles();
  const total = list.data?.total ?? 0;
  const ctx = {
    canAdmin: lv.canStaffAdmin,
    canPerm: lv.canPermAdmin,
    selfId,
    titles: titles.data?.items ?? [],
    suggestRoles,
    reload,
    heads,
  };

  const { reopen, confirm, setConfirm, pending, confirmed, del, delTarget, setDelTarget } =
    useStaffActions(setTemp, reload);
  const onAction = (a: MenuAction, r: StaffRow) => {
    if (a === "move") setMoving(r);
    else if (a === "offboard") setLeaving(r);
    else if (a === "reset") setConfirm(r);
    else if (a === "reopen") reopen.mutate(r);
    else if (a === "delete") setDelTarget(r);
  };
  const Add = ICONS.add;
  const filtered = q || dept || role || chip !== "all";
  const viewOnly = showViewOnly(lv.canStaffAdmin || lv.canPermAdmin, lv.loading);
  return (
    <section className="flex flex-col gap-4" data-testid="company-staff-tab">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <StaffChips
          chip={chip}
          setChip={(c) => {
            setChip(c);
            setPage(1);
          }}
          counts={list.data?.counts}
        />
        {lv.canStaffAdmin && (
          <Button data-testid="staff-add" onClick={() => setAdding(true)}>
            <Add aria-hidden="true" />
            {t("company.staff.add")}
          </Button>
        )}
      </div>
      {viewOnly && <p className="m-0 text-sm text-dim">{t("company.common.viewOnly")}</p>}
      <StaffFilters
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
      <StaffPanel
        state={list.isPending ? "pending" : list.isError ? "error" : "success"}
        data={list.data}
        onRetry={() => list.refetch()}
        ctx={ctx}
        showEmail={showEmailCol(lv.canStaffAdmin)}
        mobile={mobile}
        filtered={Boolean(filtered)}
        resetKey={`${chip}|${dept}|${role}|${q}|${page}|${pageSize}`}
        onAction={onAction}
        pager={{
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
      <AddStaffDialog
        open={adding}
        onOpenChange={setAdding}
        canPerm={lv.canPermAdmin}
        needReason={isPlatform}
        onTemp={setTemp}
        onDone={() => {
          // Người mới ở «Chưa đăng nhập», không có trong «Đang làm» ⇒ chuyển chip để thấy ngay dòng vừa tạo.
          setChip("locked");
          setPage(1);
          setQRaw("");
          setQ("");
          reload();
        }}
      />
      <OffboardDialog
        row={leaving}
        needReason={isPlatform}
        selfId={selfId}
        onClose={() => setLeaving(null)}
        onChanged={reload}
      />
      <MoveDialog row={moving} onClose={() => setMoving(null)} onChanged={reload} />
      <AccountConfirm
        target={confirm}
        pending={pending}
        onCancel={() => setConfirm(null)}
        onConfirm={confirmed}
      />
      <DeleteConfirm
        target={delTarget}
        pending={del.isPending}
        needReason={isPlatform}
        onCancel={() => setDelTarget(null)}
        onConfirm={(row, reason) => del.mutate({ row, reason })}
      />
      <TempPasswordDialog value={temp} onClose={() => setTemp(null)} />
    </section>
  );
}
