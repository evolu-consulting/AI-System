// CR-198 · «⋯» bấm lại khi menu cũ còn đang chạy hoạt ảnh đóng: lớp «bấm ra ngoài» của Radix coi chính nút «⋯» là bên ngoài và đóng ngay menu vừa mở lại.
// Hàm thuần: pointerdown có bắt đầu trong chính nút «⋯» của dòng này (nút hoặc con của nút) không. Chỉ nút CỦA DÒNG NÀY; «⋯» của dòng khác vẫn là bên ngoài.

/** `target` là một Node (kiểm bằng nodeType, không cần DOM toàn cục) nằm trong `trigger`. */
export function isInsideTrigger(
  trigger: { contains(n: Node): boolean } | null | undefined,
  target: unknown,
): boolean {
  if (!trigger || typeof target !== "object" || target === null) return false;
  if (typeof (target as { nodeType?: unknown }).nodeType !== "number") return false;
  return trigger.contains(target as Node);
}
