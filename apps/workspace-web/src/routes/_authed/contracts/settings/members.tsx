// CR-196 A13 · /contracts/settings/members đã chuyển vào CÔNG TY › Nhân viên & sơ đồ (tab Nhân viên).
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/contracts/settings/members")({
  beforeLoad: () => {
    throw redirect({ to: "/company/staff", search: { tab: "members" }, replace: true });
  },
});
