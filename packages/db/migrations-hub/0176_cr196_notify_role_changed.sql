-- CR-196 A19 · chuông «Nhóm quyền của bạn đã đổi thành …». admin_rw không ghi được hub.notifications (0040 REVOKE) nên mở
-- ĐÚNG MỘT hàm hẹp: chỉ chèn chuông kind company.role_changed cho người thuộc p_tenant, tối đa 1000 người/lần. Không
-- cấp lại INSERT. p_mode: assigned (gán nhóm) | levels (đổi mức nhóm); p_ref = mốc ms hoặc role_id:version. Idempotent (CREATE OR REPLACE); chỉ THÊM hàm.
CREATE OR REPLACE FUNCTION hub.notify_company_role_changed(p_tenant uuid, p_user_ids uuid[], p_role_name text, p_mode text, p_ref text)
  RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  n integer;
BEGIN
  -- Khớp phiên như notify.enqueue (0040): chỉ ghi cho tenant của phiên, hoặc phiên platform.
  IF NOT (current_setting('app.scope', true) = 'platform'
          OR p_tenant = NULLIF(current_setting('app.tenant_id', true), '')::uuid) THEN
    RAISE EXCEPTION 'notify_company_role_changed: tenant không khớp phiên' USING ERRCODE = '42501';
  END IF;
  IF p_tenant IS NULL OR p_user_ids IS NULL OR p_role_name IS NULL
     OR char_length(p_role_name) NOT BETWEEN 1 AND 100
     OR p_mode IS NULL OR p_mode NOT IN ('assigned', 'levels')
     OR p_ref IS NULL OR char_length(p_ref) NOT BETWEEN 1 AND 60 THEN
    RAISE EXCEPTION 'notify_company_role_changed: tham số không hợp lệ' USING ERRCODE = '22023';
  END IF;
  IF cardinality(p_user_ids) > 1000 THEN
    RAISE EXCEPTION 'notify_company_role_changed: tối đa 1000 người' USING ERRCODE = '22023';
  END IF;
  WITH ins AS (
    INSERT INTO hub.notifications (tenant_id, user_id, source, kind, title, link, dedup_key)
    SELECT p_tenant, u.id, 'company', 'company.role_changed',
           CASE p_mode WHEN 'assigned' THEN 'Nhóm quyền của bạn đã đổi thành ' || p_role_name
                       ELSE 'Quyền của nhóm ' || p_role_name || ' đã thay đổi' END, '/company/roles',
           p_mode || ':' || p_ref || ':' || u.id::text -- xác định: gọi lại cùng lần đổi không nhân chuông
    FROM admin.users u
    WHERE u.tenant_id = p_tenant AND u.id = ANY (p_user_ids) AND u.active
    ON CONFLICT (tenant_id, user_id, source, dedup_key) DO NOTHING
    RETURNING 1)
  SELECT count(*)::integer INTO n FROM ins;
  RETURN n;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hub.notify_company_role_changed(uuid, uuid[], text, text, text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION hub.notify_company_role_changed(uuid, uuid[], text, text, text) TO admin_rw;
