// CR-196 · lát (9) · BR-GV-4, BR-GV-7, BR-QV-6: ngày lịch giờ Việt Nam. Việt Nam không có giờ mùa hè ⇒ UTC+7 cố định. Thuần: `now` do tầng trên đưa vào.
const VN_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

/** Ngày hôm nay `YYYY-MM-DD` theo giờ Việt Nam (00:00–06:59 UTC đã là ngày sau ở VN). */
export const vnToday = (now: Date): string =>
  new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);

/** Cộng `days` ngày vào một ngày lịch `YYYY-MM-DD`. */
export const addDaysTo = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Hộp «Giao việc»: hạn mặc định hôm nay + 3 ngày. */
export const defaultDueDate = (now: Date, days: number): string => addDaysTo(vnToday(now), days);

/** BR-GV-4: hạn trước hôm nay (giờ VN) là không hợp lệ. Hạn đúng hôm nay hợp lệ. */
export const isDueInPast = (due: string, now: Date): boolean => due < vnToday(now);

/** BR-GV-7: trễ hạn = chưa Xong, chưa huỷ và hạn trước hôm nay (giờ VN). Hạn hôm nay chưa trễ. */
export const isOverdue = (status: string, due: string, now: Date): boolean =>
  (status === "todo" || status === "doing") && due < vnToday(now);

/** BR-QV-6: «Xong tuần này» = [thứ Hai 00:00 VN, thứ Hai kế 00:00 VN), trả hai mốc UTC ISO để so với `done_at`. */
export function weekRangeVn(now: Date): { from: string; to: string } {
  const today = vnToday(now);
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Chủ nhật
  const monday = addDaysTo(today, -((dow + 6) % 7));
  const startMs = Date.parse(`${monday}T00:00:00Z`) - VN_OFFSET_MS;
  return {
    from: new Date(startMs).toISOString(),
    to: new Date(startMs + 7 * DAY_MS).toISOString(),
  };
}
