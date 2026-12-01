// CR-199 · hạ tầng test: i18n thật (vi) theo đúng `initI18n` của `main.tsx`, để test không phụ thuộc file khác đã khởi tạo hay chưa.
// Dùng: `import "~/app/i18n-test"` (đứng TRƯỚC import module cần i18n lúc nạp) và `beforeAll(viReady)` ở file cần chữ thật.
// Phần đồng bộ của `init()` gắn `addResourceBundle`… ngay khi nạp; bản dịch nạp tiếp bất đồng bộ nên `viReady` phải được chờ.
import { i18n, initI18n } from "./i18n";

const ready = initI18n();

/** Chờ bản dịch nạp xong rồi ép `vi` (file khác có thể để lại `en`/`cimode`). */
export const viReady = async (): Promise<void> => {
  await ready;
  await i18n.changeLanguage("vi");
};
