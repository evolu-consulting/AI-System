-- CR-196 A10 · thay `admin.offboard_lock` (0043, đã gộp): thêm chặn leo quyền (plan quyết định 21, nhất quán A9 B2, Q4) — người làm chỉ có
-- Nhân viên: Quản trị mà KHÔNG có Phân quyền: Quản trị (và không phải platform_admin) không được cho nghỉ người có nhóm quyền
-- perm_level='admin' ⇒ FORBIDDEN. Kiểm SAU khoá tenant + khoá người nghỉ (đọc nhóm của người nghỉ trên hàng đã khoá). Phần còn lại y 0043.
CREATE OR REPLACE FUNCTION admin.offboard_lock(p_tenant uuid, p_user uuid, p_actor uuid, p_receiver uuid,
  p_reason text, p_moved jsonb) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  v_a record;
  v_u record;
  v_v integer;
  v_perm integer;
  v_staff integer;
  v_sum jsonb;
  v_mc integer;
BEGIN
  SELECT a.username, a.tenant_id, (a.role = 'platform_admin' AND t.key = 'platform') AS is_platform,
      (a.role = 'platform_admin' OR (a.tenant_id = p_tenant AND a.kind = 'internal' AND cr.staff_level = 'admin')) AS ok,
      (a.role = 'platform_admin' OR coalesce(cr.perm_level = 'admin', false)) AS may_perm
    INTO v_a
    FROM admin.users a JOIN admin.tenants t ON t.id = a.tenant_id
    LEFT JOIN admin.company_roles cr ON cr.tenant_id = a.tenant_id AND cr.id = a.company_role_id
    WHERE a.id = p_actor AND a.active AND NOT a.locked_by_tenant;
  IF NOT FOUND OR NOT v_a.ok THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF p_user = p_actor THEN RAISE EXCEPTION 'SELF_OFFBOARD'; END IF;

  PERFORM 1 FROM admin.tenants t WHERE t.id = p_tenant FOR NO KEY UPDATE;
  SELECT u.id, u.username, u.active, u.version,
      EXISTS (SELECT 1 FROM admin.company_roles tr
        WHERE tr.tenant_id = u.tenant_id AND tr.id = u.company_role_id AND tr.perm_level = 'admin') AS perm_admin
    INTO v_u FROM admin.users u
    WHERE u.tenant_id = p_tenant AND u.id = p_user AND u.kind = 'internal' AND u.role <> 'platform_admin'
    FOR NO KEY UPDATE OF u;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  -- CR-196 (quyết định 21, như A9 B2): chỉ người có Phân quyền: Quản trị (hoặc platform) cho nghỉ người có Phân quyền: Quản trị.
  IF v_u.perm_admin AND NOT v_a.may_perm THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT coalesce(sum((e->>'count')::int), 0)::int INTO v_mc
    FROM jsonb_array_elements(coalesce(p_moved, '[]'::jsonb)) e WHERE e->>'kind' = 'contract';
  PERFORM 1 FROM admin.users r
    LEFT JOIN admin.company_roles cr ON cr.tenant_id = r.tenant_id AND cr.id = r.company_role_id
    WHERE r.tenant_id = p_tenant AND r.id = p_receiver AND r.id <> p_user AND r.active AND NOT r.locked_by_tenant
      AND r.kind = 'internal' AND r.role <> 'platform_admin'
      AND (v_mc = 0 OR coalesce(cr.contracts_level, 'none') <> 'none') -- nhận HĐ ⇒ phải dùng được Hợp đồng
    FOR SHARE OF r;
  IF NOT FOUND THEN RAISE EXCEPTION 'RECEIVER_INVALID'; END IF;

  UPDATE admin.refresh_tokens SET revoked_at = now(), revoked_reason = 'user_locked'
    WHERE tenant_id = p_tenant AND user_id = p_user AND revoked_at IS NULL;
  UPDATE admin.users SET active = false, version = version + 1, updated_at = now(), updated_by = p_actor
    WHERE tenant_id = p_tenant AND id = p_user AND active;

  SELECT count(*) FILTER (WHERE cr.perm_level = 'admin')::int, count(*) FILTER (WHERE cr.staff_level = 'admin')::int
    INTO v_perm, v_staff
    FROM admin.users u JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
    WHERE u.tenant_id = p_tenant AND u.active AND u.kind = 'internal' AND u.role <> 'platform_admin';
  IF v_perm = 0 THEN RAISE EXCEPTION 'LAST_PERM_ADMIN'; END IF;
  IF v_staff = 0 THEN RAISE EXCEPTION 'LAST_STAFF_ADMIN'; END IF;

  INSERT INTO admin.config_meta (id, config_version, updated_at) VALUES (1, 1, now())
    ON CONFLICT (id) DO UPDATE SET config_version = admin.config_meta.config_version + 1, updated_at = now()
    RETURNING config_version INTO v_v;
  v_sum := jsonb_build_object('offboard', true, 'receiver_id', p_receiver, 'moved', coalesce(p_moved, '[]'::jsonb));
  IF v_a.is_platform AND p_tenant <> v_a.tenant_id THEN
    v_sum := v_sum || jsonb_build_object('support', true)
      || CASE WHEN p_reason IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('support_reason', p_reason) END;
  END IF;
  INSERT INTO admin.audit_log (id, tenant_id, actor_id, actor_username, action, entity, entity_id, entity_name,
      config_version, entity_version, before, after, summary, snapshot)
    VALUES (gen_random_uuid(), p_tenant, p_actor, v_a.username, 'lock', 'user', p_user, v_u.username, v_v,
      v_u.version + CASE WHEN v_u.active THEN 1 ELSE 0 END,
      jsonb_build_object('active', v_u.active), jsonb_build_object('active', false), v_sum, false);
  PERFORM pg_notify('config_changed',
    jsonb_build_object('v', v_v, 'entity', 'user', 'tenant_id', p_tenant)::text);
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION admin.offboard_lock(uuid, uuid, uuid, uuid, text, jsonb) FROM PUBLIC;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hub_rw') THEN
    GRANT EXECUTE ON FUNCTION admin.offboard_lock(uuid, uuid, uuid, uuid, text, jsonb) TO hub_rw;
  END IF;
END $$;
