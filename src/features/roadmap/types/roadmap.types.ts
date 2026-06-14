// =====================
// User / Contact Types
// =====================

export interface CustomField {
  fieldId: string;
  fieldName: string;
  fieldValue: string;
}

export interface ContactItem {
  fieldErrors: null | string;
  formAction: null | string;
  id: number;
  userId: number;
  actionType: string | null;
  blockId: string | null;
  courseId: number | null;
  appointmentId: number | null;
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  birthday: string;
  listCustomField: CustomField[];
  status: number;
  addedTime: string;
  refCode: null | string;
  /** Điểm lửa — optional nếu backend chưa trả về */
  firePoints?: number | null;
}

export interface ContactPaginatedResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  list: ContactItem[];
}

export interface StatisticsPayload {
  totalContacts: number;
  totalEmailSent: number;
  totalCustomer: number;
}

export interface ContactListParams {
  page?: number;
  pageSize?: number;
}

/** Chi tiết liên hệ — GET /api/crm/contact/details?id= */
export interface ContactDetailAction {
  id: number | null;
  actionType: string;
  blockId: string;
  courseId: number;
  appointmentId: number;
  addedTime: string;
  sendTime: string | null;
  bioUserName: string | null;
  bioUserPhone: string | null;
  bioUserEmail: string | null;
}

export interface ContactDetailPayload {
  fieldErrors: null | string;
  formAction: null | string;
  actions: ContactDetailAction[];
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string | null;
  birthday: string | null;
  refCode: string | null;
  status: number;
  addedTime: string;
  listCustomField: CustomField[];
}

// =====================
// Activity History Types
// =====================

export interface ActivityHistoryItem {
  fieldErrors: null | string;
  formAction: null | string;
  id: number;
  userId: number;
  actionType: string;
  blockId: string;
  courseId: number;
  appointmentId: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  birthday: string;
  listCustomField: CustomField[];
  status: number;
  addedTime: string;
  refCode: null | string;
  /** Tên trang bio / ezlink — CRM có thể trả thêm; dùng để hiển thị thay vì chỉ «FORM_BIO» */
  bioPageTitle?: string | null;
  ezlinkName?: string | null;
  ezlinkTitle?: string | null;
  bioTitle?: string | null;
  pageTitle?: string | null;
  blockName?: string | null;
}

export interface ActivityHistoryResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  list: ActivityHistoryItem[];
}

export interface ActivityHistoryParams {
  page?: number;
  pageSize?: number;
}

// =====================
// UI Types (mapped data for screens)
// =====================

export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  firePoints: number;
  addedTime: string;
}

export interface ActivityItem {
  id: string;
  email: string;
  action: string;
  time: string;
  name: string;
  phone: string;
  checked: boolean;
  addedTime: string;
}

export interface DateGroup {
  date: string;
  count: number;
  data: ActivityItem[];
}

export interface SectionData {
  title: string;
  count: number;
  data: ActivityItem[];
}

export type SortKey = keyof User;
export type SortDirection = "asc" | "desc";

export interface SortConfig {
  key: SortKey;
  direction: SortDirection;
}
