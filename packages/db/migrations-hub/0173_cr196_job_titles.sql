-- CR-196 · lát A2 · Chức danh do công ty quản lý: hub.job_titles (danh sách) + hub.person_titles (1 chính + ≤5 kiêm nhiệm / người).
-- Không FK sang admin (quy ước hub): tenant/user lấy từ token ở service, DB chặn bằng RLS. suggested_role_id trỏ admin.company_roles (lát A1) — không FK.
-- `people_profiles.job_title` giữ làm BẢN SAO tên chức danh chính; trigger DEFINER cập nhật (lệch G1 có chủ đích, TECH-DEBT).
-- Chưa thu hồi UPDATE(job_title) của admin_rw: admin-api `org.service.ts setJobTitle` còn ghi trực tiếp (lát A8 nối lại sang danh sách rồi mới thu hồi).
CREATE TABLE IF NOT EXISTS hub.job_titles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  suggested_role_id uuid,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_titles_name_ck CHECK (char_length(name) BETWEEN 1 AND 80 AND name = btrim(name))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS job_titles_tenant_id_uq ON hub.job_titles (tenant_id, id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS job_titles_tenant_name_uq ON hub.job_titles (tenant_id, lower(name));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS hub.person_titles (
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  title_id uuid NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT person_titles_pkey PRIMARY KEY (tenant_id, user_id, title_id),
  -- FK gồm tenant_id: không gán được chức danh của công ty khác (FK bỏ qua RLS nên phải chặn ở khoá).
  CONSTRAINT person_titles_title_fk FOREIGN KEY (tenant_id, title_id) REFERENCES hub.job_titles (tenant_id, id) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS person_titles_one_primary_uq ON hub.person_titles (tenant_id, user_id) WHERE is_primary;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS person_titles_title_idx ON hub.person_titles (title_id);
--> statement-breakpoint
ALTER TABLE hub.job_titles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE hub.person_titles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
GRANT SELECT ON hub.job_titles, hub.person_titles TO hub_rw;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON hub.job_titles, hub.person_titles TO admin_rw;
--> statement-breakpoint
DROP POLICY IF EXISTS job_titles_hub_sel ON hub.job_titles;
--> statement-breakpoint
CREATE POLICY job_titles_hub_sel ON hub.job_titles FOR SELECT TO hub_rw
  USING (current_setting('app.scope', true) = 'system'
    OR (current_setting('app.scope', true) = 'user' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid));
--> statement-breakpoint
DROP POLICY IF EXISTS job_titles_admin ON hub.job_titles;
--> statement-breakpoint
CREATE POLICY job_titles_admin ON hub.job_titles FOR ALL TO admin_rw
  USING (current_setting('app.scope', true) = 'platform'
    OR (current_setting('app.scope', true) = 'tenant' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid))
  WITH CHECK (current_setting('app.scope', true) = 'platform'
    OR (current_setting('app.scope', true) = 'tenant' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid));
--> statement-breakpoint
DROP POLICY IF EXISTS person_titles_hub_sel ON hub.person_titles;
--> statement-breakpoint
CREATE POLICY person_titles_hub_sel ON hub.person_titles FOR SELECT TO hub_rw
  USING (current_setting('app.scope', true) = 'system'
    OR (current_setting('app.scope', true) = 'user' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid));
--> statement-breakpoint
DROP POLICY IF EXISTS person_titles_admin ON hub.person_titles;
--> statement-breakpoint
CREATE POLICY person_titles_admin ON hub.person_titles FOR ALL TO admin_rw
  USING (current_setting('app.scope', true) = 'platform'
    OR (current_setting('app.scope', true) = 'tenant' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid))
  WITH CHECK (current_setting('app.scope', true) = 'platform'
    OR (current_setting('app.scope', true) = 'tenant' AND tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid));
--> statement-breakpoint
-- BACKFILL 1/3 · chức danh: gộp không phân biệt hoa thường; cách viết = phổ biến nhất, hoà ⇒ nhỏ nhất theo thứ tự chữ.
INSERT INTO hub.job_titles (tenant_id, name)
SELECT DISTINCT ON (tenant_id, lower(t)) tenant_id, t
  FROM (SELECT tenant_id, btrim(job_title) AS t, count(*) AS n
          FROM hub.people_profiles WHERE btrim(job_title) <> '' GROUP BY tenant_id, btrim(job_title)) s
 ORDER BY tenant_id, lower(t), n DESC, t COLLATE "C"
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- BACKFILL 2/3 · chức danh chính cho người chưa có.
INSERT INTO hub.person_titles (tenant_id, user_id, title_id, is_primary)
SELECT pp.tenant_id, pp.user_id, jt.id, true
  FROM hub.people_profiles pp
  JOIN hub.job_titles jt ON jt.tenant_id = pp.tenant_id AND lower(jt.name) = lower(btrim(pp.job_title))
 WHERE NOT EXISTS (SELECT 1 FROM hub.person_titles x WHERE x.tenant_id = pp.tenant_id AND x.user_id = pp.user_id AND x.is_primary)
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- BACKFILL 3/3 · bản sao: tên chuẩn của chức danh chính (rỗng/chỉ khoảng trắng ⇒ NULL).
UPDATE hub.people_profiles pp SET job_title = (
    SELECT jt.name FROM hub.person_titles pt JOIN hub.job_titles jt ON jt.id = pt.title_id AND jt.tenant_id = pt.tenant_id
     WHERE pt.tenant_id = pp.tenant_id AND pt.user_id = pp.user_id AND pt.is_primary), updated_at = now()
 WHERE pp.job_title IS NOT NULL
   AND pp.job_title IS DISTINCT FROM (
    SELECT jt.name FROM hub.person_titles pt JOIN hub.job_titles jt ON jt.id = pt.title_id AND jt.tenant_id = pt.tenant_id
     WHERE pt.tenant_id = pp.tenant_id AND pt.user_id = pp.user_id AND pt.is_primary);
--> statement-breakpoint
-- Đồng bộ bản sao cho MỘT người (DEFINER: ghi people_profiles bất kể RLS của người gọi).
CREATE OR REPLACE FUNCTION hub.cr196_sync_primary_title(p_tenant uuid, p_user uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  INSERT INTO hub.people_profiles (tenant_id, user_id, job_title, updated_at)
  SELECT p_tenant, p_user, (SELECT jt.name FROM hub.person_titles pt JOIN hub.job_titles jt ON jt.id = pt.title_id AND jt.tenant_id = pt.tenant_id
                             WHERE pt.tenant_id = p_tenant AND pt.user_id = p_user AND pt.is_primary), now()
  ON CONFLICT (tenant_id, user_id) DO UPDATE SET job_title = excluded.job_title, updated_at = now()
    WHERE hub.people_profiles.job_title IS DISTINCT FROM excluded.job_title;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hub.cr196_sync_primary_title(uuid, uuid) FROM PUBLIC;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION hub.cr196_person_titles_sync() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM hub.cr196_sync_primary_title(OLD.tenant_id, OLD.user_id);
  END IF;
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND (NEW.tenant_id, NEW.user_id) IS DISTINCT FROM (OLD.tenant_id, OLD.user_id)) THEN
    PERFORM hub.cr196_sync_primary_title(NEW.tenant_id, NEW.user_id);
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS person_titles_sync ON hub.person_titles;
--> statement-breakpoint
CREATE TRIGGER person_titles_sync AFTER INSERT OR UPDATE OR DELETE ON hub.person_titles
  FOR EACH ROW EXECUTE FUNCTION hub.cr196_person_titles_sync();
--> statement-breakpoint
-- Kiêm nhiệm ≤ 5 / người (BR-CD-2); khoá tư vấn theo người để hai ghi song song không cùng lọt.
CREATE OR REPLACE FUNCTION hub.cr196_person_titles_limit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF NOT NEW.is_primary THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.tenant_id::text || ':' || NEW.user_id::text, 196));
    IF (SELECT count(*) FROM hub.person_titles x
         WHERE x.tenant_id = NEW.tenant_id AND x.user_id = NEW.user_id AND NOT x.is_primary AND x.title_id <> NEW.title_id
           AND (TG_OP = 'INSERT' OR x.title_id <> OLD.title_id)) >= 5 THEN
      RAISE EXCEPTION 'person_titles: tối đa 5 chức danh kiêm nhiệm' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS person_titles_limit ON hub.person_titles;
--> statement-breakpoint
CREATE TRIGGER person_titles_limit BEFORE INSERT OR UPDATE ON hub.person_titles
  FOR EACH ROW EXECUTE FUNCTION hub.cr196_person_titles_limit();
--> statement-breakpoint
-- Đổi tên chức danh ⇒ bản sao của mọi người đang giữ làm chính đổi theo (một câu theo tập).
CREATE OR REPLACE FUNCTION hub.cr196_job_titles_rename() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  UPDATE hub.people_profiles pp SET job_title = NEW.name, updated_at = now()
    FROM hub.person_titles pt
   WHERE pt.tenant_id = NEW.tenant_id AND pt.title_id = NEW.id AND pt.is_primary
     AND pp.tenant_id = pt.tenant_id AND pp.user_id = pt.user_id;
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS job_titles_rename ON hub.job_titles;
--> statement-breakpoint
CREATE TRIGGER job_titles_rename AFTER UPDATE OF name ON hub.job_titles
  FOR EACH ROW WHEN (OLD.name IS DISTINCT FROM NEW.name) EXECUTE FUNCTION hub.cr196_job_titles_rename();
