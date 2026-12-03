// CR-196 · lát (11) · phần «Tệp đính kèm» của hộp «Giao việc»: chọn tệp ⇒ kiểm ngay (≤ 5, ≤ 20 MB) ⇒ tải lên ngay; bỏ được từng tệp; tệp lỗi nói rõ để chọn lại.
import { Button } from "@ai/web-kit/ui/kit/button";
import { Paperclip, X } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { uploadWorkFile } from "../api";
import { fileProblem } from "../lib/work-view";

export type Picked = { key: string; name: string; id?: string; busy?: boolean; failed?: boolean };

export function AssignFiles(p: { files: Picked[]; onChange: (f: Picked[]) => void }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const pick = async (list: FileList | null) => {
    const add = [...(list ?? [])];
    if (input.current) input.current.value = "";
    if (add.length === 0) return;
    const bad = fileProblem(p.files.length, add);
    if (bad) return setProblem(t(`contracts.workItems.err.${bad.key}`, { name: bad.name }));
    setProblem(null);
    const rows = add.map((f) => ({
      key: `${Date.now()}-${f.name}-${f.size}`,
      name: f.name,
      busy: true,
    }));
    let cur: Picked[] = [...p.files, ...rows];
    p.onChange(cur);
    await Promise.all(
      add.map(async (f, i) => {
        const key = (rows[i] as Picked).key;
        try {
          const up = await uploadWorkFile(f);
          cur = cur.map((x) => (x.key === key ? { ...x, id: up.id, busy: false } : x));
        } catch {
          cur = cur.map((x) => (x.key === key ? { ...x, busy: false, failed: true } : x));
          setProblem(t("contracts.workItems.err.upload", { name: f.name }));
        }
        p.onChange(cur);
      }),
    );
  };
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{t("contracts.workItems.dialog.files")}</span>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {p.files.map((f) => (
          <li key={f.key} className="flex items-center gap-2 text-sm">
            <Paperclip className="size-4 shrink-0 text-dim" aria-hidden="true" />
            <span className={`min-w-0 flex-1 truncate ${f.failed ? "text-late" : ""}`}>
              {f.name}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("contracts.workItems.dialog.removeFile", { name: f.name })}
              onClick={() => p.onChange(p.files.filter((x) => x.key !== f.key))}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="quiet" size="sm" onClick={() => input.current?.click()}>
          {t("contracts.workItems.dialog.addFile")}
        </Button>
        <span className="text-xs text-dim">{t("contracts.workItems.dialog.fileHint")}</span>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label={t("contracts.workItems.dialog.files")}
        onChange={(e) => void pick(e.target.files)}
      />
      {problem && (
        <p role="alert" className="m-0 text-sm text-late">
          {problem}
        </p>
      )}
    </div>
  );
}
