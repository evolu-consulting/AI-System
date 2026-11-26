-- CR-196 A9 (M5): người nội bộ mới của công ty thường mà chưa có nhóm quyền ⇒ tự gán «Quản lý» (role=tenant_admin) hoặc «Nhân viên».
-- Mọi đường ghi (test-kit, seed, fixture cũ) đều không tạo được người thiếu nhóm (V2 = 0). Platform_admin và người ngoài giữ nguyên.
CREATE OR REPLACE FUNCTION admin.users_derive_role() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
DECLARE v text;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.company_role_id IS NULL AND NEW.role <> 'platform_admin' AND NEW.kind = 'internal'
     AND NOT EXISTS (SELECT 1 FROM admin.tenants t WHERE t.id = NEW.tenant_id AND t.key = 'platform') THEN
    PERFORM admin.seed_company_roles(NEW.tenant_id);
    SELECT cr.id INTO NEW.company_role_id FROM admin.company_roles cr
      WHERE cr.tenant_id = NEW.tenant_id AND cr.key = CASE WHEN NEW.role = 'tenant_admin' THEN 'manager' ELSE 'staff' END;
  END IF;
  IF NEW.company_role_id IS NOT NULL AND NEW.role <> 'platform_admin' AND NEW.kind = 'internal' THEN
    SELECT cr.perm_level INTO v FROM admin.company_roles cr
      WHERE cr.tenant_id = NEW.tenant_id AND cr.id = NEW.company_role_id FOR SHARE;
    NEW.role := CASE WHEN v = 'admin' THEN 'tenant_admin' ELSE 'member' END;
  END IF;
  RETURN NEW;
END $$;
