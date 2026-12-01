// CR-197 mục 7 · trạng thái lỗi của hộp Thêm nhân viên: lỗi dưới từng ô + khối alert chung. Mỗi lần báo lỗi:
// có lỗi ở ô ⇒ focus ô sai đầu tiên; chỉ có lỗi chung ⇒ khối alert tự cuộn vào vùng nhìn thấy (kể cả khi cùng một câu báo lại).
import { useCallback, useEffect, useRef, useState } from "react";

export type FormErrs = Partial<Record<string, string>>;

export function useFormErrs(order: readonly (readonly [string, string])[]) {
  const [errs, setErrs] = useState<FormErrs>({});
  const [alert, setAlert] = useState<{ text: string; n: number } | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const seq = useRef(0);
  const clearAll = useCallback(() => {
    setErrs({});
    setAlert(null);
  }, []);
  const clearErr = useCallback((...k: string[]) => {
    setErrs((e) =>
      k.some((x) => e[x])
        ? Object.fromEntries(Object.entries(e).filter(([x]) => !k.includes(x)))
        : e,
    );
  }, []);
  const fail = useCallback((e: FormErrs, text: string | null = null) => {
    setErrs(e);
    seq.current += 1;
    setAlert(text ? { text, n: seq.current } : null);
    if (Object.keys(e).length > 0) setFocusTick((n) => n + 1);
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ chạy khi focusTick đổi
  useEffect(() => {
    if (focusTick === 0) return;
    const hit = order.find(([k]) => errs[k]);
    if (hit) document.getElementById(hit[1])?.focus();
  }, [focusTick]);
  return { errs, alert, fail, clearErr, clearAll };
}

/** Khối alert chung: cuộn vào vùng nhìn thấy mỗi lần `n` đổi (không cướp focus của ô sai). */
export function FormAlert(p: { text: string; n: number }) {
  const ref = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: n đổi = lần báo lỗi mới, kể cả cùng câu
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [p.n]);
  return (
    <div
      ref={ref}
      role="alert"
      data-testid="add-staff-alert"
      className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {p.text}
    </div>
  );
}
