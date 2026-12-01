// CR-196 A14a · hàng lọc: chip trạng thái (kèm số), phòng ban, nhóm quyền, ô tìm.
import type { StaffListResponse } from "@ai/contracts/company";
import { Button } from "@ai/web-kit/ui/kit/button";
import { Input } from "@ai/web-kit/ui/kit/input";
import { useTranslation } from "react-i18next";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { CHIPS, type Chip } from "./staff.lib";

type Opt = { id: string; name: string };
type Props = {
  departments: readonly Opt[];
  dept: string;
  setDept: (v: string) => void;
  roles: readonly Opt[];
  role: string;
  setRole: (v: string) => void;
  q: string;
  setQ: (v: string) => void;
};

function Pick(p: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  all: string;
  opts: readonly Opt[];
}) {
  return (
    <OptionSelect value={p.value} onValueChange={p.onChange} aria-label={p.label}>
      <option value="">{p.all}</option>
      {p.opts.map((d) => (
        <option key={d.id} value={d.id}>
          {d.name}
        </option>
      ))}
    </OptionSelect>
  );
}

/** CR-197 mục 5: chip trạng thái; đặt cùng hàng với nút «Thêm nhân viên». */
export function StaffChips(p: {
  chip: Chip;
  setChip: (c: Chip) => void;
  counts: StaffListResponse["counts"] | undefined;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="m-0 flex min-w-0 max-w-full flex-wrap items-center gap-2 border-0 p-0">
      <legend className="sr-only">{t("company.staff.col.status")}</legend>
      {CHIPS.map((c) => (
        <Button
          key={c}
          size="sm"
          variant={p.chip === c ? "primary" : "outline"}
          aria-pressed={p.chip === c}
          onClick={() => p.setChip(c)}
        >
          {t(`company.staff.chips.${c}`)}
          {p.counts ? ` (${p.counts[c === "all" ? "all" : c]})` : ""}
        </Button>
      ))}
    </fieldset>
  );
}

export function StaffFilters(p: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Input
        type="search"
        value={p.q}
        onChange={(e) => p.setQ(e.target.value)}
        placeholder={t("company.common.search")}
        aria-label={t("company.common.search")}
        className="w-full sm:max-w-sm"
      />
      <Pick
        value={p.dept}
        onChange={p.setDept}
        label={t("company.staff.filter.department")}
        all={t("company.staff.filter.allDepartments")}
        opts={p.departments}
      />
      <Pick
        value={p.role}
        onChange={p.setRole}
        label={t("company.staff.filter.role")}
        all={t("company.staff.filter.allRoles")}
        opts={p.roles}
      />
    </div>
  );
}
