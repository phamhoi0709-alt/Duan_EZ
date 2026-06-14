import { http } from "../../../shared/services/api/client";
import type { ApiResponse } from "../../../shared/types/types.pagination";
import type {
  ContactPaginatedResponse,
  ContactDetailPayload,
  StatisticsPayload,
} from "../types/roadmap.types";

// GET /api/crm/contact/paginated
export async function fetchContactPaginated(params?: {
  page?: number;
  pageSize?: number;
}): Promise<ContactPaginatedResponse> {
  try {
    console.log('[ContactApi] fetchContactPaginated params:', params);

    const res = await http.post<ApiResponse<ContactPaginatedResponse>>(
      "/api/crm/contact/paginated",
      {
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 10,
        orderBy: "added_time",
        orderDir: "DESC",
        filterCriterias: [],
      }
    );

    console.log('[ContactApi] fetchContactPaginated response:', res.data);
    return res.data.payload;
  } catch (err: any) {
    console.log('[ContactApi] fetchContactPaginated ERROR STATUS:', err?.response?.status);
    console.log('[ContactApi] fetchContactPaginated ERROR DATA:', err?.response?.data);
    throw err;
  }
}

// GET /api/crm/contact/details?id=
export async function fetchContactDetails(id: number): Promise<ContactDetailPayload> {
  try {
    const res = await http.get<ApiResponse<ContactDetailPayload>>(
      "/api/crm/contact/details",
      { params: { id } }
    );
    return res.data.payload;
  } catch (err: any) {
    console.log("[ContactApi] fetchContactDetails ERROR STATUS:", err?.response?.status);
    console.log("[ContactApi] fetchContactDetails ERROR DATA:", err?.response?.data);
    throw err;
  }
}

// GET /api/ezlink/bio/block/get-block-details?blockId=
export async function fetchBlockDetails(blockId: string): Promise<{
  blockName: string | null;
}> {
  try {
    const res = await http.get<ApiResponse<{
      bioBlock: { blockName: string };
    }>>("/api/ezlink/bio/block/get-block-details", {
      params: { blockId },
    });
    return {
      blockName: res.data.payload?.bioBlock?.blockName ?? null,
    };
  } catch {
    return { blockName: null };
  }
}

// GET /api/crm/contact/get-statistics
export async function fetchContactStatistics(): Promise<StatisticsPayload> {
  try {
    console.log('[ContactApi] fetchContactStatistics called');

    const res = await http.get<ApiResponse<StatisticsPayload>>(
      "/api/crm/contact/get-statistics"
    );

    console.log('[ContactApi] fetchContactStatistics response:', res.data);
    return res.data.payload;
  } catch (err: any) {
    console.log('[ContactApi] fetchContactStatistics ERROR STATUS:', err?.response?.status);
    console.log('[ContactApi] fetchContactStatistics ERROR DATA:', err?.response?.data);
    throw err;
  }
}

// Note types
export interface NoteItem {
  id: number;
  contactId: number;
  email: string | null;
  title: string | null;
  description: string;
  createdAt: string;
  updatedAt: string | null;
  lectureId?: number;
  status?: string;
}

export interface NotePaginatedResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  list: NoteItem[];
}

// POST /api/crm/note/paginated
export async function fetchContactNotes(params: {
  email: string;
  page?: number;
  pageSize?: number;
}): Promise<NotePaginatedResponse> {
  try {
    console.log('[ContactApi] fetchContactNotes params:', params);

    const res = await http.post<ApiResponse<NotePaginatedResponse>>(
      "/api/crm/note/paginated",
      {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 5,
        orderBy: "note.id",
        orderDir: "",
        filterCriterias: [
          {
            criteria: "note.email",
            value: params.email,
            type: 1,
            method: 2,
          },
        ],
      }
    );

    console.log('[ContactApi] fetchContactNotes response:', res.data);

    // Map API response to our type
    const payload = res.data.payload;
    return {
      page: payload.page,
      pageSize: payload.pageSize,
      totalCount: payload.totalCount,
      totalPages: Math.ceil((payload.totalCount || 0) / (payload.pageSize || 5)),
      list: (payload.list || []).map((item: any) => ({
        id: item.id,
        contactId: item.contactId,
        email: item.email,
        title: item.title,
        description: item.description,
        createdAt: item.addedTime,
        updatedAt: item.updatedTime,
        lectureId: item.lectureId,
        status: item.status,
      })),
    };
  } catch (err: any) {
    console.log('[ContactApi] fetchContactNotes ERROR STATUS:', err?.response?.status);
    console.log('[ContactApi] fetchContactNotes ERROR DATA:', err?.response?.data);
    throw err;
  }
}

// Task types
export interface TaskItem {
  id: number;
  contactId: number;
  email: string | null;
  title: string | null;
  description: string;
  time: string;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface TaskPaginatedResponse {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  list: TaskItem[];
}

// POST /api/crm/task/paginated
export async function fetchContactTasks(params: {
  email: string;
  page?: number;
  pageSize?: number;
}): Promise<TaskPaginatedResponse> {
  try {
    console.log('[ContactApi] fetchContactTasks params:', params);

    const res = await http.post<ApiResponse<TaskPaginatedResponse>>(
      "/api/crm/task/paginated",
      {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 5,
        orderBy: "task.id",
        orderDir: "",
        filterCriterias: [
          {
            criteria: "task.email",
            value: params.email,
            type: 1,
            method: 2,
          },
        ],
      }
    );

    console.log('[ContactApi] fetchContactTasks response:', res.data);

    // Map API response to our type
    const payload = res.data.payload;
    return {
      page: payload.page,
      pageSize: payload.pageSize,
      totalCount: payload.totalCount,
      totalPages: Math.ceil((payload.totalCount || 0) / (payload.pageSize || 5)),
      list: (payload.list || []).map((item: any) => ({
        id: item.id,
        contactId: item.contactId,
        email: item.email,
        title: item.title,
        description: item.description,
        time: item.time,
        status: item.status,
        createdAt: item.addedTime,
        updatedAt: item.updatedTime,
      })),
    };
  } catch (err: any) {
    console.log('[ContactApi] fetchContactTasks ERROR STATUS:', err?.response?.status);
    console.log('[ContactApi] fetchContactTasks ERROR DATA:', err?.response?.data);
    throw err;
  }
}
