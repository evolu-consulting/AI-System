-- CR-196 A20: mọi công ty thường mới (qua API, onboarding, import, tool seed, SQL thô) tự có 3 nhóm mặc định.
-- SECURITY DEFINER: đường tạo tenant có thể chạy ngoài scope RLS của company_roles; search_path cố định.
CREATE OR REPLACE FUNCTION admin.tenants_seed_roles() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF NEW.key <> 'platform' THEN
    PERFORM admin.seed_company_roles(NEW.id);
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION admin.tenants_seed_roles() FROM PUBLIC;
--> statement-breakpoint
DROP TRIGGER IF EXISTS tenants_seed_roles ON admin.tenants;
--> statement-breakpoint
CREATE TRIGGER tenants_seed_roles AFTER INSERT ON admin.tenants
  FOR EACH ROW EXECUTE FUNCTION admin.tenants_seed_roles();
