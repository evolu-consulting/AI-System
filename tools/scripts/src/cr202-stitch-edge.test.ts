// CR-202 · khối edge Stitch: xác minh chứng chỉ BẬT (ghim CA), không cookie trình duyệt, Authorization chỉ ở /stitch/api/, render từ chối khi thiếu CA/ten.
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { repoRoot } from "./lib/git";

const root = repoRoot();
const read = (p: string) => readFileSync(join(root, p), "utf8");
const CONFS = [
  "deploy/prod-sohoptac2/edge/sohoptac2.conf",
  "deploy/stg-test/edge/sohoptac2-staging.conf",
];
const LIBS = ["deploy/prod-sohoptac2/edge-lib.sh", "deploy/stg-test/lib.sh"];

function locationBlock(conf: string, head: string): string {
  const i = conf.indexOf(head);
  expect(i).toBeGreaterThan(-1);
  return conf.slice(i, conf.indexOf("\n    }", i));
}

describe("CR-202 · edge Stitch (cấu hình)", () => {
  for (const f of CONFS) {
    it(`CR-202 · ${f}: ghim CA, xoá Cookie, Authorization chỉ ở /stitch/api/`, () => {
      const c = read(f);
      expect(c).not.toContain("proxy_ssl_verify off");
      const api = locationBlock(c, "location /stitch/api/ {");
      const ui = locationBlock(c, "location /stitch/ {");
      for (const b of [api, ui]) {
        expect(b).toContain("proxy_ssl_verify on;");
        expect(b).toContain("proxy_ssl_trusted_certificate __STITCH_CA_FILE__;");
        expect(b).toContain("proxy_ssl_name __STITCH_SSL_NAME__;");
        expect(b).toContain("proxy_ssl_server_name on;");
        expect(b).toContain('proxy_set_header Cookie "";');
        expect(b).toContain("proxy_hide_header Set-Cookie;");
      }
      expect(api).not.toContain("Authorization");
      expect(ui).toContain('proxy_set_header Authorization "";');
      expect(ui).toContain("add_header X-Frame-Options DENY always;");
      expect(ui).toContain("add_header X-Content-Type-Options nosniff always;");
    });
  }
  for (const f of LIBS) {
    it(`CR-202 · ${f}: upstream chỉ https, CA và tên bắt buộc`, () => {
      const s = read(f);
      expect(s).toContain("^https://[A-Za-z0-9.-]+");
      expect(s).not.toContain("https?://");
      expect(s).toContain("S2_STITCH_CA_FILE bat buoc");
      expect(s).toContain("S2_STITCH_SSL_NAME bat buoc");
    });
  }
});

const bash = Bun.which("bash");
describe.skipIf(!bash)("CR-202 · edge Stitch (render thật bằng bash)", () => {
  const run = (env: Record<string, string>): { code: number; out: string } => {
    const p = Bun.spawnSync(
      [
        bash as string,
        "-c",
        `cd "${join(root, "deploy/stg-test")}"; . ./lib.sh; sed -e "s/__BASE__/x.test/g" edge/sohoptac2-staging.conf | stitch_filter`,
      ],
      {
        env: {
          ...process.env,
          S2_STITCH_UPSTREAM: "",
          S2_STITCH_CA_FILE: "",
          S2_STITCH_SSL_NAME: "",
          ...env,
        },
      },
    );
    return { code: p.exitCode, out: p.stdout.toString() };
  };
  it("CR-202 · upstream trống ⇒ gỡ khối; thiếu CA hoặc http ⇒ lỗi; đủ ⇒ thay biến", () => {
    expect(run({}).out).not.toContain("/stitch/");
    const ok = {
      S2_STITCH_UPSTREAM: "https://10.0.0.1:8443",
      S2_STITCH_CA_FILE: "/etc/ca/s.pem",
      S2_STITCH_SSL_NAME: "stitch.internal",
    };
    expect(run({ ...ok, S2_STITCH_CA_FILE: "" }).code).not.toBe(0);
    expect(run({ ...ok, S2_STITCH_SSL_NAME: "" }).code).not.toBe(0);
    expect(run({ ...ok, S2_STITCH_UPSTREAM: "http://10.0.0.1:8443" }).code).not.toBe(0);
    const r = run(ok);
    expect(r.code).toBe(0);
    expect(r.out).toContain("set $stitch_upstream https://10.0.0.1:8443;");
    expect(r.out).not.toContain("__STITCH_");
  });
});
