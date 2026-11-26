// V2-O · /settings: Cài đặt mở bằng hộp thoại từ avatar; trang này chỉ còn là đường vào Thành viên & phòng ban — chuyển hướng.
// CR-110 (COM-FR-41/42) · `/settings?sec=<co|rep|biz|scout|flow|feed>` ⇒ mở hộp thoại Cài đặt thẳng ở mục đó (khoá lạ ⇒ mục mặc định) rồi về Tổng quan;
// `sec` đi qua `/sso#code=…&next=/settings?sec=…` nguyên vẹn (`safeNext`). Quyền: hộp thoại tự xử (không phải chủ sở hữu ⇒ chỉ xem).
import { createFileRoute, redirect } from "@tanstack/react-router";
import { openSettings } from "~/features/settings/lib/bus";
import { navFromKey } from "~/features/settings/lib/section-key";

export const Route = createFileRoute("/_authed/contracts/settings/")({
  validateSearch: (search: Record<string, unknown>): { sec?: string } => ({
    sec: typeof search.sec === "string" && search.sec !== "" ? search.sec : undefined,
  }),
  beforeLoad: ({ search }) => {
    const sec = navFromKey(search.sec);
    if (sec) {
      openSettings(sec);
      throw redirect({ to: "/contracts", replace: true });
    }
    throw redirect({ to: "/company/staff", search: { tab: "chart" }, replace: true }); // CR-196: CÔNG TY › Nhân viên & sơ đồ, tab Sơ đồ trước
  },
});
