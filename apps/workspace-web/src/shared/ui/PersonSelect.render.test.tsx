// CR-197 · PersonSelect: render tĩnh của nút mở (danh sách nằm trong portal nên chỉ có khi mở trong trình duyệt).
import { describe, expect, test } from "bun:test";
import { PersonSelect, type PersonSelectProps } from "@ai/web-kit/ui/kit/person-select";
import { renderToString } from "react-dom/server";

const base: PersonSelectProps = {
  id: "st-manager",
  testId: "pick",
  ariaLabel: "Cấp quản lý",
  ariaDescribedBy: "st-manager-err",
  ariaInvalid: true,
  open: false,
  onOpenChange: () => {},
  value: "",
  placeholder: "Chưa có",
  clearLabel: "Chưa có",
  options: [],
  loading: false,
  error: false,
  stale: false,
  hasMore: false,
  loadingMore: false,
  query: "",
  onQueryChange: () => {},
  onSelect: () => {},
  onLoadMore: () => {},
  onRetry: () => {},
  labels: {
    search: "Tìm theo tên",
    empty: "Không có kết quả",
    loading: "Đang tải…",
    loadingMore: "Đang tải…",
    more: "Xem thêm",
    error: "Không tải được danh sách",
    retry: "Thử lại",
  },
};

describe("PersonSelect · nút mở", () => {
  test("là combobox, id và mô tả lỗi nằm trên đúng nút (Field gắn nhãn/lỗi vào đây)", () => {
    const html = renderToString(<PersonSelect {...base} />);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('id="st-manager"');
    expect(html).toContain('aria-describedby="st-manager-err"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-label="Cấp quản lý"');
    expect(html).toContain('data-testid="pick"');
  });
  test("chưa chọn: chữ gợi ý màu nhạt, không có avatar", () => {
    const html = renderToString(<PersonSelect {...base} />);
    expect(html).toContain("text-placeholder");
    expect(html).not.toContain("<img");
  });
  test("đã chọn: hiện tên, chữ không còn màu gợi ý", () => {
    const html = renderToString(
      <PersonSelect {...base} value="u1" selected={{ id: "u1", name: "Bình" }} />,
    );
    expect(html).toContain("Bình");
    expect(html).not.toContain("text-placeholder");
  });
  test("fill: nút đầy hàng; không fill: vừa nội dung", () => {
    expect(renderToString(<PersonSelect {...base} fill />)).toContain("w-full");
    expect(renderToString(<PersonSelect {...base} />)).toContain("w-auto");
  });
});
