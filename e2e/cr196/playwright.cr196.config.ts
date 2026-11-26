// biome-ignore-all lint/suspicious/noUndeclaredEnvVars: biến e2e/test, không ảnh hưởng cache build
// CR-196 đợt A · hành trình Nhân viên/Chức danh/Nhóm quyền/Cho nghỉ + 5 spec trên stack THẬT của journey-approval (cùng backend/CLI giả/web build, cấu hình công ty dựng bởi
// `_cr196-stack.ts` sau `_ja-stack.ts`) — việc e2e riêng (DB + Redis DB + dịch cổng riêng, xem `test-e2e-par.rules.ts`). Chạy:
//   bun tools/scripts/src/run-playwright.ts e2e/cr196/playwright.cr196.config.ts
//   hoặc evotest: `run-tests.ps1 -Step e2e -Dirty -Filter cr196`.
import { defineConfig } from "@playwright/test";
import base from "../journey-approval/playwright.journey.config";

const SH = Number(process.env.E2E_PORT_SHIFT ?? 0);
const READY = 3447 + SH;
process.env.CR196_READY_PORT = String(READY);

export default defineConfig({
  ...base,
  testDir: "..",
  testMatch: "**/cr196/*.spec.ts", // chuỗi (không mảng) để evotest đếm đúng số spec
  testIgnore: [],
  preserveOutput: "always",
  outputDir: "../../test-results/cr196",
  webServer: [
    ...(Array.isArray(base.webServer) ? base.webServer : []),
    {
      command: "bun e2e/cr196/_cr196-stack.ts",
      cwd: "../..",
      url: `http://localhost:${READY}`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { CR196_READY_PORT: String(READY) },
    },
  ],
});
