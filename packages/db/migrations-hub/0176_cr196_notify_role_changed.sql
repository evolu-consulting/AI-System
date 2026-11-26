-- CR-196 A19 · chuông «Nhóm quyền của bạn đã đổi thành …». admin_rw không ghi được hub.notifications (0040 REVOKE) nên mở
-- ĐÚNG MỘT hàm hẹp: chỉ chèn chuông kind company.role_changed cho người thuộc p_tenant, tối đa 1000 người/lần. Không
-- cấp lại INSERT. Idempotent (CREATE OR REPLACE); chỉ THÊM hàm.
CREATE OR REPLACE FUNCTION hub.notify_company_role_changed(p_tenant uuid, p_user_ids uuid[], p_role_name text)
  RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  n integer;
BEGIN
  IF p_tenant IS NULL OR p_user_ids IS NULL OR p_role_name IS NULL
     OR char_length(p_role_name) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'notify_company_role_changed: tham số không hợp lệ' USING ERRCODE = '22023';
  END IF;
  IF cardinality(p_user_ids) > 1000 THEN
    RAISE EXCEPTION 'notify_company_role_changed: tối đa 1000 người' USING ERRCODE = '22023';
  END IF;
  WITH ins AS (
    INSERT INTO hub.notifications (tenant_id, user_id, source, kind, title, link, dedup_key)
    SELECT p_tenant, u.id, 'company', 'company.role_changed',
           'Nhóm quyền của bạn đã đổi thành ' || p_role_name, '/company/roles',
           'role:' || gen_random_uuid()::text
    FROM admin.users u
    WHERE u.tenant_id = p_tenant AND u.id = ANY (p_user_ids) AND u.active
    ON CONFLICT (tenant_id, user_id, source, dedup_key) DO NOTHING
    RETURNING 1)
  SELECT count(*)::integer INTO n FROM ins;
  RETURN n;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hub.notify_company_role_changed(uuid, uuid[], text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION hub.notify_company_role_changed(uuid, uuid[], text) TO admin_rw;
