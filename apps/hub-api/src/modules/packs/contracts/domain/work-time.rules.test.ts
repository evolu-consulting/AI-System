// CR-196 · lát (9) · BR-GV-4, BR-GV-7, BR-QV-6: ngày lịch giờ Việt Nam (UTC+7), gồm các ca quanh nửa đêm.
import { describe, expect, it } from "bun:test";
import {
  addDaysTo,
  defaultDueDate,
  isDueInPast,
  isOverdue,
  vnToday,
  weekRangeVn,
} from "./work-time.rules";

const at = (iso: string) => new Date(iso);

describe("CR-196 · việc · giờ Việt Nam", () => {
  it("hôm nay theo giờ VN: 16:59:59 UTC vẫn là hôm nay, 17:00:00 UTC đã là ngày mai", () => {
    expect(vnToday(at("2026-12-02T16:59:59Z"))).toBe("2026-12-02");
    expect(vnToday(at("2026-12-02T17:00:00Z"))).toBe("2026-12-03");
    expect(vnToday(at("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });

  it("hạn hôm nay chưa trễ; sang nửa đêm giờ VN thì trễ (GV-7)", () => {
    expect(isOverdue("todo", "2026-12-02", at("2026-12-02T16:59:59Z"))).toBe(false);
    expect(isOverdue("todo", "2026-12-02", at("2026-12-02T17:00:00Z"))).toBe(true);
    expect(isOverdue("doing", "2026-12-01", at("2026-12-02T03:00:00Z"))).toBe(true);
  });

  it("việc Xong hoặc đã huỷ không bao giờ trễ hạn", () => {
    expect(isOverdue("done", "2020-01-01", at("2026-12-02T03:00:00Z"))).toBe(false);
    expect(isOverdue("cancelled", "2020-01-01", at("2026-12-02T03:00:00Z"))).toBe(false);
  });

  it("hạn không trước hôm nay khi tạo/đổi: hôm nay được, hôm qua bị chặn, quanh nửa đêm VN đúng ngày VN (GV-4)", () => {
    expect(isDueInPast("2026-12-02", at("2026-12-02T16:59:59Z"))).toBe(false);
    expect(isDueInPast("2026-12-02", at("2026-12-02T17:00:00Z"))).toBe(true);
    expect(isDueInPast("2026-12-03", at("2026-12-02T17:00:00Z"))).toBe(false);
    expect(isDueInPast("2026-12-01", at("2026-12-02T01:00:00Z"))).toBe(true);
  });

  it("hạn mặc định = hôm nay (giờ VN) + 3 ngày, qua cuối tháng/năm", () => {
    expect(defaultDueDate(at("2026-12-02T05:00:00Z"), 3)).toBe("2026-12-05");
    expect(defaultDueDate(at("2026-12-29T18:00:00Z"), 3)).toBe("2027-01-02");
    expect(addDaysTo("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("«Xong tuần này»: tuần từ thứ Hai 00:00 VN; Chủ nhật 23:00 VN vẫn trong tuần cũ, thứ Hai 00:00 VN sang tuần mới", () => {
    expect(weekRangeVn(at("2026-12-02T05:00:00Z"))).toEqual({
      from: "2026-11-29T17:00:00.000Z",
      to: "2026-12-06T17:00:00.000Z",
    });
    expect(weekRangeVn(at("2026-12-06T16:00:00Z")).from).toBe("2026-11-29T17:00:00.000Z");
    expect(weekRangeVn(at("2026-12-06T17:00:00Z")).from).toBe("2026-12-06T17:00:00.000Z");
  });
});
