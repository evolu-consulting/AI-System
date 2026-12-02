-- CR-196 · đợt B · lát (9) · «Việc» giao nhau trong công ty (BR-GV-1…9, BR-QV-1…6, BR-NG-2). CHỈ THÊM, chạy lại được; không đổi bảng cũ.
-- · `tasks`: một việc = một người giao, MỘT người làm, một hạn (kiểu `date`, ngày lịch giờ VN). 3 trạng thái + «Đã huỷ» (không xoá, BR-QV-5).
--   `version` chống ghi đè đồng thời (repo: `WHERE version = $n`); `last_reminded_at` là mốc nhắc gần nhất (BR-QV-3: 4 giờ, repo kiểm bằng một UPDATE có điều kiện).
-- · `task_files`: nối việc ↔ `contracts.files` sẵn có. Tối đa 5 tệp/việc (BR-GV-1) bằng `slot 1..5` + UNIQUE(task_id, slot): đúng cả khi hai request chạy cùng lúc, không cần trigger.
-- · `task_events`: lịch sử CHỈ THÊM (BR-GV-9, D10): ai, lúc nào, loại thao tác, danh sách thay đổi cũ → mới. Role ứng dụng bị thu UPDATE/DELETE/TRUNCATE.
-- RLS: policy tenant (`secure_table`) + RESTRICTIVE «chỉ người nội bộ» (`viewer_ext_org() IS NULL`): user `kind=external` (đối tác) KHÔNG BAO GIỜ thấy (BR-GV-8).
-- Quyền xem mọi việc trong công ty cho mọi nhân viên (Q1) = chỉ cách ly tenant/đối tác ở RLS; quyền SỬA kiểm ở luật + repo (lát 10).
-- Không FK sang admin.users (khác schema; role gói không có quyền). FK trong schema `contracts` theo khuôn (id, tenant_id) như 0106/0107.
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS contracts.tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  assigner_id uuid NOT NULL,
  assignee_id uuid NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'todo',
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  done_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid,
  last_reminded_at timestamptz,
  CONSTRAINT tasks_pkey PRIMARY KEY (id),
  CONSTRAINT tasks_id_tenant_uq UNIQUE (id, tenant_id),
  CONSTRAINT tasks_title_ck CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  CONSTRAINT tasks_description_ck CHECK (char_length(description) <= 2000),
  CONSTRAINT tasks_status_ck CHECK (status IN ('todo', 'doing', 'done', 'cancelled')),
  CONSTRAINT tasks_done_ck CHECK ((status = 'done') = (done_at IS NOT NULL)),
  CONSTRAINT tasks_cancel_ck CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL) AND (cancelled_at IS NULL) = (cancelled_by IS NULL)),
  CONSTRAINT tasks_version_ck CHECK (version >= 1)
);
--> statement-breakpoint
-- Lọc theo trạng thái + ô số (Đang chờ, Trễ hạn = đếm theo khoảng status/hạn) của tab «Việc được giao» và «Việc của phòng» (assignee = ANY(thành viên phòng)).
CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON contracts.tasks (tenant_id, assignee_id, status, due_date, id);
--> statement-breakpoint
-- Như trên cho tab «Tôi đã giao» — KHÔNG gồm việc tự giao cho mình (assignee <> assigner; việc tự giao đã ở «Việc được giao», G2). EXISTS «đã từng giao» cũng dùng chỉ mục này.
CREATE INDEX IF NOT EXISTS tasks_assigner_idx ON contracts.tasks (tenant_id, assigner_id, status, due_date, id) WHERE assignee_id <> assigner_id;
--> statement-breakpoint
-- Tab «Việc cả công ty»: lọc theo trạng thái và ô số toàn công ty.
CREATE INDEX IF NOT EXISTS tasks_status_idx ON contracts.tasks (tenant_id, status, due_date, id);
--> statement-breakpoint
-- Danh sách MẶC ĐỊNH (ẩn việc đã huỷ, BR-QV-5): ORDER BY (status = 'done'), due_date, id — việc Xong xuống CUỐI (bản mẫu), con trỏ 20 dòng (done, hạn, id) duyệt đúng thứ tự index, không Sort.
CREATE INDEX IF NOT EXISTS tasks_assignee_list_idx ON contracts.tasks (tenant_id, assignee_id, (status = 'done'), due_date, id) WHERE status <> 'cancelled';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_assigner_list_idx ON contracts.tasks (tenant_id, assigner_id, (status = 'done'), due_date, id) WHERE status <> 'cancelled' AND assignee_id <> assigner_id;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_list_idx ON contracts.tasks (tenant_id, (status = 'done'), due_date, id) WHERE status <> 'cancelled';
--> statement-breakpoint
-- Ô số «Xong tuần này» của người giao: chỉ việc Xong, theo mốc xong.
CREATE INDEX IF NOT EXISTS tasks_assigner_done_idx ON contracts.tasks (tenant_id, assigner_id, done_at) WHERE status = 'done' AND assignee_id <> assigner_id;
--> statement-breakpoint
SELECT packs.secure_table('contracts', 'tasks');
--> statement-breakpoint
-- BR-QV-5: việc đã huỷ KHÔNG xoá. Role ứng dụng không DELETE được; chủ bảng (tenant-purge) xoá lịch sử trước rồi mới xoá việc (FK RESTRICT từ task_events).
REVOKE DELETE ON contracts.tasks FROM contracts_rw;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS contracts.task_files (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  task_id uuid NOT NULL,
  file_id uuid NOT NULL,
  slot smallint NOT NULL,
  added_by uuid NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_files_pkey PRIMARY KEY (id),
  CONSTRAINT task_files_file_uq UNIQUE (task_id, file_id),
  CONSTRAINT task_files_slot_uq UNIQUE (task_id, slot),
  CONSTRAINT task_files_slot_ck CHECK (slot BETWEEN 1 AND 5),
  CONSTRAINT task_files_task_fk FOREIGN KEY (task_id, tenant_id) REFERENCES contracts.tasks (id, tenant_id) ON DELETE CASCADE,
  CONSTRAINT task_files_file_fk FOREIGN KEY (file_id, tenant_id) REFERENCES contracts.files (id, tenant_id) ON DELETE RESTRICT
);
--> statement-breakpoint
-- FK RESTRICT sang `files`: tệp đã đính vào việc không xoá được; tra ngược «tệp này của việc nào».
CREATE INDEX IF NOT EXISTS task_files_file_idx ON contracts.task_files (tenant_id, file_id);
--> statement-breakpoint
SELECT packs.secure_table('contracts', 'task_files');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS contracts.task_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  tenant_id uuid NOT NULL,
  task_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  kind text NOT NULL,
  changes jsonb NOT NULL DEFAULT '[]',
  at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_events_pkey PRIMARY KEY (id),
  CONSTRAINT task_events_id_tenant_uq UNIQUE (id, tenant_id),
  CONSTRAINT task_events_task_fk FOREIGN KEY (task_id, tenant_id) REFERENCES contracts.tasks (id, tenant_id) ON DELETE RESTRICT,
  CONSTRAINT task_events_kind_ck CHECK (kind IN ('created', 'status', 'edit', 'reassign', 'remind', 'cancel', 'offboard')),
  CONSTRAINT task_events_changes_ck CHECK (jsonb_typeof(changes) = 'array' AND octet_length(changes::text) <= 8192)
);
--> statement-breakpoint
-- Lịch sử của một việc, cũ → mới.
CREATE INDEX IF NOT EXISTS task_events_task_idx ON contracts.task_events (tenant_id, task_id, id);
--> statement-breakpoint
SELECT packs.secure_table('contracts', 'task_events');
--> statement-breakpoint
-- BR-GV-9: lịch sử chỉ thêm. Không ai (kể cả quản lý mọi việc) sửa hay xoá được.
REVOKE UPDATE, DELETE, TRUNCATE ON contracts.task_events FROM contracts_rw;
--> statement-breakpoint
-- BR-GV-8: đối tác (user ngoài) không bao giờ thấy hay ghi 3 bảng này. Việc nền (không có user) và nhân viên nội bộ qua.
DROP POLICY IF EXISTS tasks_internal ON contracts.tasks;
--> statement-breakpoint
CREATE POLICY tasks_internal ON contracts.tasks AS RESTRICTIVE FOR ALL TO contracts_rw
  USING ((SELECT packs.viewer_ext_org()) IS NULL) WITH CHECK ((SELECT packs.viewer_ext_org()) IS NULL);
--> statement-breakpoint
DROP POLICY IF EXISTS task_files_internal ON contracts.task_files;
--> statement-breakpoint
CREATE POLICY task_files_internal ON contracts.task_files AS RESTRICTIVE FOR ALL TO contracts_rw
  USING ((SELECT packs.viewer_ext_org()) IS NULL) WITH CHECK ((SELECT packs.viewer_ext_org()) IS NULL);
--> statement-breakpoint
DROP POLICY IF EXISTS task_events_internal ON contracts.task_events;
--> statement-breakpoint
CREATE POLICY task_events_internal ON contracts.task_events AS RESTRICTIVE FOR ALL TO contracts_rw
  USING ((SELECT packs.viewer_ext_org()) IS NULL) WITH CHECK ((SELECT packs.viewer_ext_org()) IS NULL);
