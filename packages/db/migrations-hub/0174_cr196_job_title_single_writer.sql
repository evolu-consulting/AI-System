-- CR-196 · lát A8 · Một người ghi `hub.people_profiles.job_title`: chỉ trigger DEFINER của 0173 (bản sao tên chức danh chính).
-- admin-api `org.service.setJobTitle` đã đi qua hub.person_titles; không còn chỗ ghi trực tiếp nào ở apps/ hay packages/.
REVOKE UPDATE (job_title) ON hub.people_profiles FROM admin_rw;
--> statement-breakpoint
REVOKE INSERT (job_title) ON hub.people_profiles FROM admin_rw;
