-- CR-196 Q12, Q13: cờ «từng là quản trị công ty» trên tài khoản nội bộ. Trigger đặt, không tự tắt. Người có cờ chỉ đội Evolu mở lại hoặc cấp lại mật khẩu được.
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
-- Nguồn (thà nhờ Evolu nhầm còn hơn bỏ sót, nhưng không đánh dấu cả công ty):
--  (1) role hiện tại = tenant_admin;
--  (2) nhật ký `user` có before/after.role = tenant_admin;
--  (3) nhật ký đổi nhóm của người (summary.company_role.id / summary.before.company_role.id) trỏ tới một nhóm ĐÃ TỪNG có
--      perm = admin: nhóm hiện có perm_level = admin, hoặc nhóm có nhật ký `config` kind=company_role (roles.service: create/delete ghi
--      summary.levels, update ghi summary.before.levels / summary.after.levels) với perm = admin, kể cả nhóm đã bị hạ hay bị xoá;
--  (4) người ĐANG ở một nhóm đã bị hạ từ perm = admin và được tạo trước giờ nhóm bị hạ (không có nhật ký đổi nhóm: giả định họ đã
--      ở nhóm đó lúc bị hạ; chỉ tính theo đúng nhóm đó).
-- Toán tử jsonb `->`/`->>`/`#>>` trả NULL khi JSON không phải object; id so dạng chữ ⇒ id không phải uuid không làm lỗi.
-- Có thể đánh dấu thừa (chấp nhận): nguồn (3) không xét thời gian, nên tính cả người vào nhóm sau khi nhóm đã bị hạ; nguồn (4) tính cả
-- người được tạo trước giờ hạ nhưng vào nhóm sau đó.
-- Có thể bỏ sót: nhật ký chỉ thêm (trigger chặn UPDATE/DELETE), không có job dọn; người bị hạ quyền mà không có dấu nào trong nhật ký
-- (ghi SQL thô); người ở nhóm bị hạ rồi được mở lại về «Nhân viên» mà không còn dấu quản trị nào khác (nhật ký mở lại không ghi nhóm cũ).
WITH admin_roles AS (
  SELECT cr.tenant_id, lower(cr.id::text) AS rid, NULL::timestamptz AS demoted_at
    FROM admin.company_roles cr WHERE cr.perm_level = 'admin'
  UNION ALL
  SELECT a.tenant_id, lower(a.entity_id::text),
         CASE WHEN a.summary #>> '{before,levels,perm}' = 'admin' THEN a.at END
    FROM admin.audit_log a
   WHERE a.entity = 'config' AND a.entity_id IS NOT NULL AND a.tenant_id IS NOT NULL
     AND a.summary ->> 'kind' = 'company_role'
     AND 'admin' IN (a.summary #>> '{levels,perm}', a.summary #>> '{before,levels,perm}', a.summary #>> '{after,levels,perm}')
), hits AS (
  SELECT a.tenant_id, a.entity_id AS user_id FROM admin.audit_log a
   WHERE a.entity = 'user' AND a.entity_id IS NOT NULL AND a.tenant_id IS NOT NULL
     AND (a.before ->> 'role' = 'tenant_admin' OR a.after ->> 'role' = 'tenant_admin')
  UNION
  SELECT a.tenant_id, a.entity_id FROM admin.audit_log a
    JOIN admin_roles r ON r.tenant_id = a.tenant_id
     AND r.rid IN (lower(a.summary -> 'company_role' ->> 'id'), lower(a.summary -> 'before' -> 'company_role' ->> 'id'))
   WHERE a.entity = 'user' AND a.entity_id IS NOT NULL
  UNION
  SELECT u.tenant_id, u.id FROM admin.users u
    JOIN admin_roles r ON r.tenant_id = u.tenant_id AND r.rid = lower(u.company_role_id::text)
     AND r.demoted_at IS NOT NULL AND u.created_at <= r.demoted_at
   WHERE u.kind = 'internal'
)
UPDATE admin.users u SET was_company_admin = true
 WHERE u.kind = 'internal' AND NOT u.was_company_admin
   AND (u.role = 'tenant_admin'
     OR EXISTS (SELECT 1 FROM hits h WHERE h.tenant_id = u.tenant_id AND h.user_id = u.id));
