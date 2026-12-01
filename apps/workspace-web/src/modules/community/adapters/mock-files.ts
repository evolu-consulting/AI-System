// CR-118 · COM-FR-37 · tệp đính kèm ở chế độ mẫu (dev/e2e không backend): giữ object URL theo id trong phiên.
import type { CommunityApi } from "../application/ports";

export function fileMock(): Pick<CommunityApi, "uploadFile" | "downloadFile" | "fileObjectUrl"> {
  // Giữ `File`; mỗi lần tạo URL mới (như bản thật: bộ hiển thị thu hồi URL khi gỡ ảnh).
  const files = new Map<string, File>();
  return {
    uploadFile: async (file) => {
      const id = crypto.randomUUID();
      files.set(id, file);
      return {
        id,
        name: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
      };
    },
    downloadFile: async (fileId) => {
      const f = files.get(fileId);
      if (f) window.open(URL.createObjectURL(f), "_blank", "noopener");
    },
    fileObjectUrl: async (fileId) => {
      const f = files.get(fileId);
      if (!f) throw new Error("not found");
      return URL.createObjectURL(f);
    },
  };
}
