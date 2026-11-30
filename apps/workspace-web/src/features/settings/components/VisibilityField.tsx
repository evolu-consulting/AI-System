// CR-196 · N6: «Phạm vi xem hợp đồng» (tenant | org) trong Cài đặt › Công ty. Tự lưu khi đổi; chỉ admin gói (owner) sửa, khớp PUT máy chủ.
// Chỉ một GET khi mục được mở; chưa đọc được ⇒ không hiện mức nào và không cho lưu.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionSelect } from "~/shared/ui/OptionSelect";
import { SettingsGroup, SettingsRow } from "~/shared/ui/settings-layout";
import { fetchVisibility, orgKeys, putVisibility, type VisibilityMode } from "../../org/api";
import { changeMode, visibilityView } from "../lib/visibility";

export function VisibilityField({ owner }: { owner: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: orgKeys.visibility,
    queryFn: ({ signal }) => fetchVisibility(signal),
    retry: false,
  });
  const [saveErr, setSaveErr] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const reload = async () => {
    setVerifying(true);
    try {
      await q.refetch({ throwOnError: true });
    } finally {
      setVerifying(false);
    }
  };
  const save = useMutation({
    mutationFn: (mode: VisibilityMode) => changeMode(mode, putVisibility, reload),
    onSuccess: async (r) => {
      setSaveErr(!r.ok);
      if (!r.ok) return;
      // GET cũ đang chạy không được ghi đè mức mới.
      await qc.cancelQueries({ queryKey: orgKeys.visibility });
      qc.setQueryData(orgKeys.visibility, { mode: r.mode });
    },
  });
  const v = visibilityView(q, owner, verifying);
  return (
    <SettingsGroup>
      <SettingsRow label={t("contracts.org.mode")} hint={t("contracts.org.lead")}>
        <OptionSelect
          aria-label={t("contracts.org.mode")}
          className="w-full md:w-80"
          value={v.mode ?? ""}
          placeholder={v.state === "loading" ? t("contracts.common.loading") : "—"}
          disabled={!v.canEdit || save.isPending}
          onValueChange={(m) => save.mutate(m as VisibilityMode)}
        >
          <option value="tenant">{t("contracts.org.modeTenant")}</option>
          <option value="org">{t("contracts.org.modeOrg")}</option>
        </OptionSelect>
        {v.state === "error" && (
          <p role="alert" className="mt-1 text-caption text-late">
            {t("contracts.org.visLoadFail")}{" "}
            <button type="button" className="tap-target underline" onClick={() => q.refetch()}>
              {t("contracts.common.retry")}
            </button>
          </p>
        )}
        {saveErr && (
          <p role="alert" className="mt-1 text-caption text-late">
            {t("contracts.org.visSaveFail")}
          </p>
        )}
      </SettingsRow>
    </SettingsGroup>
  );
}
