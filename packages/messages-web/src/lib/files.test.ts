// CR-132 · W3 · luật thuần tệp đính kèm: định dạng/dung lượng, ảnh hay tệp, cỡ hiển thị, chữ số chưa đọc ở tab.
import { describe, expect, it } from "bun:test";
import { ATTACH_MAX_BYTES } from "@ai/contracts/attach";
import { ATTACH_ACCEPT, fileProblem, fileTag, isImageMime, sizeLabel } from "./files";

describe("tệp đính kèm", () => {
  it("nhận PDF/Word/Excel/ảnh; đuôi lạ hoặc không đuôi ⇒ type", () => {
    expect(fileProblem({ name: "hd.PDF", size: 10 })).toBeNull();
    expect(fileProblem({ name: "a.png", size: 10 })).toBeNull();
    expect(fileProblem({ name: "x.exe", size: 10 })).toBe("type");
    expect(fileProblem({ name: "pdf", size: 10 })).toBe("type");
  });
  it("tệp rỗng ⇒ empty; quá 20 MB ⇒ size", () => {
    expect(fileProblem({ name: "a.pdf", size: 0 })).toBe("empty");
    expect(fileProblem({ name: "a.pdf", size: ATTACH_MAX_BYTES })).toBeNull();
    expect(fileProblem({ name: "a.pdf", size: ATTACH_MAX_BYTES + 1 })).toBe("size");
  });
  it("accept liệt kê đuôi; ảnh nhận theo MIME; cỡ hiển thị", () => {
    expect(ATTACH_ACCEPT.split(",")).toContain(".docx");
    expect(isImageMime("image/png")).toBe(true);
    expect(isImageMime("application/pdf")).toBe(false);
    expect(sizeLabel(12)).toBe("12 B");
    expect(sizeLabel(2048)).toBe("2 KB");
    expect(sizeLabel(1_258_291)).toBe("1,2 MB");
  });
});

describe("fileTag (nhãn ngắn theo loại tệp)", () => {
  it("ưu tiên đuôi tên, không phân biệt hoa thường", () => {
    expect(fileTag("application/octet-stream", "Bao-Gia.PDF")).toBe("PDF");
    expect(fileTag("", "a.csv")).toBe("CSV");
  });
  it("DOCX/XLSX/PPTX gọn về DOC/XLS/PPT", () => {
    expect(fileTag("", "a.docx")).toBe("DOC");
    expect(fileTag("", "a.xlsx")).toBe("XLS");
    expect(fileTag("", "a.pptx")).toBe("PPT");
  });
  it("7z và rar giữ nguyên chữ in hoa", () => {
    expect(fileTag("", "a.7z")).toBe("7Z");
    expect(fileTag("", "a.rar")).toBe("RAR");
  });
  it("tên không có đuôi hoặc bắt đầu bằng dấu chấm ⇒ dùng MIME", () => {
    expect(fileTag("application/pdf", "bao-gia")).toBe("PDF");
    expect(fileTag("application/zip", ".gitignore")).toBe("ZIP");
    expect(fileTag("application/pdf", "a.")).toBe("PDF");
  });
  it("đuôi quá dài ⇒ cắt tối đa 4 ký tự bằng MIME hoặc rỗng", () => {
    expect(fileTag("", "a.abcdefgh")).toBe("");
    expect(fileTag("application/pdf", "a.abcdefgh")).toBe("PDF");
    expect(fileTag("", "a.html")).toBe("HTML");
  });
  it("MIME lạ và không đuôi ⇒ chuỗi rỗng", () => {
    expect(fileTag("application/x-weird", "tep")).toBe("");
    expect(fileTag("", "")).toBe("");
  });
});
