// CR-196 A17 · danh sách «Chưa cho nghỉ được»: mỗi nhóm chặn nói vì sao và cách xử lý (BR-NG-1: chưa có gì bị đổi).
import type { OffboardBlockedDetails } from "@ai/contracts/company";
import { useTranslation } from "react-i18next";
import { blockerKeys, groupBlockers, kindKey } from "./staff.lib";

export function OffboardBlocked({ blockers }: { blockers: OffboardBlockedDetails["blockers"] }) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      data-testid="offboard-blocked"
      className="rounded-md border border-danger bg-danger-bg p-3 text-sm"
    >
      <p className="m-0 font-semibold">{t("company.offboard.blockedTitle")}</p>
      <p className="m-0 mt-1">{t("company.offboard.blockedBody")}</p>
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
        {groupBlockers(blockers).map((g) => {
          const k = blockerKeys(g.reason);
          return (
            <li key={`${g.kind}|${g.reason}`} className="flex flex-col gap-0.5">
              <span className="font-medium">
                {t("company.offboard.count", { kind: t(kindKey(g.kind)), count: g.count })}
                {" — "}
                {t(k.why)}
              </span>
              <span className="text-dim">
                {t("company.offboard.todoLabel", { todo: t(k.todo) })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
