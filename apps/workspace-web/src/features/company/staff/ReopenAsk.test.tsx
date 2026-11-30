// CR-196 N12 · lời hỏi «Mở lại tài khoản»: có nút khi có Phân quyền: Quản trị, chỉ câu nhắc khi không.
import { beforeAll, describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { i18n, initI18n } from "~/app/i18n";
import { ReopenAsk } from "./ReopenAsk";

beforeAll(async () => {
  await initI18n();
  await i18n.changeLanguage("vi");
});
const html = (canPerm: boolean) =>
  renderToStaticMarkup(<ReopenAsk canPerm={canPerm} busy={false} onReopen={() => {}} />);

describe("ReopenAsk", () => {
  test("canPerm true thì có lời hỏi và nút Mở lại tài khoản", () => {
    const out = html(true);
    expect(out).toContain("Mở lại tài khoản cũ?");
    expect(out).toContain("Mở lại tài khoản</button>");
    expect(out).toContain('role="alert"');
  });
  test("canPerm false thì chỉ có câu nhắc, không có nút", () => {
    const out = html(false);
    expect(out).toContain("Nhờ quản trị công ty mở lại tài khoản");
    expect(out).not.toContain("<button");
  });
});
