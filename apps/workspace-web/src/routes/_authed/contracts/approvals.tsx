// CR-121 C-7 · route /contracts/approvals — "Chờ tôi duyệt" (HĐ có bước duyệt đang chờ người xem).
// CR-196 lát 12 · `?task=<id>` mở chi tiết việc (link chuông «Việc» + bấm dòng); chốt đường dẫn này, không tách route riêng.
import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsInboxPage } from "~/features/overview/pages/ApprovalsInboxPage";

export const Route = createFileRoute("/_authed/contracts/approvals")({
  validateSearch: (s: Record<string, unknown>): { task?: string } =>
    typeof s.task === "string" && s.task ? { task: s.task } : {},
  component: ApprovalsInboxPage,
});
