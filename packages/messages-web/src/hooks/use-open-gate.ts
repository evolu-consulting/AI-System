// CR-197 · mục 14 · «bao giờ khung chat được hiện nội dung»: chưa có đủ dữ liệu lúc mở ⇒ vòng tải giữ ≥ 400 ms (tính từ lúc mở cuộc);
// đã có đủ cache ⇒ mở ngay; lỗi ⇒ bỏ qua thời gian chờ. Đổi cuộc ⇒ tính lại từ đầu, hẹn giờ cũ bị huỷ; gỡ component ⇒ huỷ.
import { useEffect, useRef, useState } from "react";
import { createDelay, GATE_MS, gateOpen, realTimers } from "../lib/timing";

export function useOpenGate(id: string, hasData: boolean, isError: boolean): boolean {
  const [doneId, setDoneId] = useState<string | null>(null);
  const start = useRef<{ id: string; withData: boolean } | null>(null);
  if (start.current?.id !== id) start.current = { id, withData: hasData };
  const withData = start.current.withData;
  useEffect(() => {
    if (withData) return;
    const d = createDelay(GATE_MS, realTimers, () => setDoneId(id));
    d.start();
    return d.cancel;
  }, [id, withData]);
  return gateOpen({ startedWithData: withData, hasData, isError, timerDone: doneId === id });
}

/** Cổng của khung chat: cả `detail` và `msgs` có dữ liệu (kể cả đã cũ) lúc mở ⇒ mở ngay; chưa hiện tin thì chưa đánh dấu đã đọc. */
export function useChatGate(
  id: string,
  conv: { data: unknown; isError: boolean },
  msgs: { data: unknown; isError: boolean },
): boolean {
  const isError = conv.isError || msgs.isError;
  const open = useOpenGate(id, Boolean(conv.data) && msgs.data !== undefined, isError);
  return open && Boolean(conv.data);
}
