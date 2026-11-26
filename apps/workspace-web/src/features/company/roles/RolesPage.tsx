// CR-196 A16 · màn «Nhóm quyền» (/company/roles): bảng + hộp sửa. Chỉ người có Phân quyền: Quản trị tạo/sửa/xoá; người khác chỉ xem.
import type { CompanyRole } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { ICONS } from "@ai/web-kit/ui/kit/icons";
import { Skeleton } from "@ai/web-kit/ui/kit/skeleton";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCompanyLevels } from "../lib/use-company-levels";
import { DeleteRoleDialog } from "./DeleteRoleDialog";
import { RoleDialog } from "./RoleDialog";
import { RoleRows } from "./RoleRows";
import { countActiveByRole } from "./roles-logic";
import { useReloadRoles, useRoleMembers, useRoles } from "./use-roles";

export function RolesPage() {
  const { t } = useTranslation();
  const { canPermAdmin } = useCompanyLevels();
  const q = useRoles();
  const staff = useRoleMembers();
  const reload = useReloadRoles();
  const [form, setForm] = useState<{ editing: CompanyRole | null } | null>(null);
  const [del, setDel] = useState<CompanyRole | null>(null);
  const items = q.data?.items ?? [];
  const rows = staff.data?.items;
  const active = useMemo(() => (rows ? countActiveByRole(rows) : null), [rows]);
  const editingId = form?.editing?.id;
  const members = useMemo(
    () => (editingId ? (rows ?? []).filter((r) => r.role?.id === editingId) : []),
    [rows, editingId],
  );
  const Add = ICONS.add;

  return (
    <div data-testid="company-roles-page" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t("company.roles.title")}</h1>
        {canPermAdmin && (
          <Button onClick={() => setForm({ editing: null })}>
            <Add aria-hidden="true" className="size-4" />
            {t("company.roles.add")}
          </Button>
        )}
      </div>
      {q.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : q.isError ? (
        <div role="alert" className="flex items-center gap-3 text-sm">
          {t("company.common.loadError")}
          <Button size="sm" variant="quiet" onClick={() => q.refetch()}>
            {t("company.common.retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("company.roles.empty")}</p>
      ) : (
        <RoleRows items={items} activeByRole={active} onOpen={(r) => setForm({ editing: r })} />
      )}
      <p className="rounded-md border bg-card p-3 text-sm text-muted-foreground">
        {t("company.roles.note")}
      </p>
      {!canPermAdmin && (
        <p className="rounded-md border bg-card p-3 text-sm" data-testid="roles-view-only">
          {t("company.roles.viewOnly")}
        </p>
      )}
      <RoleDialog
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        editing={form?.editing ?? null}
        ceiling={q.data?.contracts_ceiling ?? "admin"}
        canEdit={canPermAdmin}
        members={members}
        onChanged={reload}
        onDelete={setDel}
      />
      <DeleteRoleDialog
        target={del}
        onClose={() => setDel(null)}
        onDeleted={() => {
          setDel(null);
          setForm(null);
        }}
        onChanged={reload}
      />
    </div>
  );
}
