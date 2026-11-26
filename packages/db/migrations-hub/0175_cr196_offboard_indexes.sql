-- CR-196 A10 · «Cho nghỉ việc»: quét bước duyệt đang giữ / chuyển cấp tới người nghỉ theo (tenant, người) chỉ trên task đang mở.
-- Giao đích danh (`review_task_assignees.user_id`) đã có `review_task_assignees_user_idx` (user_id, created_at) — đủ cho câu quét.
CREATE INDEX IF NOT EXISTS review_tasks_claimed_open_idx ON hub.review_tasks (tenant_id, claimed_by)
  WHERE status = 'open';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS review_tasks_escalate_user_open_idx ON hub.review_tasks (tenant_id, escalate_user_id)
  WHERE status = 'open' AND escalate_user_id IS NOT NULL;
