-- CR-196 Q12: cờ «từng là quản trị công ty» trên tài khoản nội bộ. Trigger đặt, không tự tắt. Người có cờ chỉ đội Evolu mở lại được.
-- Chỉ thêm, chạy lại an toàn. Không cấp quyền đọc cho hub_ro (hub chỉ có quyền cột đã liệt kê).
ALTER TABLE admin.users ADD COLUMN IF NOT EXISTS was_company_admin boolean NOT NULL DEFAULT false;
--> statement-breakpoint
-- Giữ nguyên logic 0044; thêm bước cuối: sau khi có vai trò cuối cùng, người nội bộ đang/đã là tenant_admin ⇒ bật cờ.
-- Phủ cả đổi nhóm (UPDATE company_role_id) và đổi perm_level của nhóm (company_roles_follow_perm UPDATE role ⇒ trigger này chạy).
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
  IF NEW.kind = 'internal' AND (NEW.role = 'tenant_admin'
     OR (TG_OP = 'UPDATE' AND (OLD.role = 'tenant_admin' OR OLD.was_company_admin))) THEN
    NEW.was_company_admin := true;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
-- Điền dữ liệu cũ, MỘT câu theo tập (không kích hoạt users_derive_role vì chỉ ghi cột cờ; không đổi version, không bump config).
-- Nguồn (thà nhờ Evolu nhầm còn hơn bỏ sót): (1) role hiện tại = tenant_admin; (2) nhật ký `user` có before/after.role = tenant_admin;
-- (3) nhật ký đổi nhóm (summary.company_role.id / summary.before.company_role.id) trỏ tới nhóm hiện có perm_level = admin.
-- Toán tử jsonb `->`/`->>` trả NULL khi JSON không phải object, id so dạng chữ ⇒ id không phải uuid không làm lỗi.
-- Giới hạn: nhật ký chỉ thêm (không có UPDATE/DELETE), không có job dọn; người bị hạ quyền mà không để lại dấu trong nhật ký thì không phát hiện được.
WITH hits AS (
  SELECT a.tenant_id, a.entity_id AS user_id FROM admin.audit_log a
   WHERE a.entity = 'user' AND a.entity_id IS NOT NULL AND a.tenant_id IS NOT NULL
     AND (a.before ->> 'role' = 'tenant_admin' OR a.after ->> 'role' = 'tenant_admin')
  UNION
  SELECT a.tenant_id, a.entity_id FROM admin.audit_log a
    JOIN admin.company_roles cr ON cr.tenant_id = a.tenant_id AND cr.perm_level = 'admin'
     AND lower(cr.id::text) IN (lower(a.summary -> 'company_role' ->> 'id'), lower(a.summary -> 'before' -> 'company_role' ->> 'id'))
   WHERE a.entity = 'user' AND a.entity_id IS NOT NULL
)
UPDATE admin.users u SET was_company_admin = true
 WHERE u.kind = 'internal' AND NOT u.was_company_admin
   AND (u.role = 'tenant_admin'
     OR EXISTS (SELECT 1 FROM hits h WHERE h.tenant_id = u.tenant_id AND h.user_id = u.id));
