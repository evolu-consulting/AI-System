// CR-197 · bản gốc của bài khi sửa: đối tác nhận bản đã che nên KHÔNG được sửa/lưu trước khi có bản gốc (HT-52).
import type { PostSource, PostView } from "@ai/contracts/community";
import { useEffect, useState } from "react";
import { useApp } from "../application/ctx";
import { sourceFallback } from "../domain/edit-guard";

export type SourceState = "loading" | "ready" | "error";

/** `onSource` nhận bản gốc (một lần mỗi lần tải thành công); lỗi 404 hợp lệ (xem `sourceFallback`) ⇒ `ready`, giữ bản đang xem. */
export function useEditSource(p: PostView, onSource: (s: PostSource) => void) {
  const { api, isHostViewer } = useApp();
  const [state, setState] = useState<SourceState>("loading");
  const [attempt, setAttempt] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` = nút «Thử lại»; `onSource` đổi mỗi lần vẽ nhưng chỉ dùng lúc dữ liệu về
  useEffect(() => {
    let live = true;
    setState("loading");
    api.getPostSource(p.id).then(
      (s) => {
        if (!live) return;
        onSource(s);
        setState("ready");
      },
      (e: unknown) => {
        if (!live) return;
        const ctx = { isHost: isHostViewer, authorSide: p.authorSide, source: p.source };
        setState(sourceFallback(e, ctx) === "usePost" ? "ready" : "error");
      },
    );
    return () => {
      live = false;
    };
  }, [api, p.id, attempt]);
  return { state, retry: () => setAttempt((n) => n + 1) };
}
