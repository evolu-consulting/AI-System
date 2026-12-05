// CR-197 mục 3/4/5/8 · render + kiểm mã nguồn: nút icon chức danh có tên đọc được, không còn dòng mức quyền, khung bảng, chip.
import { beforeAll, describe, expect, test } from "bun:test";
import type { JobTitle } from "@ai/contracts/company";
import { renderToStaticMarkup } from "react-dom/server";
import { i18n, initI18n } from "~/app/i18n";
import { TitleActions } from "../titles/TitleRows";
import { StaffChips } from "./StaffFilters";

beforeAll(async () => {
  await initI18n();
  await i18n.changeLanguage("vi");
});
const x: JobTitle = {
  id: "t1",
  name: "Kế toán trưởng",
  suggested_role_id: null,
  holder_count: 0,
  version: 1,
};
const noop = () => {};
const src = (f: string) => Bun.file(`${import.meta.dir}/${f}`).text();

describe("Chức danh: nút Sửa/Xoá chỉ icon", () => {
  // Render TRONG test (sau beforeAll nạp i18n), không ở thân describe: chạy riêng file vẫn có chữ tiếng Việt.
  const render = () =>
    renderToStaticMarkup(
      <TitleActions
        x={x}
        p={{ items: [x], roles: null, canEdit: true, onEdit: noop, onDelete: noop }}
      />,
    );
  test("aria-label gồm hành động và tên chức danh, không có chữ hiển thị", () => {
    const out = render();
    expect(out).toContain('aria-label="Sửa Kế toán trưởng"');
    expect(out).toContain('aria-label="Xoá Kế toán trưởng"');
    expect(out).not.toMatch(/<\/svg>\s*(Sửa|Xoá)\s*<\/button>/);
    expect(out).toContain('data-size="icon"');
  });
  test("Xoá dùng màu cảnh báo của kit", () => {
    const out = render();
    expect(out).toMatch(/data-variant="danger"[^>]*aria-label="Xoá/);
  });
  test("không quyền sửa thì không có nút", () => {
    const none = renderToStaticMarkup(
      <TitleActions
        x={x}
        p={{ items: [x], roles: null, canEdit: false, onEdit: noop, onDelete: noop }}
      />,
    );
    expect(none).toBe("");
  });
});

describe("Bảng nhân viên", () => {
  test("không còn dòng mức quyền (mã nguồn và khoá i18n)", async () => {
    expect(await src("StaffCells.tsx")).not.toContain("levelsLine");
    for (const l of ["vi", "en"]) {
      const j = await Bun.file(
        `${import.meta.dir}/../../../../../../packages/i18n/locales/company/${l}.json`,
      ).text();
      expect(j).not.toContain("levelsLine");
      expect(j).toContain('"levels"'); // màn Nhóm quyền vẫn dùng
    }
  });
  test("một vùng cuộn có tiêu đề dính, nhãn và tabIndex", async () => {
    const panel = await src("StaffPanel.tsx");
    expect(panel).toContain("overflow-auto");
    expect(panel).not.toMatch(/min-h-/); // ít dòng, trống, lỗi: khung vừa nội dung, không thừa khoảng trắng
    expect(panel).not.toMatch(/key=\{p\.resetKey\}/); // dựng lại bảng làm mất hộp xác nhận đang mở (lỗi đã gặp ở e2e)
    expect(panel).toContain('role: "region"');
    expect(panel).toContain("tabIndex: 0");
    const list = await src("StaffList.tsx");
    expect(list).toContain("sticky top-0");
    expect(list).toContain("bg-panel");
    expect(list).not.toContain("align-top");
  });
  test("chip giữ fieldset và aria-pressed", () => {
    const out = renderToStaticMarkup(
      <StaffChips chip="active" setChip={noop} counts={undefined} />,
    );
    expect(out).toContain("<fieldset");
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('aria-pressed="false"');
  });
});

describe("Hộp Thêm/Sửa chức danh", () => {
  test("form bọc Header/Body/Footer vẫn giữ flex gap của hộp", async () => {
    const dlg = await src("../titles/TitleDialog.tsx");
    expect(dlg).toMatch(/<form\s+className="flex min-h-0 flex-1 flex-col gap-4"/);
  });
});

describe("CR-201 · ô Trạng thái chỉ biểu tượng", () => {
  const cases = [
    ["active", "Đang làm", "text-success"],
    ["locked", "Chưa đăng nhập", "text-warning"],
    ["left", "Đã nghỉ", "text-muted-foreground"],
  ] as const;
  for (const [status, label, tone] of cases) {
    test(`${status}: nhãn truy cập «${label}», không chữ thấy được, có màu`, async () => {
      const { StatusCell } = await import("./StaffCells");
      const out = renderToStaticMarkup(
        <StatusCell r={{ status } as Parameters<typeof StatusCell>[0]["r"]} />,
      );
      expect(out).toContain(`aria-label="${label}"`);
      expect(out).toContain(`title="${label}"`);
      expect(out).toContain(tone);
      expect(out).not.toMatch(new RegExp(`>s*${label}s*<`));
    });
  }
});
