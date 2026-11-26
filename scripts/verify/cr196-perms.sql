-- CR-196 · kiểm quyền không đổi. Chạy: psql -v ON_ERROR_STOP=1 -f scripts/verify/cr196-perms.sql "$DATABASE_URL" (owner hoặc platform scope).
-- CHỈ ĐẾM / BĂM — không in tên, email, id. Chạy P1 + V1 TRƯỚC migration 0042 (lưu băm), rồi V1–V5 + R1 SAU; V1 trước = sau.
-- Công ty có Hợp đồng = entitlement contracts-* chưa thu hồi HOẶC có vai app contracts.
CREATE TEMP VIEW cr196_ct AS
  SELECT t.id FROM admin.tenants t
  WHERE EXISTS (SELECT 1 FROM admin.app_roles ar WHERE ar.tenant_id = t.id AND ar.pack = 'contracts')
     OR EXISTS (SELECT 1 FROM admin.feature_entitlements fe JOIN admin.features f ON f.id = fe.feature_id
                WHERE fe.tenant_id = t.id AND fe.revoked_at IS NULL AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin'));
-- Mức Hợp đồng thực của từng người: cao nhất của các nhóm họ thuộc (0 none · 1 read · 2 write · 3 admin).
CREATE TEMP VIEW cr196_eff AS
  SELECT gm.tenant_id, gm.user_id,
    max(CASE f.key WHEN 'contracts-admin' THEN 3 WHEN 'contracts-write' THEN 2 ELSE 1 END) AS lvl
  FROM admin.group_members gm
  JOIN admin.feature_grants fg ON fg.tenant_id = gm.tenant_id AND fg.group_id = gm.group_id
  JOIN admin.features f ON f.id = fg.feature_id AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')
  GROUP BY gm.tenant_id, gm.user_id;

-- P1 (trước) = 0
SELECT 'P1' AS chk, count(*) AS n FROM admin.users u
WHERE u.role = 'tenant_admin' AND u.active AND u.kind = 'internal'
  AND u.tenant_id IN (SELECT id FROM cr196_ct)
  AND NOT EXISTS (SELECT 1 FROM admin.group_members gm JOIN admin.groups g ON g.id = gm.group_id AND g.tenant_id = gm.tenant_id
                  WHERE gm.tenant_id = u.tenant_id AND gm.user_id = u.id AND g.key = 'contracts-owner');

-- V1: băm ba nguồn quyền; trước = sau
SELECT 'V1_group_members' AS chk, count(*) AS n,
  md5(coalesce(string_agg(tenant_id::text || group_id::text || user_id::text, ',' ORDER BY group_id, user_id), '')) AS h FROM admin.group_members;
SELECT 'V1_feature_grants' AS chk, count(*) AS n,
  md5(coalesce(string_agg(tenant_id::text || feature_id::text || coalesce(group_id::text, '') || coalesce(user_id::text, ''), ',' ORDER BY id), '')) AS h FROM admin.feature_grants;
SELECT 'V1_users_role_active' AS chk, count(*) AS n,
  md5(coalesce(string_agg(id::text || role || active::text, ',' ORDER BY id), '')) AS h FROM admin.users;

-- V2 = 0: người nội bộ (không platform) chưa có nhóm
SELECT 'V2' AS chk, count(*) AS n FROM admin.users
WHERE kind = 'internal' AND role <> 'platform_admin' AND company_role_id IS NULL;

-- V3 = 0: role lưu ≠ role suy ra (tenant_admin ⇔ perm_level = admin)
SELECT 'V3' AS chk, count(*) AS n FROM admin.users u
JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
WHERE u.kind = 'internal' AND u.role <> 'platform_admin'
  AND u.role IS DISTINCT FROM (CASE WHEN cr.perm_level = 'admin' THEN 'tenant_admin' ELSE 'member' END);

-- V4 = 0: contracts_level của nhóm ≠ mức thực group→grant (công ty có Hợp đồng), chỉ người đang làm (khớp P1).
-- Nhóm mức Không còn nối vai tuỳ biến 1:1 (A7 giữ group) ⇒ người không ở group đó ⇒ mức thực 0 = Không: hợp lệ, không đếm.
-- V4_inactive: cùng phép so cho người đã nghỉ — chỉ báo cáo (người nghỉ không được ép khớp).
SELECT 'V4' AS chk, count(*) AS n FROM admin.users u
JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
LEFT JOIN cr196_eff e ON e.tenant_id = u.tenant_id AND e.user_id = u.id
WHERE u.active AND u.kind = 'internal' AND u.role <> 'platform_admin' AND u.tenant_id IN (SELECT id FROM cr196_ct)
  AND (CASE cr.contracts_level WHEN 'admin' THEN 3 WHEN 'write' THEN 2 WHEN 'read' THEN 1 ELSE 0 END) IS DISTINCT FROM coalesce(e.lvl, 0);
SELECT 'V4_inactive' AS chk, count(*) AS n FROM admin.users u
JOIN admin.company_roles cr ON cr.tenant_id = u.tenant_id AND cr.id = u.company_role_id
LEFT JOIN cr196_eff e ON e.tenant_id = u.tenant_id AND e.user_id = u.id
WHERE NOT u.active AND u.kind = 'internal' AND u.role <> 'platform_admin' AND u.tenant_id IN (SELECT id FROM cr196_ct)
  AND (CASE cr.contracts_level WHEN 'admin' THEN 3 WHEN 'write' THEN 2 WHEN 'read' THEN 1 ELSE 0 END) IS DISTINCT FROM coalesce(e.lvl, 0);
-- V5 = 0: people_profiles.job_title ≠ tên chức danh chính (chỉ khi hub 0173 đã áp; không thì "skip")
SELECT CASE WHEN to_regclass('hub.person_titles') IS NULL OR to_regclass('hub.job_titles') IS NULL
  THEN $q$SELECT 'V5' AS chk, 'skip' AS n$q$
  ELSE $q$SELECT 'V5' AS chk, count(*)::text AS n FROM hub.people_profiles pp
    LEFT JOIN hub.person_titles pt ON pt.tenant_id = pp.tenant_id AND pt.user_id = pp.user_id AND pt.is_primary
    LEFT JOIN hub.job_titles jt ON jt.tenant_id = pt.tenant_id AND jt.id = pt.title_id
    WHERE pp.job_title IS DISTINCT FROM jt.name$q$ END \gexec

-- R1 (báo cáo): số người thuộc >1 group contracts
SELECT 'R1_multi_group' AS chk, count(*) AS n FROM (
  SELECT gm.tenant_id, gm.user_id FROM admin.group_members gm
  JOIN admin.feature_grants fg ON fg.tenant_id = gm.tenant_id AND fg.group_id = gm.group_id
  JOIN admin.features f ON f.id = fg.feature_id AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')
  GROUP BY gm.tenant_id, gm.user_id HAVING count(DISTINCT gm.group_id) > 1) x;
-- R1: grant contracts-* gán thẳng cho người (backfill chỉ nhìn group ⇒ phần này không được tính vào mức)
SELECT 'R1_user_grants' AS chk, count(*) AS n FROM admin.feature_grants fg
JOIN admin.features f ON f.id = fg.feature_id AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')
WHERE fg.user_id IS NOT NULL;
-- R1: người được xếp mức qua group contracts không có vai app (group lạ)
SELECT 'R1_group_no_app_role' AS chk, count(DISTINCT gm.tenant_id::text || gm.user_id::text) AS n FROM admin.group_members gm
JOIN admin.feature_grants fg ON fg.tenant_id = gm.tenant_id AND fg.group_id = gm.group_id
JOIN admin.features f ON f.id = fg.feature_id AND f.key IN ('contracts-read', 'contracts-write', 'contracts-admin')
WHERE NOT EXISTS (SELECT 1 FROM admin.app_roles ar WHERE ar.tenant_id = gm.tenant_id AND ar.group_id = gm.group_id AND ar.pack = 'contracts');
-- R1: số chức danh gộp do hoa thường (cần job_title cũ; báo ở backfill hub 0173) — bỏ qua ở đây.
