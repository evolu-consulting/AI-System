// CR-196 A13 · route /company/roles — «Nhóm quyền».
import { createFileRoute } from "@tanstack/react-router";
import { RolesPage } from "~/features/company/roles/RolesPage";

export const Route = createFileRoute("/_authed/company/roles")({
  component: RolesPage,
});
