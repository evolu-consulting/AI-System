// CR-196 A14 · thao tác của menu ⋯: «Mở lại tài khoản» (một chạm) và «Cấp lại mật khẩu tạm» (có hỏi xác nhận trước).
import type { StaffRow } from "@ai/contracts/company";
import { toast } from "@ai/web-kit/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { createAccountRunner } from "./account-action";
import { reopenStaff, resetStaffPassword } from "./api";
import { staffErrorKey } from "./staff.lib";
import type { TempPassword } from "./TempPasswordDialog";

export function useStaffActions(show: (t: TempPassword) => void, reload: () => void) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState<StaffRow | null>(null);
  const [pending, setPending] = useState(false);
  const onError = (e: unknown) => toast.error(t(staffErrorKey(e).key));
  // Không giữ mật khẩu trong `data` của mutation (cache): chỉ đưa thẳng cho hộp hiện một lần.
  const reopen = useMutation({
    meta: { ownConflict: true },
    mutationFn: async (r: StaffRow) => {
      const x = await reopenStaff(r.user_id);
      show({
        title: t("company.staff.create.doneTitle"),
        username: x.username,
        password: x.temp_password,
      });
      return r.display_name;
    },
    onSuccess: (name) => {
      toast.success(t("company.staff.toast.reopened", { name }));
      reload();
    },
    onError,
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: t đổi theo ngôn ngữ, chạy lại là đủ
  const run = useMemo(
    () =>
      createAccountRunner({
        call: resetStaffPassword,
        showTemp: show,
        doneTitle: (r) => t("company.staff.reset.doneTitle", { name: r.display_name }),
        success: (r) =>
          toast.success(t("company.staff.toast.passwordReset", { name: r.display_name })),
        fail: onError,
        reload,
      }),
    [t, show, reload],
  );
  const confirmed = async (r: StaffRow) => {
    setPending(true);
    await run(r);
    setPending(false);
    setConfirm(null);
  };
  return { reopen, confirm, setConfirm, pending, confirmed };
}
