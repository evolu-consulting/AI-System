-- CR-201 · «Xoá (tạo nhầm)» nhân viên: tài khoản chỉ xoá được khi KHÔNG còn tham chiếu nào ở Hub/gói (kể cả đã xong/đã đóng).
-- `admin_rw` không đọc các bảng này (RLS hub_rw / role gói) ⇒ MỘT hàm DEFINER trả SỐ ĐẾM theo (người, loại) cho một lô người
-- (khuôn `hub.org_group_refs`, 0172). Chỉ số đếm, không nội dung. Lọc `tenant_id = p_tenant` ở mọi câu. Bảng của gói chưa cài ⇒ bỏ qua (`to_regclass`).
-- Loại: review (việc duyệt: giữ/chuyển cấp/quyết/giao/bỏ phiếu) · delegation (uỷ quyền hai chiều) · process (quy trình: người gửi, vai) ·
-- chat (hội thoại/phòng Hub) · signature (chữ ký) · contract (hợp đồng phụ trách/tạo) · task (việc) · message (tin nhắn Hợp đồng) · post (bài/bình luận/nhắc Bảng tin).
-- `n` = số nguồn (cột/bảng) còn tham chiếu người đó (≥ 1), KHÔNG phải số hàng: cờ có/không là đủ.
-- Chỉ quản trị đúng công ty (scope platform, hoặc `app.tenant_id` = p_tenant) — khác ⇒ 42501. Tham số người ≤ 1000. Chỉ đọc; không xoá dữ liệu.
CREATE OR REPLACE FUNCTION hub.staff_refs(p_tenant uuid, p_users uuid[])
RETURNS TABLE (user_id uuid, kind text, n integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  d record;
  parts text[] := ARRAY[]::text[];
BEGIN
  IF coalesce(current_setting('app.scope', true), '') <> 'platform'
     AND NULLIF(current_setting('app.tenant_id', true), '')::uuid IS DISTINCT FROM p_tenant THEN
    RAISE EXCEPTION 'staff_refs: không đúng công ty' USING ERRCODE = '42501';
  END IF;
  IF cardinality(p_users) > 1000 THEN
    RAISE EXCEPTION 'staff_refs: quá 1000 người' USING ERRCODE = '22023';
  END IF;
  FOR d IN
    SELECT * FROM (VALUES
      ('review', 'hub.review_tasks', 'claimed_by', NULL),
      ('review', 'hub.review_tasks', 'escalate_user_id', NULL),
      ('review', 'hub.review_tasks', 'decided_by', NULL),
      ('review', 'hub.review_task_assignees', 'user_id', NULL),
      ('review', 'hub.review_task_assignees', 'from_user_id', NULL),
      ('review', 'hub.review_task_assignees', 'on_behalf_of', NULL),
      ('review', 'hub.review_task_votes', 'user_id', NULL),
      ('review', 'hub.review_task_votes', 'on_behalf_of', NULL),
      ('delegation', 'hub.delegations', 'from_user_id', NULL),
      ('delegation', 'hub.delegations', 'to_user_id', NULL),
      ('process', 'hub.process_runs', 'started_by', NULL),
      ('process', 'hub.process_role_assignments', 'user_id', NULL),
      ('agent', 'hub.agent_grants', 'subject_id', 't.subject_type = ''user'' AND t.subject_id = u.id'),
      ('chat', 'hub.conversations', 'user_id', NULL),
      ('chat', 'hub.room_members', 'user_id', NULL),
      ('chat', 'hub.room_messages', 'sender_id', NULL),
      ('signature', 'hub.user_signatures', 'user_id', NULL),
      ('signature', 'hub.signature_change_grants', 'user_id', NULL),
      ('contract', 'contracts.contracts', 'owner_user_id', NULL),
      ('contract', 'contracts.contracts', 'created_by', NULL),
      ('contract', 'hub.process_defs', 'trigger', 't.trigger #>> ''{params,owner_user_id}'' = u.id::text'),
      ('contract', 'contracts.approval_flows', 'steps',
        'jsonb_path_exists(t.steps, ''$[*] ? (@.approver_user_id == $uid || @.company_signer.user_id == $uid)'', jsonb_build_object(''uid'', u.id::text))'),
      ('task', 'contracts.tasks', 'assignee_id', NULL),
      ('message', 'contracts.msg_members', 'user_id', NULL),
      ('message', 'contracts.msg_messages', 'sender_id', NULL),
      ('post', 'community.posts', 'author_user_id', NULL),
      ('post', 'community.comments', 'author_user_id', NULL),
      ('post', 'community.post_mentions', 'user_id', NULL)
    ) AS v(kind, tbl, col, pred)
  LOOP
    CONTINUE WHEN to_regclass(d.tbl) IS NULL;
    -- Cột chưa có ở bản cũ ⇒ bỏ qua (không đoán).
    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM pg_attribute a
       WHERE a.attrelid = to_regclass(d.tbl) AND a.attname = d.col AND NOT a.attisdropped);
    -- Chỉ cần CÓ hay KHÔNG: EXISTS theo từng người (dùng chỉ mục (tenant, cột)), không đếm hết hàng.
    parts := parts || format(
      'SELECT u.id AS user_id, %1$L::text AS kind, 1 AS n FROM unnest($2) AS u(id)
        WHERE EXISTS (SELECT 1 FROM %2$s t WHERE t.tenant_id = $1 AND %3$s)',
      d.kind, d.tbl, coalesce(d.pred, format('t.%I = u.id', d.col)));
  END LOOP;
  -- Gộp theo (người, loại): một người có thể xuất hiện ở nhiều cột/bảng cùng loại.
  IF cardinality(parts) = 0 THEN RETURN; END IF;
  RETURN QUERY EXECUTE 'SELECT x.user_id, x.kind, sum(x.n)::integer FROM (' || array_to_string(parts, ' UNION ALL ')
    || ') x GROUP BY x.user_id, x.kind' USING p_tenant, p_users;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION hub.staff_refs(uuid, uuid[]) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION hub.staff_refs(uuid, uuid[]) TO admin_rw;
