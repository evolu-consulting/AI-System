// PK-FR-10 · TF1 · khởi tạo i18next cho contracts-web: chuỗi `contracts.*` nạp động; `ai.locale` đã lưu, không có thì en (CR-052).
import { loadCompanyLocale } from "@ai/i18n/company-locales";
import { loadContractsLocale } from "@ai/i18n/contracts-locales";
import { type Locale, SUPPORTED_LOCALES } from "@ai/i18n/locales";
import { loadProcessLocale } from "@ai/i18n/process-locales";
import { LOCALE_KEY } from "@ai/web-kit/prefs/prefs";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";

export const LOCALE_STORAGE_KEY = LOCALE_KEY;

/** GAP-E #33: sản phẩm tiếng Việt - lần đầu vào (chưa lưu `ai.locale`) hiển thị tiếng Việt. */
export const DEFAULT_CONTRACTS_LOCALE: Locale = "vi";

const isSupported = (v: string | null | undefined): v is Locale =>
  SUPPORTED_LOCALES.some((l) => l === v);

/** `ai.locale` đã lưu → `en`; storage bị chặn (ném lỗi) coi như chưa lưu. */
export function resolveInitialLocale(read: (key: string) => string | null): Locale {
  try {
    const saved = read(LOCALE_STORAGE_KEY);
    if (isSupported(saved)) return saved;
  } catch {
    // storage bị chặn
  }
  return DEFAULT_CONTRACTS_LOCALE;
}

const readLocal = (key: string): string | null =>
  typeof localStorage === "undefined" ? null : localStorage.getItem(key);

i18next.on("languageChanged", (lng) => {
  if (typeof document !== "undefined") document.documentElement.lang = lng;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(LOCALE_STORAGE_KEY, lng);
  } catch {
    // storage bị chặn
  }
});

const lazyBackend = {
  type: "backend" as const,
  init() {},
  read(lng: string, _ns: string, cb: (err: unknown, data?: Record<string, unknown>) => void) {
    if (!isSupported(lng)) return cb(null, {});
    // CR-125 · «Tạo yêu cầu»: câu lỗi `START_*` là khoá DUY NHẤT `process.run.startError.*` (phần `run` của chuỗi quy trình), không chép sang contracts.
    // CR-196: nhãn menu CÔNG TY (`company.*`) nằm trong khung chung ⇒ nạp cùng gói contracts (gốc riêng, không trùng khoá).
    Promise.all([
      loadContractsLocale(lng),
      loadProcessLocale(lng, ["run"]),
      loadCompanyLocale(lng),
    ]).then(
      ([c, p, co]) => cb(null, { ...c, ...p, ...co }),
      (e) => cb(e),
    );
  },
};

/** Khởi tạo i18n; promise xong khi bản dịch đang dùng (và `vi` dự phòng) đã nạp. */
export const initI18n = (): Promise<unknown> =>
  i18next
    .use(lazyBackend)
    .use(initReactI18next)
    .init({
      partialBundledLanguages: true,
      lng: resolveInitialLocale(readLocal),
      fallbackLng: DEFAULT_CONTRACTS_LOCALE,
      supportedLngs: [...SUPPORTED_LOCALES],
      interpolation: { escapeValue: false },
    });

export const i18n = i18next;
