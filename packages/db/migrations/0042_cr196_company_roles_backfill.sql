-- CR-196 A4 · Q3/Q4: backfill nhóm quyền công ty từ mức Hợp đồng hiện có (group → grant). Theo tập, chạy lại an toàn.
-- KHÔNG ghi group_members, feature_grants, users.role trực tiếp: users.role chỉ đổi qua trigger suy ra (0041) và phải
-- ra đúng giá trị cũ (tenant_admin ⇔ nhóm Quản lý có perm_level=admin; không ai khác nhận perm admin).
-- "Công ty có Hợp đồng" = còn entitlement contracts-* chưa thu hồi HOẶC đã có vai app contracts.
-- P1: tenant_admin (đang làm, nội bộ) trong công ty có Hợp đồng mà không thuộc nhóm contracts-owner ⇒ dừng (chỉ nêu số lượng).
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n
  FROM admin.users u
  WHERE u.role = 'tenant_admin' AND u.active AND u.kind = 'internal'
    AND (EXISTS (SELECT 1 FROM admin.app_roles ar WHERE ar.tenant_id = u.tenant_id AND ar.pack = 'contracts')
         OR EXISTS (SELECT 1 FROM admin.feature_entitlements fe JOIN admin.features f ON f.id = fe.feature_id
                    WHERE fe.tenant_id = u.tenant_id AND fe.revoked_at IS NULL
                      AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')))
    AND NOT EXISTS (SELECT 1 FROM admin.group_members gm JOIN admin.groups g ON g.id = gm.group_id AND g.tenant_id = gm.tenant_id
                    WHERE gm.tenant_id = u.tenant_id AND gm.user_id = u.id AND g.key = 'contracts-owner');
  IF n > 0 THEN
    RAISE EXCEPTION 'CR-196 P1: % tenant_admin không thuộc nhóm contracts-owner trong công ty có Hợp đồng; dừng, hỏi người dùng', n;
  END IF;
END $$;
--> statement-breakpoint
SELECT admin.seed_company_roles(t.id) FROM admin.tenants t;
--> statement-breakpoint
-- Nối 3 nhóm mặc định với vai app mặc định của contracts (manager→owner, staff→editor, viewer→viewer).
UPDATE admin.company_roles cr SET contracts_role_id = ar.id
FROM admin.app_roles ar
WHERE cr.is_default AND cr.contracts_role_id IS NULL
  AND ar.tenant_id = cr.tenant_id AND ar.pack = 'contracts' AND ar.is_default
  AND ar.key = CASE cr.key WHEN 'manager' THEN 'owner' WHEN 'staff' THEN 'editor' ELSE 'viewer' END;
--> statement-breakpoint
-- Vai CR-112 tự tạo ⇒ nhóm 1:1 (cùng tên; trùng tên ⇒ thêm hậu tố). Khu vực khác = mặc định Nhân viên.
INSERT INTO admin.company_roles (tenant_id, key, name, is_default, contracts_level, contracts_role_id, staff_level, perm_level, task_level)
SELECT s.tenant_id, 'ct-' || s.key,
  CASE WHEN s.clash THEN jsonb_set(s.name, '{vi}', to_jsonb((s.name ->> 'vi') || ' (' || s.key || ')')) ELSE s.name END,
  false, s.level, s.id, 'view', 'none', 'assign'
FROM (
  SELECT ar.*, (
    EXISTS (SELECT 1 FROM admin.company_roles c WHERE c.tenant_id = ar.tenant_id AND lower(c.name ->> 'vi') = lower(ar.name ->> 'vi'))
    OR lower(ar.name ->> 'vi') IN ('quản lý hợp đồng', 'không dùng hợp đồng')
    OR row_number() OVER (PARTITION BY ar.tenant_id, lower(ar.name ->> 'vi') ORDER BY ar.id) > 1
  ) AS clash
  FROM admin.app_roles ar
  WHERE ar.pack = 'contracts' AND NOT ar.is_default
    AND NOT EXISTS (SELECT 1 FROM admin.company_roles c WHERE c.tenant_id = ar.tenant_id AND c.contracts_role_id = ar.id)
) s
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Chọn nhóm cho từng người nội bộ chưa có nhóm: mức cao nhất group→grant; hoà ⇒ vai riêng thắng.
DROP TABLE IF EXISTS pg_temp.cr196_pick;
--> statement-breakpoint
CREATE TEMP TABLE cr196_pick AS
WITH ct AS (
  SELECT t.id FROM admin.tenants t
  WHERE EXISTS (SELECT 1 FROM admin.app_roles ar WHERE ar.tenant_id = t.id AND ar.pack = 'contracts')
     OR EXISTS (SELECT 1 FROM admin.feature_entitlements fe JOIN admin.features f ON f.id = fe.feature_id
                WHERE fe.tenant_id = t.id AND fe.revoked_at IS NULL
                  AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin'))
), glevel AS (
  SELECT fg.tenant_id, fg.group_id,
    max(CASE f.key WHEN 'contracts-admin' THEN 3 WHEN 'contracts-write' THEN 2 ELSE 1 END) AS rank
  FROM admin.feature_grants fg JOIN admin.features f ON f.id = fg.feature_id
  WHERE fg.group_id IS NOT NULL AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')
  GROUP BY fg.tenant_id, fg.group_id
), cand AS (
  SELECT DISTINCT ON (gm.tenant_id, gm.user_id) gm.tenant_id, gm.user_id, gl.rank,
    (ar.id IS NOT NULL AND NOT ar.is_default) AS custom, CASE WHEN ar.is_default THEN NULL ELSE ar.id END AS app_role_id
  FROM admin.group_members gm
  JOIN glevel gl ON gl.tenant_id = gm.tenant_id AND gl.group_id = gm.group_id
  LEFT JOIN admin.app_roles ar ON ar.tenant_id = gm.tenant_id AND ar.group_id = gm.group_id AND ar.pack = 'contracts'
  ORDER BY gm.tenant_id, gm.user_id, gl.rank DESC, (ar.id IS NOT NULL AND NOT ar.is_default) DESC, gm.group_id
)
SELECT u.tenant_id, u.id AS user_id,
  CASE
    WHEN u.role = 'tenant_admin' THEN 'manager'
    WHEN NOT EXISTS (SELECT 1 FROM ct WHERE ct.id = u.tenant_id) THEN 'staff'
    WHEN c.user_id IS NULL THEN 'no-contracts'
    WHEN c.custom THEN 'custom'
    WHEN c.rank = 3 THEN 'contract-manager'
    WHEN c.rank = 2 THEN 'staff'
    ELSE 'viewer'
  END AS target, c.app_role_id
FROM admin.users u
LEFT JOIN cand c ON c.tenant_id = u.tenant_id AND c.user_id = u.id
WHERE u.company_role_id IS NULL AND u.kind = 'internal' AND u.role <> 'platform_admin';
--> statement-breakpoint
-- Nhóm «Quản lý hợp đồng» (Q3) và «Không dùng Hợp đồng»: chỉ tạo ở công ty có người cần.
INSERT INTO admin.company_roles (tenant_id, key, name, is_default, contracts_level, contracts_role_id, staff_level, perm_level, task_level)
SELECT n.tenant_id, n.target,
  CASE n.target WHEN 'contract-manager' THEN '{"vi":"Quản lý hợp đồng","en":"Contract manager"}'::jsonb
    ELSE '{"vi":"Không dùng Hợp đồng","en":"No contracts access"}'::jsonb END,
  false, CASE n.target WHEN 'contract-manager' THEN 'admin' ELSE 'none' END,
  CASE n.target WHEN 'contract-manager' THEN
    (SELECT ar.id FROM admin.app_roles ar WHERE ar.tenant_id = n.tenant_id AND ar.pack = 'contracts' AND ar.is_default AND ar.key = 'owner') END,
  'view', 'none', 'assign'
FROM (SELECT DISTINCT tenant_id, target FROM cr196_pick WHERE target IN ('contract-manager', 'no-contracts')) n
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Gán nhóm. Trigger users_derive_role đặt lại role theo perm_level: manager=admin ⇒ tenant_admin, còn lại ⇒ member
-- (đúng giá trị cũ, đã kiểm bằng V1/V3). Một câu UPDATE theo tập.
UPDATE admin.users u SET company_role_id = cr.id
FROM cr196_pick p
JOIN admin.company_roles cr ON cr.tenant_id = p.tenant_id
  AND ((p.target = 'custom' AND cr.contracts_role_id = p.app_role_id AND NOT cr.is_default)
    OR (p.target <> 'custom' AND cr.key = p.target))
WHERE u.tenant_id = p.tenant_id AND u.id = p.user_id AND u.company_role_id IS NULL;
--> statement-breakpoint
-- Không để ai sót: còn người được chọn mà chưa có nhóm (vd tên nhóm trùng) ⇒ dừng, chỉ nêu số lượng.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM cr196_pick p
  JOIN admin.users u ON u.tenant_id = p.tenant_id AND u.id = p.user_id WHERE u.company_role_id IS NULL;
  IF n > 0 THEN
    RAISE EXCEPTION 'CR-196 backfill: % người chưa được gán nhóm quyền (tên nhóm trùng?); dừng, hỏi người dùng', n;
  END IF;
END $$;
--> statement-breakpoint
DROP TABLE IF EXISTS pg_temp.cr196_pick;
--> statement-breakpoint
-- «Toàn quyền» → «Quản lý» chỉ khi tên còn đúng giá trị mặc định cũ (như 0022); tên đã tự đổi giữ nguyên.
WITH m(key, pack, old_vi, old_en, new_vi, new_en) AS (VALUES
  ('contracts-owner', 'contracts', 'Sổ Hợp Tác – Toàn quyền', 'Contract Book – Full access', 'Sổ Hợp Tác – Quản lý', 'Contract Book – Manager'),
  ('knowledge-owner', 'knowledge', 'Tài liệu nội bộ – Toàn quyền', 'Internal Documents – Full access', 'Tài liệu nội bộ – Quản lý', 'Internal Documents – Manager')
), g AS (
  UPDATE admin.groups g SET name = jsonb_build_object('vi', m.new_vi, 'en', m.new_en), updated_at = now(), version = g.version + 1
  FROM m WHERE g.key = m.key AND g.name = jsonb_build_object('vi', m.old_vi, 'en', m.old_en)
  RETURNING g.id
)
UPDATE admin.app_roles ar SET name = jsonb_build_object('vi', m.new_vi, 'en', m.new_en), updated_at = now(), version = ar.version + 1
FROM m WHERE ar.pack = m.pack AND ar.is_default AND ar.key = 'owner'
  AND ar.name = jsonb_build_object('vi', m.old_vi, 'en', m.old_en);
