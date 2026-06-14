import { http } from "../../../shared/services/api/client";
import type { ApiResponse } from "../../../shared/types/types.pagination";

export interface TagItem {
  id: string;
  name: string;
  type: string;
  count: number;
}

export interface TagPaginatedResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  list: TagItem[];
}

export interface StudentItem {
  courseId: number;
  courseClassify: number;
  userId: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  progress: number;
  rateValue: number;
  approvalStatus: number;
  paymentStatus: number;
  orderTime: string;
}

export interface StudentListResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  list: StudentItem[];
}

export async function fetchTags(params?: {
  page?: number;
  pageSize?: number;
}): Promise<TagPaginatedResponse> {
  try {
    const body = {
      page: String(params?.page ?? 1),
      pageSize: String(params?.pageSize ?? 27),
      orderBy: "id",
      orderDir: "DESC",
      filterCriterias: [],
    };
    const res = await http.post<ApiResponse<TagPaginatedResponse>>(
      "/api/crm/tag/paginated",
      body
    );

    return res.data.payload;
  } catch (err: any) {
    console.log('[TagApi] ERROR STATUS:', err?.response?.status);
    console.log('[TagApi] ERROR DATA:', err?.response?.data);
    console.log('[TagApi] FULL ERROR:', err);
    throw err;
  }
}

export async function fetchStudentListByCourse(params: {
  courseId: number;
  page?: number;
  pageSize?: number;
  orderBy?: string;
  orderDir?: string;
}): Promise<StudentListResponse> {
  try {
    const body = {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
      orderBy: params?.orderBy ?? 'course_order.id',
      orderDir: params?.orderDir ?? '',
      filterCriterias: [
        {
          criteria: 'course.id',
          value: params.courseId,
          type: 2,
          method: 2,
        },
      ],
    };
    const res = await http.post<ApiResponse<StudentListResponse>>(
      '/api/academy/order/student-list-ordered-course',
      body
    );

    return res.data.payload;
  } catch (err: any) {
    console.log('[TagApi] fetchStudentListByCourse ERROR STATUS:', err?.response?.status);
    console.log('[TagApi] fetchStudentListByCourse ERROR DATA:', err?.response?.data);
    throw err;
  }
}
