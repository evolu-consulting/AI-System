// CR-196 A14b · hộp «Thêm nhân viên»: họ tên, tên đăng nhập (gợi ý, sửa được), email (tuỳ chọn), phòng ban, chức danh chính
// (nhóm quyền tự điền theo gợi ý của chức danh; chỉ Phân quyền: Quản trị mới đổi), cấp quản lý. Xong ⇒ mật khẩu tạm hiện một lần.
import type { StaffCreateResponse } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai/web-kit/ui/kit/dialog";
import { Field } from "@ai/web-kit/ui/kit/field";
import { Input } from "@ai/web-kit/ui/kit/input";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoles } from "../roles/use-roles";
import { useTitles } from "../titles";
import { AddStaffFields } from "./AddStaffFields";
import { createStaff, reopenStaff, suggestUsername } from "./api";
import { autoRoleId, type CreateForm, checkCreate, pickUsername, staffErrorKey } from "./staff.lib";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  canPerm: boolean;
  /** Người Evolu hỗ trợ: bắt buộc nhập lý do (header `X-Support-Reason`). */
  needReason: boolean;
  onDone: (r: StaffCreateResponse, name: string) => void;
};
const BLANK = { name: "", typed: "", touched: false, email: "", dept: "", title: "", role: "" };

export function AddStaffDialog(p: Props) {
  const { t } = useTranslation();
  const titles = useTitles().data?.items ?? [];
  const roles = useRoles().data?.items ?? [];
  const [f, setF] = useState(BLANK);
  const [mgr, setMgr] = useState({ id: "", name: "" });
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<{ field: string; text: string } | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const [name, setName] = useState("");
  useEffect(() => {
    if (!p.open) return;
    setF(BLANK);
    setMgr({ id: "", name: "" });
    setReason("");
    setErr(null);
    setLeft(null);
    setName("");
  }, [p.open]);
  useEffect(() => {
    const h = setTimeout(() => setName(f.name.trim()), 350);
    return () => clearTimeout(h);
  }, [f.name]);

  const sug = useQuery({
    queryKey: ["company", "staff", "suggest", name],
    queryFn: ({ signal }) => suggestUsername(name, signal),
    enabled: p.open && name.length > 0 && !f.touched,
    retry: false,
  });
  const username = pickUsername(f.touched, f.typed, sug.data?.username);
  const picked = titles.find((x) => x.id === f.title);
  const roleId = f.role || autoRoleId(picked?.suggested_role_id, roles);
  const set = (o: Partial<typeof BLANK>) => setF((x) => ({ ...x, ...o }));

  const done = (r: StaffCreateResponse) => {
    toast.success(t("company.staff.toast.created", { name: f.name.trim() }));
    p.onDone(r, f.name.trim());
    p.onOpenChange(false);
  };
  const create = useMutation({
    mutationFn: () => {
      const form: CreateForm = { name: f.name, username, email: f.email, roleId };
      const c = checkCreate(form);
      if (!c.ok) throw c;
      if (p.needReason && !reason.trim())
        throw { ok: false, field: "reason", key: "company.errors.REASON_REQUIRED" };
      return createStaff(
        {
          display_name: f.name.trim(),
          username: username.trim().toLowerCase(),
          email: f.email.trim() || null,
          role_id: roleId,
          department_id: f.dept || null,
          manager_id: mgr.id || null,
          ...(f.title ? { titles: { primary: f.title, extras: [] } } : {}),
        },
        reason,
      );
    },
    onSuccess: done,
    onError: (e) => {
      const bad = e as { ok?: false; field?: string; key?: string; max?: number };
      if (bad.ok === false && bad.key)
        return setErr({ field: bad.field ?? "", text: t(bad.key, { max: bad.max }) });
      const m = staffErrorKey(e);
      if (m.leftUserId) return setLeft(m.leftUserId);
      if (m.field) return setErr({ field: m.field, text: t(m.key) });
      toast.error(t(m.key));
    },
  });
  const reopen = useMutation({
    mutationFn: () => reopenStaff(left as string),
    onSuccess: (r) => {
      toast.success(t("company.staff.toast.reopened", { name: f.name.trim() }));
      p.onDone(r, f.name.trim());
      p.onOpenChange(false);
    },
    onError: (e) => toast.error(t(staffErrorKey(e).key)),
  });
  const fe = (k: string) => (err?.field === k ? err.text : undefined);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent closeLabel={t("company.common.close")}>
        <DialogHeader>
          <DialogTitle>{t("company.staff.create.title")}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          <AddStaffFields
            f={f}
            set={set}
            username={username}
            roleId={roleId}
            canPerm={p.canPerm}
            mgr={mgr}
            setMgr={setMgr}
            fe={fe}
          />
          {p.needReason && (
            <Field
              id="st-reason"
              label={t("company.staff.create.reason")}
              error={fe("reason")}
              required
            >
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
          {left && (
            <div role="alert" className="rounded-md border border-rule bg-panel p-3 text-sm">
              <p className="m-0 mb-2">
                {t(
                  p.canPerm
                    ? "company.staff.create.reopenAsk"
                    : "company.staff.create.reopenAskOther",
                )}
              </p>
              {p.canPerm && (
                <Button size="sm" busy={reopen.isPending} onClick={() => reopen.mutate()}>
                  {t("company.staff.create.reopenYes")}
                </Button>
              )}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={() => p.onOpenChange(false)}>
            {t("company.common.cancel")}
          </Button>
          <Button busy={create.isPending} onClick={() => create.mutate()}>
            {t("company.staff.create.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
