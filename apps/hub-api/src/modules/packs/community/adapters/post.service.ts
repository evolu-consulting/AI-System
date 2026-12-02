// CR-102 · com-c3 · service bài (T-DEP-1: route chỉ gọi service): mỗi hàm MỘT tx gói (`PackUow`, RLS người xem) với số câu
// cố định. Ném `NOT_FOUND` khi bài không thấy/không phải của bên mình; 403 loại bài sai nhãn (đối tác).
import {
  BuyFieldsSchema,
  type CreatePostInput,
  SellFieldsSchema,
  type UpdatePostInput,
} from "@ai/contracts/community";
import type { Tx } from "@ai/db";
import { AppError, appError } from "../../../../lib/errors";
import { parseWith } from "../../../../lib/http";
import type { NotifyTxRepos, PackUow } from "../../kit/public";
import {
  type Audience,
  defaultAudience,
  effectiveStatus,
  type PostAction,
  type PostType,
  partnerMayPost,
  postActions,
} from "../domain/audience.rules";
import { type Fields, storeComment, storeContent } from "../domain/content.rules";
import { mediaKindOf } from "../domain/file.rules";
import { EV_POST, postFacts } from "../domain/flow-events.rules";
import { priceChanged } from "../domain/notify.rules";
import { type Access, otherOrgNames } from "./community-access";
import { type ConnectedRow, connectedQuery, notConnected } from "./feed-connected.sql";
import { attachableFiles } from "./files.repo";
import {
  emitEvent,
  emitsEvents,
  type FlowDeps,
  moderationEnabled,
  openModeration,
  reopenModeration,
  startScreen,
  triggersEnabled,
} from "./flows.service";
import type { CommunityEvents } from "./notify.events";
import { partnerRows } from "./org.repo";
import { type FeedFilter, type FeedRaw, feedQuery, type PostRow, postById } from "./post.sql";
import { pruneForeignMentions } from "./post-mention.repo";
import { type MentionDeps, resolvePeople, saveMentions } from "./post-mention.service";
import {
  applyAction,
  editable,
  insertPost,
  type MediaIn,
  ownSource,
  postState,
  replaceChildren,
  type StateAction,
  type StateRow,
  updatePost,
} from "./post-write.repo";

type Uow = PackUow<{ tx: Tx } & NotifyTxRepos>;

/** Audience chủ quản: công ty phải là bạn bè (đối tác của tenant) — trần D2. */
function checkAudience(a: Access, aud: Audience | undefined): Audience | null {
  if (!aud) return null;
  const known = new Set(a.dir.orgs.map((o) => o.id));
  if (aud.companies.some((id) => !known.has(id))) throw appError("VALIDATION_ERROR");
  return aud;
}

/** CR-191: «Chọn công ty» chỉ nhận công ty ĐÃ KẾT NỐI (MỘT câu, trong tx của bài); khác ⇒ 400. */
async function checkTenants(tx: Tx, aud: Audience | null): Promise<void> {
  if (aud?.tenants?.length && (await notConnected(tx, aud.tenants)).length > 0)
    throw appError("VALIDATION_ERROR");
}

function mergedFields(type: PostType, cur: Fields, patch: Fields | undefined): Fields {
  const next = { ...cur, ...(patch ?? {}) };
  if (type === "sell") return parseWith(SellFieldsSchema, next) as Fields;
  if (type === "buy") return parseWith(BuyFieldsSchema, next) as Fields;
  if (patch && Object.keys(patch).length > 0) throw appError("VALIDATION_ERROR");
  return {};
}

/** Việc người xem được làm trên bài (không thấy ⇒ không gì). */
function allowedOn(st: StateRow | null, a: Access): PostAction[] {
  if (!st) return [];
  const status = effectiveStatus(st.status, new Date(st.expires_at), new Date());
  return postActions(
    { type: st.type, authorOrg: st.author_org, status, hidden: st.hidden },
    { org: a.org, isAuthor: st.author_user_id === a.who.userId, isAdmin: a.isAdmin },
  );
}

/** Review TB2: url media chỉ http(s) (chặn javascript:/data:); nhãn của đối tác che liên hệ như nội dung bài (D4). */
function safeMedia(a: Access, media: readonly MediaIn[]): MediaIn[] {
  const others = otherOrgNames(a);
  return media.map((m) => {
    const label = storeComment(m.label, others).masked.slice(0, 200);
    if (m.fileId) return { kind: m.kind, label, fileId: m.fileId.toLowerCase() }; // CR-118: url bỏ, metadata server điền
    if (m.kind === "file") throw appError("VALIDATION_ERROR");
    if (m.url !== undefined && !/^https?:\/\/\S+$/i.test(m.url)) throw appError("VALIDATION_ERROR");
    return { kind: m.kind, label, ...(m.url !== undefined ? { url: m.url } : {}) };
  });
}

/** CR-118 §11.1: gắn tệp — chỉ tệp CHÍNH MÌNH tải lên hoặc đã trên bài `postId` (MỘT câu theo tập, dưới RLS người xem).
 * Metadata (tên/mime/cỡ) + `kind` lấy từ hàng `community.files` (đã sniff), không từ client. Thiếu ⇒ 400. */
async function withFiles(
  tx: Tx,
  a: Access,
  media: MediaIn[] | null,
  postId: string | null,
): Promise<MediaIn[] | null> {
  const ids = [...new Set((media ?? []).flatMap((m) => (m.fileId ? [m.fileId] : [])))];
  if (!media || ids.length === 0) return media;
  const rows = await attachableFiles(tx, a.who.tenantId, ids, a.who.userId, postId);
  const byId = new Map(rows.map((f) => [f.id, f]));
  return media.map((m) => {
    if (!m.fileId) return m;
    const f = byId.get(m.fileId);
    if (!f) throw appError("VALIDATION_ERROR");
    const { name, mime, size } = f;
    return { kind: mediaKindOf(mime), label: m.label, fileId: f.id, name, mime, size };
  });
}

/** Tên hiển thị trong chuông: đối tác = "Công ty · Tên"; chủ quản = tên. */
const actorName = (a: Access): string => {
  const org = a.org === null ? null : a.dir.orgs.find((o) => o.id === a.org)?.name;
  return org ? `${org} · ${a.dir.userName}` : a.dir.userName;
};

const found = (r: PostRow | null): PostRow => {
  if (!r) throw appError("NOT_FOUND");
  return r;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** CR-191 · bảng tin gộp có kèm bài công ty đã kết nối? Chỉ người nội bộ, bài đang hiệu lực, không lọc theo thứ chỉ bài mình có
 * (của tôi, người đăng, nhóm hàng, khu vực, từ khoá — hàm kết nối không lọc các thứ đó), không lọc «chỉ công ty mình». */
export function withConnected(a: Access, f: FeedFilter): boolean {
  return (
    a.org === null &&
    f.tab !== "archived" &&
    !f.mine &&
    f.source !== "own" &&
    f.authorUser === null &&
    f.cat === null &&
    f.area === null &&
    f.q === null &&
    f.author !== "host" &&
    (f.author === null || UUID_RE.test(f.author)) // `authorOrgId` không phải uuid ⇒ không có bài kết nối (không 500)
  );
}

/** `GET /feed`: MỘT tx, số câu cố định — bài công ty mình (RLS, xin limit+1) + bài công ty đã kết nối (DEFINER, xin limit+1). */
export const feed = (
  uow: Uow,
  a: Access,
  f: FeedFilter,
): Promise<{ own: FeedRaw; connected: ConnectedRow[] }> =>
  uow.tenant(a.who, async ({ tx }) => {
    const own = await feedQuery(tx, a.who.tenantId, f);
    const connected = withConnected(a, f)
      ? await connectedQuery(tx, {
          cursor: f.cursor,
          take: f.limit + 1,
          type: f.tab === "all" || f.tab === "archived" ? null : f.tab,
          source: f.author,
        })
      : [];
    return { own, connected };
  });

/** Tạo bài; `contactDetected` = nhắc người đăng (HT-54). */
export async function create(
  uow: Uow,
  a: Access,
  input: CreatePostInput,
  events?: CommunityEvents,
  flows?: FlowDeps,
  mention?: MentionDeps,
): Promise<{ row: PostRow; contactDetected: boolean }> {
  const audience =
    a.org === null ? (checkAudience(a, input.audience) ?? defaultAudience(input.type)) : null;
  const content = storeContent(
    { title: input.title, body: input.body, fields: input.fields as Fields },
    otherOrgNames(a),
  );
  const people = await resolvePeople(mention, a, input.mentionUserIds); // CR-145: danh bạ MỘT câu, ngoài tx
  const moderated = await moderationEnabled(flows, a.who.tenantId);
  const trig = await triggersEnabled(flows, a.who.tenantId); // CR-122: bật ⇒ sự kiện `post.created` thay agent screen của khe cũ
  const row = await uow.tenant(a.who, async ({ tx }) => {
    if (a.org !== null) {
      const me = (await partnerRows(tx, [a.org]))[0];
      if (!partnerMayPost(input.type, me?.labels ?? []))
        throw new AppError("POST_TYPE_FORBIDDEN", 403, "Post type not allowed for your company");
    }
    await checkTenants(tx, audience);
    const id = await insertPost(tx, {
      tenantId: a.who.tenantId,
      userId: a.who.userId,
      authorName: a.dir.userName,
      org: a.org,
      type: input.type,
      content,
      cats: input.cats,
      audience,
    });
    await replaceChildren(
      tx,
      { tenantId: a.who.tenantId, postId: id },
      content.fields.raw,
      await withFiles(tx, a, safeMedia(a, input.media), null),
    );
    if (people.length > 0) await saveMentions(tx, a, id, people); // CR-145: 422 ⇒ rollback cả bài
    // CR-120: khe duyệt bài có def ⇒ mở lượt trong CÙNG tx (bài ẩn với người khác tới khi duyệt)
    if (moderated) await openModeration(tx, id);
    if (emitsEvents(flows))
      await emitEvent(
        tx,
        a.who,
        EV_POST,
        id,
        postFacts({ type: input.type, author_org: a.org }),
        trig,
      );
    return postById(tx, id);
  });
  const post = found(row);
  if (moderated && flows) {
    // agent `screen` chạy nền; chuông bài mới phát khi được duyệt. Cờ flow bật ⇒ flow quyết (OutcomeHandler), không chạy screen cũ.
    if (!trig) startScreen(flows, a.who, post.id);
    return { row: post, contactDetected: content.contactDetected };
  }
  // review Cao-1: chuông phát SAU commit (không giữ kết nối tx trong lúc hỏi chủ quản / sổ SHT)
  await events?.emitNewPost({
    tenantId: a.who.tenantId,
    postId: post.id,
    type: input.type,
    authorOrg: a.org,
    authorUserId: a.who.userId,
    actorName: actorName(a),
    titleMasked: content.title.masked,
    ...(content.fields.raw.product ? { product: content.fields.raw.product } : {}),
  });
  // CR-145: chuông «nhắc bạn» sau commit (bài chờ duyệt: gửi lúc được duyệt — `onApproved`)
  await events?.emitPostMentions({
    tenantId: a.who.tenantId,
    postId: post.id,
    actor: { userId: a.who.userId, name: actorName(a) },
    titleMasked: content.title.masked,
    userIds: people.map((p) => p.id),
  });
  return { row: post, contactDetected: content.contactDetected };
}

export async function update(
  uow: Uow,
  a: Access,
  id: string,
  input: UpdatePostInput,
  events?: CommunityEvents,
  flows?: FlowDeps,
  mention?: MentionDeps,
): Promise<PostRow> {
  const people =
    input.mentionUserIds === undefined
      ? null
      : await resolvePeople(mention, a, input.mentionUserIds);
  const narrowed = input.audience !== undefined && !people; // soát #1
  const moderated = await moderationEnabled(flows, a.who.tenantId);
  const { row, priceEdit, reopened, added, titleMasked } = await uow.tenant(
    a.who,
    async ({ tx }) => {
      const cur = await editable(tx, id, { org: a.org, userId: a.who.userId });
      if (!cur) throw appError("NOT_FOUND");
      const fields = mergedFields(cur.type, cur.fields_raw, input.fields);
      const content = storeContent(
        { title: input.title ?? cur.title_raw, body: input.body ?? cur.body_raw, fields },
        otherOrgNames(a),
      );
      const audience = checkAudience(a, input.audience);
      await checkTenants(tx, audience);
      await updatePost(tx, id, content, { cats: input.cats ?? null, audience });
      // soát #1: thu hẹp «Ai thấy bài» mà không gửi lại danh sách nhắc ⇒ bỏ người công ty kết nối không còn thấy bài
      await pruneForeignMentions(tx, id, narrowed);
      await replaceChildren(
        tx,
        { tenantId: a.who.tenantId, postId: id },
        content.fields.raw,
        await withFiles(tx, a, input.media ? safeMedia(a, input.media) : null, id),
      );
      const priceEdit =
        cur.type === "sell" && priceChanged(cur.fields_raw.price, content.fields.raw.price)
          ? {
              tenantId: a.who.tenantId,
              postId: id,
              authorOrg: cur.author_org,
              actorName: actorName(a),
              titleMasked: content.title.masked,
              price: content.fields.raw.price ?? "",
            }
          : null;
      // CR-120: sửa tiêu đề/nội dung/tệp khi khe duyệt bật ⇒ mở lại lượt duyệt trong CÙNG tx (không đi vòng qua duyệt)
      // CR-145: sửa danh sách người được nhắc (thay toàn bộ); chỉ người MỚI được báo
      const added = people ? await saveMentions(tx, a, id, people) : [];
      const changed =
        content.title.raw !== cur.title_raw ||
        content.body.raw !== cur.body_raw ||
        input.media != null ||
        added.length > 0;
      const reopened = moderated && changed && (await reopenModeration(tx, id));
      return {
        row: await postById(tx, id),
        priceEdit,
        reopened,
        added,
        titleMasked: content.title.masked,
      };
    },
  );
  if (reopened && flows) startScreen(flows, a.who, id);
  // review TB-2: chuông sửa giá phát SAU commit (không mở tx lồng khi đang giữ tx của bài)
  if (priceEdit) await events?.emitPriceEdited(priceEdit);
  // CR-145: bài đang chờ duyệt (vừa mở lại lượt) ⇒ chuông gửi lúc được duyệt; bài đã đăng ⇒ báo ngay người mới
  if (added.length > 0 && !reopened)
    await events?.emitPostMentions({
      tenantId: a.who.tenantId,
      postId: id,
      actor: { userId: a.who.userId, name: actorName(a) },
      titleMasked,
      userIds: added,
    });
  return found(row);
}

/** Thao tác một bước; xoá ⇒ null. Việc không có trong `postActions` ⇒ 404 (không lộ tồn tại). */
export function act(uow: Uow, a: Access, id: string, action: StateAction): Promise<PostRow | null> {
  return uow.tenant(a.who, async ({ tx }) => {
    if (!allowedOn(await postState(tx, id), a).includes(action)) throw appError("NOT_FOUND");
    if ((await applyAction(tx, id, action)) !== 1) throw appError("NOT_FOUND");
    return action === "delete" ? null : found(await postById(tx, id));
  });
}

export const source = (uow: Uow, a: Access, id: string) =>
  uow.tenant(a.who, ({ tx }) => ownSource(tx, id, a.who.userId));

export const state = (uow: Uow, a: Access, id: string) =>
  uow.tenant(a.who, ({ tx }) => postState(tx, id));
