// CR-202 · catalog mặc định có Stitch (app ngoài) + URL khởi tạo từ APP_URL_STITCH; X-App `stitch` được nhận.
import { describe, expect, it } from "bun:test";
import { WEB_APPS } from "@ai/contracts/auth";
import { DEFAULT_APPS, seedUrlsFromEnv } from "./app-catalog.seed";

describe("CR-202 · Stitch trong catalog mặc định", () => {
  it("CR-202 · hàng stitch: SSO bật, đối tượng all, đòi feature riêng stitch-app, đứng sau Cộng đồng", () => {
    const row = DEFAULT_APPS.find((a) => a.key === "stitch");
    expect(row).toMatchObject({
      name: { vi: "Stitch – Kế toán", en: "Stitch – Accounting" },
      audience: "all",
      requiredFeature: "stitch-app",
      sso: true,
    });
    const community = DEFAULT_APPS.find((a) => a.key === "community");
    expect(row?.sortOrder).toBeGreaterThan(community?.sortOrder ?? 0);
  });

  it("CR-202 · APP_URL_STITCH ⇒ URL khởi tạo bỏ dấu / cuối, vắng hoặc rỗng ⇒ không điền", () => {
    expect(seedUrlsFromEnv({ APP_URL_STITCH: "https://app.example.com/stitch/" }).stitch).toBe(
      "https://app.example.com/stitch",
    );
    expect("stitch" in seedUrlsFromEnv({ APP_URL_STITCH: " " })).toBe(false);
    expect("stitch" in seedUrlsFromEnv({})).toBe(false);
  });

  it("mọi app có SSO trong catalog mặc định thuộc WEB_APPS (không thì xin mã SSO bị 400)", () => {
    for (const a of DEFAULT_APPS.filter((x) => x.sso)) expect(WEB_APPS).toContain(a.key as never);
  });
});
