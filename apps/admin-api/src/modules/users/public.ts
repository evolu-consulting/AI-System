// CR-196 · cửa của module users cho module khác (company/staff): đọc/ghi người dùng đi qua đây, không import users.repo trực tiếp.

export { findTenantBrief, findUserRow, insertUser, updateUser } from "./users.repo";
