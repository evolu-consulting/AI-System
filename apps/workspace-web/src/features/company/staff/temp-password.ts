// CR-199 #322 · mật khẩu tạm đi thẳng từ API vào hộp «hiện một lần», KHÔNG nằm trong `data` của mutation (cache).
// Kiểu hộp ở đây (TempPasswordDialog dùng lại) để không import vòng.
export type TempPassword = { title: string; username?: string; password: string };

/** Đưa mật khẩu cho `show` rồi trả bản đã bỏ `temp_password`. */
export function passThroughTemp<R extends { temp_password: string }>(
  r: R,
  toBox: (r: R) => TempPassword,
  show: (t: TempPassword) => void,
): Omit<R, "temp_password"> {
  show(toBox(r));
  const { temp_password: _drop, ...rest } = r;
  return rest;
}
