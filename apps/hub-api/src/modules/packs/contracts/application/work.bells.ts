// CR-196 · lát (10) · kiểu chuông + rút tiêu đề cho câu chuông (tiêu đề tối đa 200 ký tự, câu chuông tối đa 200).
export type NotifyRow = {
  user_id: string;
  kind: string;
  title: string;
  body?: string;
  link?: string;
  dedup_key?: string;
  data?: Record<string, unknown>;
};

/** Tiêu đề việc trong câu chuông: rút còn 80 ký tự để câu không vượt trần. */
export const shortTitle = (t: string): string => (t.length > 80 ? `${t.slice(0, 79)}…` : t);
