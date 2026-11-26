-- CR-196 A1 · BR-NQ-*: Nhóm quyền công ty (4 khu vực) = bảng `admin.company_roles` + `users.company_role_id` (một nhóm/người).
-- Chỉ schema, KHÔNG dữ liệu (backfill là 0042). tenant_admin được TÍNH RA bằng trigger (Q4): tenant_admin <=> perm_level = 'admin',
-- ngược lại 'member'; bỏ qua platform_admin và người ngoài (kind = 'external'). Trigger theo tập, không lặp từng hàng.
ALTER TABLE admin.app_roles ADD CONSTRAINT app_roles_tenant_id_uq UNIQUE (tenant_id, id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS admin.company_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  key text NOT NULL,
  name jsonb NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  contracts_level text NOT NULL DEFAULT 'none',
  contracts_role_id uuid,
  staff_level text NOT NULL DEFAULT 'view',
  perm_level text NOT NULL DEFAULT 'none',
  task_level text NOT NULL DEFAULT 'own',
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT company_roles_tenant_fk FOREIGN KEY (tenant_id) REFERENCES admin.tenants (id) ON DELETE CASCADE,
  CONSTRAINT company_roles_tenant_id_uq UNIQUE (tenant_id, id),
  CONSTRAINT company_roles_tenant_key_uq UNIQUE (tenant_id, key),
  CONSTRAINT company_roles_contracts_role_fk FOREIGN KEY (tenant_id, contracts_role_id)
    REFERENCES admin.app_roles (tenant_id, id) ON DELETE RESTRICT,
  CONSTRAINT company_roles_key_check CHECK (key ~ '^[a-z][a-z0-9-]{1,31}$'),
  CONSTRAINT company_roles_name_check CHECK (jsonb_typeof(name) = 'object' AND name ? 'vi'),
  CONSTRAINT company_roles_contracts_level_check CHECK (contracts_level IN ('none', 'read', 'write', 'admin')),
  CONSTRAINT company_roles_staff_level_check CHECK (staff_level IN ('view', 'admin')),
  CONSTRAINT company_roles_perm_level_check CHECK (perm_level IN ('none', 'admin')),
  CONSTRAINT company_roles_task_level_check CHECK (task_level IN ('own', 'assign', 'all')),
  CONSTRAINT company_roles_version_check CHECK (version >= 1),
  CONSTRAINT company_roles_default_key_check CHECK (NOT is_default OR key IN ('manager', 'staff', 'viewer'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS company_roles_tenant_name_uq ON admin.company_roles (tenant_id, lower(name ->> 'vi'));
--> statement-breakpoint
ALTER TABLE admin.company_roles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY company_roles_admin_rw ON admin.company_roles FOR ALL TO admin_rw
  USING (current_setting('app.scope', true) = 'platform'
         OR (current_setting('app.scope', true) = 'tenant'
             AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid))
  WITH CHECK (current_setting('app.scope', true) = 'platform'
         OR (current_setting('app.scope', true) = 'tenant'
             AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid));
--> statement-breakpoint
CREATE POLICY company_roles_hub_ro ON admin.company_roles FOR SELECT TO hub_ro USING (true);
--> statement-breakpoint
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON admin.company_roles FROM hub_ro;
--> statement-breakpoint
REVOKE TRUNCATE ON admin.company_roles FROM admin_rw;
--> statement-breakpoint
ALTER TABLE admin.users ADD COLUMN IF NOT EXISTS company_role_id uuid;
--> statement-breakpoint
ALTER TABLE admin.users ADD CONSTRAINT users_company_role_fk FOREIGN KEY (tenant_id, company_role_id)
  REFERENCES admin.company_roles (tenant_id, id) ON DELETE RESTRICT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS users_company_role_idx ON admin.users (tenant_id, company_role_id) WHERE company_role_id IS NOT NULL;
--> statement-breakpoint
GRANT SELECT (company_role_id) ON admin.users TO hub_ro;
--> statement-breakpoint
-- Trigger 1: gán/đổi nhóm (hoặc ghi thẳng role) ⇒ đặt role theo perm_level của nhóm (Q4). Bỏ qua platform_admin và người ngoài.
-- Khoá: đọc perm_level bằng FOR SHARE (FK chỉ giữ KEY SHARE) ⇒ UPDATE perm_level đồng thời phải chờ; thứ tự khoá luôn
-- company_roles → users (trigger 2 cũng vậy) nên không có vòng chờ. company_role_id = NULL ⇒ role giữ nguyên (chỉ hàng cũ trước backfill).
CREATE OR REPLACE FUNCTION admin.users_derive_role() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
DECLARE v text;
BEGIN
  IF NEW.company_role_id IS NOT NULL AND NEW.role <> 'platform_admin' AND NEW.kind = 'internal' THEN
    SELECT cr.perm_level INTO v FROM admin.company_roles cr
      WHERE cr.tenant_id = NEW.tenant_id AND cr.id = NEW.company_role_id FOR SHARE;
    NEW.role := CASE WHEN v = 'admin' THEN 'tenant_admin' ELSE 'member' END;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER users_derive_role BEFORE INSERT OR UPDATE OF company_role_id, role ON admin.users
  FOR EACH ROW EXECUTE FUNCTION admin.users_derive_role();
--> statement-breakpoint
-- Trigger 2: đổi perm_level của nhóm ⇒ thành viên theo (một câu UPDATE theo tập, dùng users_company_role_idx).
CREATE OR REPLACE FUNCTION admin.company_roles_follow_perm() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  UPDATE admin.users u
     SET role = CASE WHEN NEW.perm_level = 'admin' THEN 'tenant_admin' ELSE 'member' END
   WHERE u.tenant_id = NEW.tenant_id AND u.company_role_id = NEW.id
     AND u.role <> 'platform_admin' AND u.kind = 'internal'
     AND u.role IS DISTINCT FROM (CASE WHEN NEW.perm_level = 'admin' THEN 'tenant_admin' ELSE 'member' END);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER company_roles_follow_perm AFTER UPDATE OF perm_level ON admin.company_roles
  FOR EACH ROW WHEN (OLD.perm_level IS DISTINCT FROM NEW.perm_level)
  EXECUTE FUNCTION admin.company_roles_follow_perm();
--> statement-breakpoint
-- Mức 4 khu vực của một người (hub đọc cùng nguồn). Không có nhóm ⇒ 0 hàng.
CREATE OR REPLACE FUNCTION admin.user_area_levels(p_tenant uuid, p_user uuid)
  RETURNS TABLE (contracts text, staff text, perm text, task text)
  LANGUAGE sql STABLE SET search_path = pg_catalog, pg_temp AS $$
  SELECT cr.contracts_level, cr.staff_level, cr.perm_level, cr.task_level
  FROM admin.users u
  JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
  WHERE u.tenant_id = p_tenant AND u.id = p_user
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION admin.user_area_levels(uuid, uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION admin.user_area_levels(uuid, uuid) TO admin_rw, hub_ro;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hub_rw') THEN
    GRANT EXECUTE ON FUNCTION admin.user_area_levels(uuid, uuid) TO hub_rw;
  END IF;
END $$;
--> statement-breakpoint
-- 3 nhóm mặc định, idempotent; contracts_role_id NULL (A4 nối).
CREATE OR REPLACE FUNCTION admin.seed_company_roles(p_tenant uuid) RETURNS integer
  LANGUAGE sql VOLATILE SET search_path = pg_catalog, pg_temp AS $$
  WITH ins AS (
    INSERT INTO admin.company_roles
      (tenant_id, key, name, is_default, contracts_level, staff_level, perm_level, task_level)
    SELECT p_tenant, v.key, v.name, true, v.c, v.s, v.p, v.t
    FROM (VALUES
      ('manager', '{"vi":"Quản lý","en":"Manager"}'::jsonb, 'admin', 'admin', 'admin', 'all'),
      ('staff', '{"vi":"Nhân viên","en":"Staff"}'::jsonb, 'write', 'view', 'none', 'assign'),
      ('viewer', '{"vi":"Chỉ xem","en":"Viewer"}'::jsonb, 'read', 'view', 'none', 'own')
    ) AS v(key, name, c, s, p, t)
    ON CONFLICT (tenant_id, key) DO NOTHING
    RETURNING 1
  )
  SELECT count(*)::int FROM ins
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION admin.seed_company_roles(uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION admin.seed_company_roles(uuid) TO admin_rw;
