-- CR-196 A10 · §1.7 · BR-NG-1/7 · phần admin của «Cho nghỉ việc», gọi TRONG giao dịch của hub-api (hub_rw không ghi bảng admin).
-- SECURITY DEFINER, search_path cố định. Làm đúng các tác dụng của `users.service.lockUser`: active=false (+version, updated_by),
-- thu hồi mọi refresh token (`user_locked`), bump `config_meta`, một hàng `audit_log` (lock/user, summary.offboard=true),
-- `pg_notify('config_changed')` (gửi lúc COMMIT ⇒ huỷ giao dịch thì không báo; Hub nạp lại snapshot ⇒ access token còn hạn bị chặn).
-- Tự kiểm lại người làm: đang làm, nội bộ, cùng công ty, có Nhân viên: Quản trị (qua nhóm quyền) — hoặc platform_admin đang làm.
-- Thứ tự khoá như `lockAreaAdmins`: tenant (FOR NO KEY UPDATE) → users. Sau ghi: còn ≥1 Phân quyền: Quản trị và ≥1 Nhân viên: Quản trị.
-- Lỗi = RAISE với MESSAGE là mã (SQLSTATE P0001): FORBIDDEN · NOT_FOUND · SELF_OFFBOARD · LAST_PERM_ADMIN · LAST_STAFF_ADMIN.
CREATE OR REPLACE FUNCTION admin.offboard_lock(p_tenant uuid, p_user uuid, p_actor uuid) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_ok boolean;
  v_u record;
  v_v integer;
  v_perm integer;
  v_staff integer;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM admin.users a
    LEFT JOIN admin.company_roles cr ON cr.tenant_id = a.tenant_id AND cr.id = a.company_role_id
    WHERE a.id = p_actor AND a.active AND NOT a.locked_by_tenant
      AND (a.role = 'platform_admin'
        OR (a.tenant_id = p_tenant AND a.kind = 'internal' AND cr.staff_level = 'admin'))) INTO v_ok;
  IF NOT v_ok THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF p_user = p_actor THEN RAISE EXCEPTION 'SELF_OFFBOARD'; END IF;

  PERFORM 1 FROM admin.tenants t WHERE t.id = p_tenant FOR NO KEY UPDATE;
  SELECT u.id, u.username, u.active, u.version INTO v_u FROM admin.users u
    WHERE u.tenant_id = p_tenant AND u.id = p_user AND u.kind = 'internal' AND u.role <> 'platform_admin'
    FOR NO KEY UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;

  UPDATE admin.refresh_tokens SET revoked_at = now(), revoked_reason = 'user_locked'
    WHERE tenant_id = p_tenant AND user_id = p_user AND revoked_at IS NULL;
  IF NOT v_u.active THEN RETURN; END IF; -- đã khoá trước đó: không bump, không audit (như lockUser)

  UPDATE admin.users SET active = false, version = version + 1, updated_at = now(), updated_by = p_actor
    WHERE tenant_id = p_tenant AND id = p_user;

  SELECT count(*) FILTER (WHERE cr.perm_level = 'admin')::int, count(*) FILTER (WHERE cr.staff_level = 'admin')::int
    INTO v_perm, v_staff
    FROM admin.users u JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
    WHERE u.tenant_id = p_tenant AND u.active AND u.kind = 'internal' AND u.role <> 'platform_admin';
  IF v_perm = 0 THEN RAISE EXCEPTION 'LAST_PERM_ADMIN'; END IF;
  IF v_staff = 0 THEN RAISE EXCEPTION 'LAST_STAFF_ADMIN'; END IF;

  INSERT INTO admin.config_meta (id, config_version, updated_at) VALUES (1, 1, now())
    ON CONFLICT (id) DO UPDATE SET config_version = admin.config_meta.config_version + 1, updated_at = now()
    RETURNING config_version INTO v_v;
  INSERT INTO admin.audit_log (id, tenant_id, actor_id, actor_username, action, entity, entity_id, entity_name,
      config_version, entity_version, before, after, summary, snapshot)
    VALUES (gen_random_uuid(), p_tenant, p_actor, (SELECT a.username FROM admin.users a WHERE a.id = p_actor),
      'lock', 'user', p_user, v_u.username, v_v, v_u.version + 1,
      jsonb_build_object('active', true), jsonb_build_object('active', false),
      jsonb_build_object('offboard', true), false);
  PERFORM pg_notify('config_changed',
    jsonb_build_object('v', v_v, 'entity', 'user', 'tenant_id', p_tenant)::text);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION admin.offboard_lock(uuid, uuid, uuid) FROM PUBLIC;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hub_rw') THEN
    GRANT EXECUTE ON FUNCTION admin.offboard_lock(uuid, uuid, uuid) TO hub_rw;
  END IF;
END $$;
