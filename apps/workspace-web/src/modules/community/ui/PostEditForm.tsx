// Form sửa bài (tách khỏi PostCard): nội dung, «Ai thấy bài» (CR-197 Q2), ảnh/tệp (CR-147, CR-197 mục 11).
// Chỉ gửi `media` / `audience` khi người dùng đổi so với bản chụp lúc mở; không gửi `mentionUserIds` (máy chủ giữ danh sách nhắc, R4).

import type { MediaItem, PostAudience, PostView } from "@ai/contracts/community";
import { Button } from "@ai/web-kit/ui/kit/button";
import { useLayoutEffect, useRef, useState } from "react";
import { confirmDialog } from "~/components/shared/dialog-bus";
import { useApp } from "../application/ctx";
import { audienceError, audienceSummary } from "../domain/audience";
import { draftFromFields } from "../domain/compose";
import { audienceChangedByOthers, audienceToSend, settleAudience } from "../domain/edit-guard";
import { buildEditInput } from "../domain/edit-input";
import { mediaChanged, mergeUpload } from "../domain/edit-media";
import { t } from "../i18n";
import { AudienceField } from "./AudienceField";
import { DraftFields } from "./DraftFields";
import { EditAttachPick, EditMediaList } from "./EditMedia";
import { has } from "./PostActions";
import { useEditSource } from "./useEditSource";

/** Mục media giữ lại khi sửa: tệp tải lên ⇒ chỉ cần `fileId` (server điền lại, bỏ `url`); mục ngoài (url) giữ nguyên. */
export const keepRef = (m: MediaItem): MediaItem =>
  m.fileId ? { id: m.id, kind: m.kind, label: m.label, fileId: m.fileId } : m;

const ask = (kind: "narrow" | "concurrent") => {
  const k = kind === "narrow" ? "audienceConfirm" : "audienceConcurrent";
  return confirmDialog({
    title: t(`community.post.${k}Title`),
    body: t(`community.post.${k}Body`),
    confirmLabel: t("community.post.saveChanges"),
    cancelLabel: t("community.common.cancel"),
  });
};

export function PostEditForm({ p, onClose }: { p: PostView; onClose: () => void }) {
  const { api, bump, toast, isHostViewer } = useApp();
  const [d, setD] = useState(() => draftFromFields(p.type, p.body, p.fields, p.cats));
  const snapMedia = useRef(p.media.map(keepRef)); // bản chụp lúc mở form
  const [media, setMedia] = useState<MediaItem[]>(snapMedia.current);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const lock = useRef(false); // khoá chống gửi hai lần: bật TRƯỚC khi hỏi xác nhận
  const [error, setError] = useState<string | null>(null);
  const snapAud = useRef(p.audience); // bản chụp lúc mở form; `p.audience` = giá trị mới nhất
  const snap = snapAud.current;
  const showAud =
    isHostViewer && p.authorSide === "host" && p.source !== "connected" && !!snap && has(p, "edit");
  const [aud, setAud] = useState<PostAudience | undefined>(snap);
  const latestAud = useRef(p.audience); // giá trị mới nhất trong dữ liệu bài, cập nhật ngay khi render được commit
  useLayoutEffect(() => {
    latestAud.current = p.audience;
  }, [p.audience]);
  const src = useEditSource(p, (s) => setD(draftFromFields(p.type, s.body, s.fields, p.cats)));
  const plan =
    showAud && snap && aud && p.audience
      ? audienceToSend({ snap, latest: p.audience, current: aud })
      : { send: undefined, confirm: "none" as const };
  const audErr = plan.send ? audienceError(plan.send) : null;
  const locked = saving || src.state !== "ready";
  const save = async () => {
    if (lock.current || uploading || audErr || src.state !== "ready") return;
    lock.current = true;
    setSaving(true);
    try {
      let send: PostAudience | undefined;
      if (showAud && snap && aud) {
        const r = await settleAudience({
          snap,
          current: aud,
          getLatest: () => latestAud.current ?? snap,
          ask,
        });
        if (!r.ok) return;
        send = r.send;
      }
      setError(null);
      const media2 = mediaChanged(snapMedia.current, media) ? media : undefined;
      // KHÔNG await việc khác giữa kiểm lại cuối cùng và lệnh gửi
      await api.updatePost(p.id, buildEditInput(p, d, { media: media2, audience: send }));
      toast(t("community.post.saved"));
      bump();
      onClose();
    } catch {
      setError(t("community.post.saveFailed"));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };
  return (
    <div className="pbody composer">
      {src.state === "loading" && (
        <div className="meta" role="status" data-testid="edit-source-loading">
          {t("community.post.sourceLoading")}
        </div>
      )}
      {src.state === "error" && (
        <div className="meta" role="alert" data-testid="edit-source-error">
          {t("community.post.sourceFailed")}{" "}
          <Button variant="outline" size="sm" data-testid="edit-source-retry" onClick={src.retry}>
            {t("community.composer.retry")}
          </Button>
        </div>
      )}
      <fieldset className="editlock" disabled={locked}>
        <textarea
          aria-label={t("community.post.editBodyLabel")}
          value={d.body}
          onChange={(e) => setD({ ...d, body: e.target.value })}
        />
        {p.type !== "note" && <DraftFields draft={d} set={setD} errors={{}} />}
        {showAud && aud && (
          <AudienceField
            value={aud}
            type={p.type}
            cats={p.cats}
            onChange={setAud}
            {...(snap?.mode === "cats" ? { catsLabel: audienceSummary(snap, p.type) } : {})}
          />
        )}
        {showAud && snap && p.audience && audienceChangedByOthers(snap, p.audience) && (
          <div className="meta" role="status" data-testid="edit-aud-changed">
            {t("community.post.audienceChangedNote", { now: audienceSummary(p.audience, p.type) })}
          </div>
        )}
      </fieldset>
      <EditMediaList
        media={media}
        busy={uploading}
        locked={locked || uploading}
        onChange={setMedia}
      />
      {error && (
        <div className="meta" role="alert" data-testid="edit-error">
          {error}
        </div>
      )}
      <div className="cbar">
        <EditAttachPick
          media={media}
          busy={uploading}
          locked={locked}
          onBusy={setUploading}
          onUploaded={(before, after) => setMedia((cur) => mergeUpload(cur, before, after))}
        />
        <div className="sp" />
        <Button variant="quiet" onClick={onClose} disabled={saving}>
          {t("community.common.cancel")}
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => void save()}
          disabled={locked || uploading || !!audErr}
        >
          {saving ? t("community.post.saving") : t("community.post.saveChanges")}
        </Button>
      </div>
    </div>
  );
}
