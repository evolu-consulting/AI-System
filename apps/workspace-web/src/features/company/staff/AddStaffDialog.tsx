// CR-196 A14b · hộp «Thêm nhân viên»: họ tên, tên đăng nhập (gợi ý, sửa được), email (tuỳ chọn), phòng ban, chức danh chính
// (nhóm quyền tự điền theo gợi ý của chức danh; chỉ Phân quyền: Quản trị mới đổi), cấp quản lý. Xong ⇒ mật khẩu tạm hiện một lần.
import { STAFF_NAME_MAX } from "@ai/contracts/company";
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
import { ReopenAsk } from "./ReopenAsk";
import {
  autoRoleId,
  checkCreateAll,
  type FormField,
  isAdminRole,
  pickUsername,
  staffErrorKey,
  staffFormErrors,
} from "./staff.lib";
import { passThroughTemp, type TempPassword } from "./temp-password";
import { FormAlert, type FormErrs, useFormErrs } from "./use-form-errs";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  canPerm: boolean;
  /** Người Evolu hỗ trợ: bắt buộc nhập lý do (header `X-Support-Reason`). */
  needReason: boolean;
  /** Mật khẩu tạm đi thẳng vào hộp «hiện một lần» của màn Nhân viên (không qua `data` của mutation). */
  onTemp: (t: TempPassword) => void;
  onDone: (name: string) => void;
};
/** Thứ tự ô trên form → id control (focus ô sai đầu tiên). */
const FOCUS_ID: [string, string][] = [
  ["name", "st-name"],
  ["username", "st-username"],
  ["email", "st-email"],
  ["dept", "st-dept"],
  ["roleId", "st-role"],
  ["manager", "st-manager"],
  ["reason", "st-reason"],
];
type Errs = FormErrs;
const BLANK = { name: "", typed: "", touched: false, email: "", dept: "", title: "", role: "" };

export function AddStaffDialog(p: Props) {
  const { t } = useTranslation();
  const titles = useTitles().data?.items ?? [];
  const roles = useRoles().data?.items ?? [];
  const [f, setF] = useState(BLANK);
  const [mgr, setMgr] = useState({ id: "", name: "" });
  const [reason, setReason] = useState("");
  const fx = useFormErrs(FOCUS_ID);
  const { errs, alert, clearErr, clearAll } = fx;
  const [left, setLeft] = useState<string | null>(null);
  const [name, setName] = useState("");
  useEffect(() => {
    if (!p.open) return;
    setF(BLANK);
    setMgr({ id: "", name: "" });
    setReason("");
    clearAll();
    setLeft(null);
    setName("");
  }, [p.open, clearAll]);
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
  const set = (o: Partial<typeof BLANK>) => {
    setF((x) => ({ ...x, ...o }));
    const m: Record<string, FormField> = {
      name: "name",
      typed: "username",
      email: "email",
      dept: "dept",
      role: "roleId",
      title: "roleId",
    };
    clearErr(...Object.keys(o).flatMap((k) => (m[k] ? [m[k]] : [])));
  };
  const fail = (e: Errs, text: string | null = null) => {
    setLeft(null);
    fx.fail(e, text);
  };
  // Tên đăng nhập gợi ý đổi theo họ tên (chưa tự sửa) ⇒ lỗi cũ của ô đó hết giá trị; lời hỏi mở lại cũng hết nếu tên/email đổi.
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ chạy khi tên đăng nhập hoặc email đổi
  useEffect(() => {
    clearErr("username");
    setLeft(null);
  }, [username]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ chạy khi email đổi
  useEffect(() => setLeft(null), [f.email]);
  const roleObj = roles.find((r) => r.id === roleId);
  const adminWarn = p.canPerm && isAdminRole(roleObj);

  const toBox = (r: { username: string; temp_password: string }): TempPassword => ({
    title: t("company.staff.create.doneTitle"),
    username: r.username,
    password: r.temp_password,
  });
  const done = () => {
    toast.success(t("company.staff.toast.created", { name: f.name.trim() }));
    p.onDone(f.name.trim());
    p.onOpenChange(false);
  };
  const create = useMutation({
    meta: { ownConflict: true },
    mutationFn: async () => {
      const r = await createStaff(
        {
          display_name: f.name.trim(),
          username: username.trim().toLowerCase(),
          email: f.email.trim(),
          role_id: roleId,
          department_id: f.dept || null,
          manager_id: mgr.id || null,
          ...(f.title ? { titles: { primary: f.title, extras: [] } } : {}),
        },
        reason,
      );
      return passThroughTemp(r, toBox, p.onTemp);
    },
    onSuccess: done,
    onError: (e) => {
      const r = staffFormErrors(e);
      if (r.leftUserId) {
        clearAll();
        return setLeft(r.leftUserId);
      }
      const out: Errs = {};
      for (const [k, key] of Object.entries(r.fields))
        out[k as FormField] = t(key, { max: STAFF_NAME_MAX });
      fail(out, r.alert ? t(r.alert) : null);
    },
  });
  const submit = () => {
    const bad: Errs = {};
    for (const c of checkCreateAll({ name: f.name, username, email: f.email, roleId }))
      bad[c.field] = t(c.key, { max: c.max });
    if (p.needReason && !reason.trim()) bad.reason = t("company.errors.REASON_REQUIRED");
    if (Object.keys(bad).length > 0) return fail(bad);
    clearAll();
    create.mutate();
  };
  const reopen = useMutation({
    meta: { ownConflict: true },
    mutationFn: async () => passThroughTemp(await reopenStaff(left as string), toBox, p.onTemp),
    onSuccess: () => {
      toast.success(t("company.staff.toast.reopened", { name: f.name.trim() }));
      p.onDone(f.name.trim());
      p.onOpenChange(false);
    },
    onError: (e) => toast.error(t(staffErrorKey(e).key)),
  });
  const fe = (k: string) => errs[k as FormField];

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
            setMgr={(m) => {
              setMgr(m);
              clearErr("manager");
            }}
            adminWarn={adminWarn}
            fe={fe}
          />
          {p.needReason && (
            <Field
              id="st-reason"
              label={t("company.staff.create.reason")}
              error={fe("reason")}
              required
            >
              <Input
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  clearErr("reason");
                }}
              />
            </Field>
          )}
          {alert && <FormAlert text={alert.text} n={alert.n} />}
          {left && (
            <ReopenAsk
              canPerm={p.canPerm}
              busy={reopen.isPending}
              onReopen={() => reopen.mutate()}
            />
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={() => p.onOpenChange(false)}>
            {t("company.common.cancel")}
          </Button>
          <Button busy={create.isPending} onClick={submit}>
            {t("company.staff.create.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
