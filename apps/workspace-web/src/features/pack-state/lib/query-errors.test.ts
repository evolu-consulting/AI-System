// CR-196 N11 · quyết định xử lý lỗi chung: 409 chỉ toast khi mutation không tự báo (meta.ownConflict); 403 luôn nạp lại.
import { describe, expect, test } from "bun:test";
import { ApiError } from "@ai/web-kit/http";
import { QueryClient } from "@tanstack/react-query";
import { handleAppError } from "./query-errors";

const setup = () => {
  const calls = { conflict: 0, forbidden: 0, invalidated: 0 };
  const qc = new QueryClient();
  qc.invalidateQueries = (() => {
    calls.invalidated++;
    return Promise.resolve();
  }) as QueryClient["invalidateQueries"];
  const fx = {
    conflict: () => void calls.conflict++,
    forbidden: () => void calls.forbidden++,
  };
  return { calls, qc, fx };
};
const err = (status: number, code: string) => new ApiError(status, code, "x");

describe("handleAppError", () => {
  test("409 không có cờ thì có toast", () => {
    const { calls, qc, fx } = setup();
    handleAppError(err(409, "VERSION_CONFLICT"), qc, fx, undefined);
    expect(calls.conflict).toBe(1);
  });
  test("409 có cờ ownConflict thì không toast", () => {
    const { calls, qc, fx } = setup();
    handleAppError(err(409, "STAFF_LEFT_EXISTS"), qc, fx, { ownConflict: true });
    expect(calls.conflict).toBe(0);
  });
  test("403 có cờ vẫn nạp lại me và reportForbidden", () => {
    const { calls, qc, fx } = setup();
    handleAppError(err(403, "PACK_FORBIDDEN"), qc, fx, { ownConflict: true });
    expect(calls.forbidden).toBe(1);
    expect(calls.invalidated).toBe(1);
    expect(calls.conflict).toBe(0);
  });
});
