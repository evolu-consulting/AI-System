// CR-196 A18 · tập con của việc contracts-web (cùng build, cổng, backend giả): chỉ các spec chạm nhãn/tuyến CÔNG TY mới.
// Chạy: `run-tests.ps1 -Step e2e -Filter contracts-web-cr196` (việc cả contracts-web > 60 spec bị evotest chặn khi không có -Wave).
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testMatch: "**/{legacy-routes,mobile-rules,cr189-avatar-list,cr193-uat-visual,scenes}.cw.ts",
  outputDir: "../../test-results/contracts-web-cr196",
});
