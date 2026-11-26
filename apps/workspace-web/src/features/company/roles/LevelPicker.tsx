// CR-196 A16 · mỗi khu vực một hàng nút chọn mức + một câu nói mức đang chọn cho làm gì. Mức Hợp đồng vượt trần Evolu bị khoá.
import type { AreaLevels, ContractsLevel } from "@ai/contracts/company";
import { cn } from "@ai/web-kit/ui/kit/cn";
import { ToggleGroup, ToggleGroupItem } from "@ai/web-kit/ui/kit/toggle-group";
import { useTranslation } from "react-i18next";
import {
  AREA_ORDER,
  type AreaKey,
  LEVELS_OF,
  levelDisabled,
  levelHelpKey,
  levelLabelKey,
} from "./roles-logic";

export function LevelPicker(p: {
  value: AreaLevels;
  onChange: (v: AreaLevels) => void;
  ceiling: ContractsLevel;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      {AREA_ORDER.map((area: AreaKey) => (
        <fieldset key={area} className="flex min-w-0 flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{t(`company.levels.area.${area}`)}</legend>
          <ToggleGroup
            type="single"
            value={p.value[area]}
            disabled={p.disabled}
            onValueChange={(v) => v && p.onChange({ ...p.value, [area]: v })}
            className="flex flex-wrap justify-start gap-2 border-0"
          >
            {LEVELS_OF[area].map((lv) => {
              const off = levelDisabled(area, lv, p.ceiling);
              return (
                <ToggleGroupItem
                  key={lv}
                  value={lv}
                  disabled={off}
                  title={off ? t("company.roles.aboveCeiling") : undefined}
                  aria-label={t(levelLabelKey(area, lv))}
                  className={cn(
                    "min-h-11 rounded-md border sm:min-h-9",
                    off && "opacity-50",
                    // Chỉ xem: nút bị khoá nhưng vẫn đọc rõ (không mờ như nút hỏng).
                    p.disabled && !off && "disabled:text-foreground disabled:opacity-100",
                  )}
                >
                  {t(levelLabelKey(area, lv))}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          <p className="text-xs text-muted-foreground" data-testid={`level-help-${area}`}>
            {t(levelHelpKey(area, p.value[area]))}
            {area === "contracts" && p.ceiling !== "admin" && (
              <span className="ml-1">· {t("company.roles.aboveCeiling")}</span>
            )}
          </p>
        </fieldset>
      ))}
    </div>
  );
}
