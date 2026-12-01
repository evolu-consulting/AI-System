// CR-196 A14b · các ô của hộp «Thêm nhân viên» (tách khỏi AddStaffDialog cho gọn): họ tên → cấp quản lý.
import { Field } from "@ai/web-kit/ui/kit/field";
import { Input } from "@ai/web-kit/ui/kit/input";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { PersonPick } from "~/shared/ui/PersonPick";
import { useRoles } from "../roles/use-roles";
import { useTitles } from "../titles";
import { localName } from "../titles/titles-logic";
import { SuggestHead } from "./HeadHints";
import { headsSource, suggestedHead } from "./heads";
import { useDepartments, useOrgData } from "./use-staff";

export type AddForm = {
  name: string;
  typed: string;
  touched: boolean;
  email: string;
  dept: string;
  title: string;
  role: string;
};
type Props = {
  f: AddForm;
  set: (o: Partial<AddForm>) => void;
  username: string;
  roleId: string;
  canPerm: boolean;
  mgr: { id: string; name: string };
  setMgr: (m: { id: string; name: string }) => void;
  /** Nhóm đang chọn có Phân quyền: Quản trị và người gọi đổi được nhóm ⇒ cảnh báo (CR-197 mục 2). */
  adminWarn: boolean;
  fe: (k: string) => string | undefined;
};

export function AddStaffFields({
  f,
  set,
  username,
  roleId,
  canPerm,
  mgr,
  setMgr,
  adminWarn,
  fe,
}: Props) {
  const { t, i18n } = useTranslation();
  const depts = useDepartments();
  const qc = useQueryClient();
  const org = useOrgData();
  const sug = org && f.dept ? suggestedHead(org, f.dept) : null;
  const titles = useTitles().data?.items ?? [];
  const roles = useRoles().data?.items ?? [];
  return (
    <>
      <Field id="st-name" label={t("company.staff.create.name")} error={fe("name")} required>
        <Input value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
      </Field>
      <Field
        id="st-username"
        label={t("company.staff.create.username")}
        description={t("company.staff.create.usernameHint")}
        error={fe("username")}
        required
      >
        <Input
          value={username}
          onChange={(e) => set({ typed: e.target.value, touched: true })}
          autoComplete="off"
          autoCapitalize="none"
        />
      </Field>
      <Field id="st-email" label={t("company.staff.create.email")} error={fe("email")} required>
        <Input type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
      </Field>
      <Field id="st-dept" label={t("company.staff.create.department")} error={fe("dept")}>
        <OptionSelect value={f.dept} onValueChange={(v) => set({ dept: v })}>
          <option value="">{t("company.staff.create.departmentNone")}</option>
          {depts.map((d) => (
            <option key={d.group_id} value={d.group_id}>
              {d.name}
            </option>
          ))}
        </OptionSelect>
      </Field>
      <Field id="st-title" label={t("company.staff.create.titlePrimary")}>
        <OptionSelect
          value={f.title}
          onValueChange={(v) => set({ title: v, role: "" })}
          placeholder={t("company.staff.create.titlePlaceholder")}
        >
          {titles.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </OptionSelect>
      </Field>
      <Field
        id="st-role"
        label={t("company.staff.create.role")}
        description={canPerm ? undefined : t("company.staff.create.roleLocked")}
        error={fe("roleId")}
        required
      >
        <OptionSelect value={roleId} onValueChange={(v) => set({ role: v })} disabled={!canPerm}>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {localName(r.name, i18n.language)}
            </option>
          ))}
        </OptionSelect>
      </Field>
      {adminWarn && (
        <p
          role="status"
          data-testid="add-staff-admin-warn"
          className="m-0 rounded-md border border-rule bg-muted px-3 py-2 text-sm text-foreground"
        >
          {t("company.staff.create.adminWarn")}
        </p>
      )}
      <Field id="st-manager" label={t("company.staff.create.manager")} error={fe("manager")}>
        <PersonPick
          source={`company-staff-heads::${sug?.id ?? ""}`}
          fetchPage={headsSource(qc, undefined, { firstId: sug?.id })}
          value={mgr.id}
          valueName={mgr.name}
          onChange={(id, n) => setMgr({ id, name: n })}
          placeholder={t("company.staff.create.managerNone")}
          clearable
          ariaLabel={t("company.staff.create.manager")}
          fill
        />
      </Field>
      <SuggestHead
        empty={!mgr.id}
        suggest={sug}
        onPick={(h) => setMgr({ id: h.id, name: h.name })}
      />
    </>
  );
}
