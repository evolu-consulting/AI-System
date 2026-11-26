// CR-196 A13 · /contracts/org đã chuyển vào CÔNG TY › Nhân viên & sơ đồ (tab Sơ đồ tổ chức).
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/contracts/org")({
  beforeLoad: () => {
    throw redirect({ to: "/company/staff", search: { tab: "chart" }, replace: true });
  },
});
