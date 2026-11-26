// CR-196 A14 · hai thao tác một chạm của menu ⋯: «Cấp lại mật khẩu tạm» và «Mở lại tài khoản» (đều trả mật khẩu tạm một lần).
import type { StaffRow } from "@ai/contracts/company";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { reopenStaff, resetStaffPassword } from "./api";
import { staffErrorKey } from "./staff.lib";
import type { TempPassword } from "./TempPasswordDialog";

export function useStaffActions(show: (t: TempPassword) => void, reload: () => void) {
  const { t } = useTranslation();
  const onError = (e: unknown) => toast.error(t(staffErrorKey(e).key));
  const reset = useMutation({
    mutationFn: (r: StaffRow) => resetStaffPassword(r.user_id).then((x) => ({ r, x })),
    onSuccess: ({ r, x }) => {
      toast.success(t("company.staff.toast.passwordReset", { name: r.display_name }));
      show({
        title: t("company.staff.reset.doneTitle", { name: r.display_name }),
        username: r.username,
        password: x.temp_password,
      });
    },
    onError,
  });
  const reopen = useMutation({
    mutationFn: (r: StaffRow) => reopenStaff(r.user_id).then((x) => ({ r, x })),
    onSuccess: ({ r, x }) => {
      toast.success(t("company.staff.toast.reopened", { name: r.display_name }));
      show({
        title: t("company.staff.create.doneTitle"),
        username: x.username,
        password: x.temp_password,
      });
      reload();
    },
    onError,
  });
  return { reset, reopen };
}
