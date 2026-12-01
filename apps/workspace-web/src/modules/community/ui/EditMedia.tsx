// CR-197 · mục 11 · tệp đính kèm khi SỬA bài: ảnh THẬT (qua `api.fileObjectUrl`) xem trước một lần, × gỡ từng mục, nút 📎 trong hàng Huỷ/Lưu.
// Không dùng `DraftAttachments` (chung với hộp đăng bài). Object URL được thu hồi khi gỡ ảnh, đóng form, gỡ component và khi về muộn.
import type { MediaItem } from "@ai/contracts/community";
import { attachPickLabels } from "@ai/web-kit/attach-layout";
import { AttachPickButton } from "@ai/web-kit/ui/AttachDropzone";
import { FileText, ImageOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { uploadFiles } from "../application/attach";
import { useApp } from "../application/ctx";
import { t } from "../i18n";

const revoke = (u: string | null) => {
  if (u?.startsWith("blob:")) URL.revokeObjectURL(u);
};

/** URL ảnh thật của một tệp; thu hồi khi đổi/gỡ, và thu hồi ngay nếu về sau khi đã gỡ. */
function useImageUrl(fileId: string | undefined): { url: string | null; failed: boolean } {
  const { api } = useApp();
  const [s, setS] = useState<{ url: string | null; failed: boolean }>({ url: null, failed: false });
  useEffect(() => {
    if (!fileId) return;
    let alive = true;
    let made: string | null = null;
    setS({ url: null, failed: false });
    api.fileObjectUrl(fileId).then(
      (u) => {
        if (alive) {
          made = u;
          setS({ url: u, failed: false });
        } else revoke(u);
      },
      () => alive && setS({ url: null, failed: true }),
    );
    return () => {
      alive = false;
      revoke(made);
    };
  }, [api, fileId]);
  return s;
}

const X_BTN = { minWidth: 44, minHeight: 44 } as const;

function RemoveBtn({
  m,
  onRemove,
  locked,
}: {
  m: MediaItem;
  onRemove: (id: string) => void;
  locked: boolean;
}) {
  const name = m.name ?? m.label;
  const label = t("community.post.editRemoveMedia", { name });
  return (
    <button
      type="button"
      className="editmedia-x"
      data-testid="edit-attach-remove"
      aria-label={label}
      title={label}
      style={X_BTN}
      disabled={locked}
      onClick={() => onRemove(m.id)}
    >
      <X size={14} aria-hidden="true" />
    </button>
  );
}

type ItemProps = { m: MediaItem; onRemove: (id: string) => void; locked: boolean };

function ImageItem({ m, onRemove, locked }: ItemProps) {
  const { url, failed } = useImageUrl(m.fileId);
  const name = m.name ?? m.label;
  return (
    <li className="editmedia-img" data-testid="edit-attach-image" title={name}>
      {url ? (
        <img src={url} alt={name} decoding="async" />
      ) : (
        <span className="editmedia-ph" title={failed ? t("community.post.editImageFailed") : name}>
          <ImageOff size={20} aria-hidden="true" />
          <small>{failed ? `${t("community.post.editImageFailed")} · ${name}` : name}</small>
        </span>
      )}
      <RemoveBtn m={m} onRemove={onRemove} locked={locked} />
    </li>
  );
}

function FileItem({ m, onRemove, locked }: ItemProps) {
  return (
    <li className="editmedia-file" data-testid="edit-attach-file">
      <FileText size={16} aria-hidden="true" />
      <span className="nm">{m.name ?? m.label}</span>
      <RemoveBtn m={m} onRemove={onRemove} locked={locked} />
    </li>
  );
}

/** Danh sách ảnh/tệp đang giữ khi sửa (ảnh có `fileId` ⇒ ô ảnh; video, mục url cũ, tệp khác ⇒ dòng có tên + ×). */
export function EditMediaList({
  media,
  busy,
  locked,
  onChange,
}: {
  media: MediaItem[];
  busy: boolean;
  locked: boolean;
  onChange: (m: MediaItem[]) => void;
}) {
  if (media.length === 0 && !busy) return null;
  const remove = (id: string) => onChange(media.filter((x) => x.id !== id));
  return (
    <div data-testid="edit-attach">
      <ul className="editmedia" data-testid="edit-attach-list">
        {media.map((m) =>
          m.kind === "image" && m.fileId ? (
            <ImageItem key={m.id} m={m} onRemove={remove} locked={locked} />
          ) : (
            <FileItem key={m.id} m={m} onRemove={remove} locked={locked} />
          ),
        )}
      </ul>
      {busy && (
        <div className="meta" role="status" data-testid="edit-attach-busy">
          {t("community.composer.uploading")}
        </div>
      )}
    </div>
  );
}

/** Nút 📎 (không viền) đặt trong hàng Huỷ / Lưu; cùng luật tải lên như ô đăng (loại, cỡ, số lượng do `uploadFiles` kiểm). */
export function EditAttachPick({
  media,
  busy,
  locked,
  onBusy,
  onUploaded,
}: {
  media: MediaItem[];
  busy: boolean;
  locked: boolean;
  onBusy: (b: boolean) => void;
  /** `before` = danh sách lúc bấm tải; `after` = kết quả tính trên danh sách đó (cha ghép vào danh sách mới nhất). */
  onUploaded: (before: MediaItem[], after: MediaItem[]) => void;
}) {
  const { api, toast } = useApp();
  const add = async (files: File[]) => {
    if (files.length === 0) return;
    onBusy(true);
    try {
      const r = await uploadFiles(api, files, media);
      for (const n of r.notices)
        toast(t(n.key, n.params) + (n.retry ? ` ${t(n.retry.key, n.retry.params)}` : ""));
      onUploaded(media, r.media);
    } finally {
      onBusy(false);
    }
  };
  return (
    <AttachPickButton
      labels={attachPickLabels(t, "community.composer.attachPick")}
      check={false}
      className="editmedia-pick"
      testId="edit-attach-btn"
      inputTestId="edit-attach-input"
      disabled={busy || locked}
      onFiles={(files) => void add(files)}
    />
  );
}
