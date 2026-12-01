// Form sửa bài (tách khỏi PostCard): nội dung, «Ai thấy bài» (CR-197 Q2), ảnh/tệp (CR-147, CR-197 mục 11).
// Chỉ gửi `media` / `audience` khi người dùng đổi; không gửi `mentionUserIds` (máy chủ giữ danh sách nhắc, R4).

import type { MediaItem, PostAudience, PostView } from "@ai/contracts/community";
import { Button } from "@ai/web-kit/ui/kit/button";
import { useEffect, useRef, useState } from "react";
import { confirmDialog } from "~/components/shared/dialog-bus";
import { useApp } from "../application/ctx";
import { audienceError, audienceSummary } from "../domain/audience";
import { needsNarrowConfirm, sameAudience } from "../domain/audience-edit";
import { draftFromFields } from "../domain/compose";
import { buildEditInput } from "../domain/edit-input";
import { t } from "../i18n";
import { AudienceField } from "./AudienceField";
import { DraftFields } from "./DraftFields";
import { EditAttachPick, EditMediaList } from "./EditMedia";
import { has } from "./PostActions";

/** Mục media giữ lại khi sửa: tệp tải lên ⇒ chỉ cần `fileId` (server điền lại, bỏ `url`); mục ngoài (url) giữ nguyên. */
export const keepRef = (m: MediaItem): MediaItem =>
  m.fileId ? { id: m.id, kind: m.kind, label: m.label, fileId: m.fileId } : m;

export function PostEditForm({ p, onClose }: { p: PostView; onClose: () => void }) {
  const { api, bump, toast, isHostViewer } = useApp();
  const [d, setD] = useState(() => draftFromFields(p.type, p.body, p.fields, p.cats));
  const edited = useRef(false); // người dùng đã sửa ⇒ bản gốc về muộn không được ghi đè
  const [media, setMedia] = useState<MediaItem[]>(() => p.media.map(keepRef));
  const [mediaDirty, setMediaDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // «Ai thấy bài»: chỉ bài của công ty mình (chủ quản), không phải bài đối tác / công ty kết nối, người xem có quyền sửa.
  const orig = p.audience;
  const showAud =
    isHostViewer && p.authorSide === "host" && p.source !== "connected" && !!orig && has(p, "edit");
  const [aud, setAud] = useState<PostAudience | undefined>(orig);
  const audDirty = showAud && !!orig && !!aud && !sameAudience(orig, aud);
  const audErr = audDirty && aud ? audienceError(aud) : null;
  // HT-52: đối tác chỉ nhận bản đã che; người đăng sửa trên bản gốc (raw) — không có ⇒ giữ bản đang xem.
  useEffect(() => {
    let live = true;
    api.getPostSource(p.id).then(
      (s) => live && !edited.current && setD(draftFromFields(p.type, s.body, s.fields, p.cats)),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [api, p.id, p.type, p.cats]);
  const change = (next: typeof d) => {
    edited.current = true;
    setD(next);
  };
  const save = async () => {
    if (saving || uploading || audErr) return;
    if (audDirty && orig && aud && needsNarrowConfirm(orig, aud)) {
      const ok = await confirmDialog({
        title: t("community.post.audienceConfirmTitle"),
        body: t("community.post.audienceConfirmBody"),
        confirmLabel: t("community.post.saveChanges"),
        cancelLabel: t("community.common.cancel"),
      });
      if (!ok) return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.updatePost(
        p.id,
        buildEditInput(p, d, {
          media: mediaDirty ? media : undefined,
          audience: audDirty ? aud : undefined,
        }),
      );
    } catch {
      setError(t("community.post.saveFailed"));
      setSaving(false);
      return;
    }
    toast(t("community.post.saved"));
    bump();
    onClose();
  };
  return (
    <div className="pbody composer">
      <textarea
        aria-label={t("community.post.editBodyLabel")}
        value={d.body}
        onChange={(e) => change({ ...d, body: e.target.value })}
      />
      {p.type !== "note" && <DraftFields draft={d} set={change} errors={{}} />}
      {showAud && aud && (
        <AudienceField
          value={aud}
          type={p.type}
          cats={p.cats}
          onChange={setAud}
          {...(orig?.mode === "cats" ? { catsLabel: audienceSummary(orig, p.type) } : {})}
        />
      )}
      <EditMediaList
        media={media}
        busy={uploading}
        onChange={(m) => {
          setMedia(m);
          setMediaDirty(true);
        }}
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
          onBusy={setUploading}
          onChange={(m) => {
            setMedia(m);
            setMediaDirty(true);
          }}
        />
        <div className="sp" />
        <Button variant="quiet" onClick={onClose} disabled={saving}>
          {t("community.common.cancel")}
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => void save()}
          disabled={saving || uploading || !!audErr}
        >
          {saving ? t("community.post.saving") : t("community.post.saveChanges")}
        </Button>
      </div>
    </div>
  );
}
