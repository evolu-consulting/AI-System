// CR-196 · lát (10) · «Việc»: kit đọc hộ gói contracts phần `admin.*` (role gói không đọc — D-06) bằng MỘT câu mỗi lời gọi, ĐỌC MỖI REQUEST
// (BR-NQ-7: không cache, không lấy từ token). Một câu gộp: mức Việc (`admin.user_area_levels`), người xem có là trưởng phòng không,
// tên + «đã nghỉ» của các người cần hiện, thành viên các phòng người xem làm trưởng (để biết «trưởng phòng của người làm») và, tuỳ tab,
// danh sách thành viên một phòng. `tenant_id` tường minh (Luật 4c); scope user của người gọi.
import type { Db } from "@ai/db";
import { withHubScope } from "@ai/db/hub-scope";
import { sql } from "drizzle-orm";
import type { PackWho } from "../application/ports";

export type WorkPersonInfo = { name: string; left: boolean };
export type WorkDirFacts = {
  /** `admin.company_roles.task_level` (`own|assign|all`); `null` = người chưa có nhóm. */
  level: string | null;
  isDepartmentHead: boolean;
  /** Mọi thành viên (trừ chính người xem không cần phân biệt) của các phòng người xem làm trưởng, GIAO với `personIds`. */
  headed: ReadonlySet<string>;
  /** Thành viên theo `scope` (tab «Việc của phòng»: các phòng mình làm trưởng; «Việc cả công ty» lọc phòng: phòng đó). */
  members: readonly string[];
  /** Người trong `personIds` là nhân viên NỘI BỘ của công ty (kể cả đã nghỉ). Người vắng = không thuộc công ty. */
  people: ReadonlyMap<string, WorkPersonInfo>;
};
export type WorkDirScope = "none" | "headed" | { departmentId: string };

type Row = {
  level: string | null;
  is_head: boolean;
  people: { id: string; name: string; left: boolean }[];
  headed: string[];
  members: string[];
};

/** Nhân viên «đang làm»: còn hoạt động và không bị công ty khoá (một nguồn cho cả hai câu SQL dưới). */
const ACTIVE = sql`(x.active and not x.locked_by_tenant)`;
/** Trần danh sách Người làm: công ty vượt 1000 người đang làm sẽ bị cắt A→Z (chưa có công ty nào gần mức này; cần tìm kiếm khi tới). */
const ASSIGNEES_MAX = 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const workDirectoryOf =
  (db: Db) =>
  async (
    who: PackWho,
    personIds: readonly string[],
    scope: WorkDirScope = "none",
  ): Promise<WorkDirFacts> => {
    const ids = `{${[...new Set(personIds)].filter((x) => UUID.test(x)).join(",")}}`;
    const mode = scope === "none" ? "none" : scope === "headed" ? "headed" : "dept";
    const dept = typeof scope === "object" ? scope.departmentId : null;
    const t = who.tenantId;
    const u = who.userId;
    const [r] = await withHubScope(db, { kind: "user", tenantId: t, userId: u }, (tx) =>
      tx.execute<Row>(sql`select
        (select l.task from admin.user_area_levels(${t}::uuid, ${u}::uuid) l limit 1) as level,
        exists (select 1 from admin.departments d where d.tenant_id = ${t}::uuid and d.head_user_id = ${u}::uuid) as is_head,
        coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.display_name,
            'left', not ${ACTIVE}))
          from admin.users x where x.tenant_id = ${t}::uuid and x.kind = 'internal' and x.id = any(${ids}::uuid[])), '[]'::jsonb) as people,
        coalesce((select array_agg(distinct gm.user_id) from admin.departments d
          join admin.group_members gm on gm.tenant_id = d.tenant_id and gm.group_id = d.group_id
          where d.tenant_id = ${t}::uuid and d.head_user_id = ${u}::uuid), '{}') as headed,
        case when ${mode}::text = 'none' then '{}'::uuid[] else coalesce((select array_agg(distinct gm.user_id)
          from admin.departments d join admin.group_members gm on gm.tenant_id = d.tenant_id and gm.group_id = d.group_id
          where d.tenant_id = ${t}::uuid
            and case when ${mode}::text = 'headed' then d.head_user_id = ${u}::uuid else d.group_id = ${dept}::uuid end), '{}') end as members`),
    );
    return {
      level: r?.level ?? null,
      isDepartmentHead: r?.is_head === true,
      headed: new Set(r?.headed ?? []),
      members: r?.members ?? [],
      people: new Map((r?.people ?? []).map((p) => [p.id, { name: p.name, left: p.left }])),
    };
  };

/** Ô «Người làm» của hộp «Giao việc»: mọi nhân viên NỘI BỘ đang làm của công ty (A→Z), tối đa 1000. Đọc mỗi request, một câu. */
export const workAssigneesOf =
  (db: Db) =>
  async (who: PackWho): Promise<{ id: string; name: string }[]> => {
    const rows = await withHubScope(
      db,
      { kind: "user", tenantId: who.tenantId, userId: who.userId },
      (tx) =>
        tx.execute<{
          id: string;
          name: string;
        }>(sql`select x.id, x.display_name as name from admin.users x
        where x.tenant_id = ${who.tenantId}::uuid and x.kind = 'internal' and ${ACTIVE}
        order by x.display_name, x.id limit ${ASSIGNEES_MAX}`),
    );
    return [...rows];
  };
