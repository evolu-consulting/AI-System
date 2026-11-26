// CR-196 A9 · chỉ cho test int: fixture cũ tạo tenant_admin bằng SQL thẳng không có nhóm quyền ⇒ gác khu vực 403. Gán «Quản lý».
import type postgres from "postgres";

export async function grantManagerRoles(owner: postgres.Sql): Promise<void> {
  await owner`select admin.seed_company_roles(id) from admin.tenants`;
  await owner`update admin.users u set company_role_id = cr.id
    from admin.company_roles cr
    where cr.tenant_id = u.tenant_id and cr.key = 'manager' and u.role = 'tenant_admin'
      and u.kind = 'internal' and u.company_role_id is null`;
}
