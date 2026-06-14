import { http } from "../../../shared/services/api/client";
import type { ApiResponse } from "../../../shared/types/types.pagination";
import type { ActivityHistoryResponse } from "../types/roadmap.types";

export async function fetchActivityHistory(params?: {
  page?: number;
  pageSize?: number;
}): Promise<ActivityHistoryResponse> {
  try {
    const body = {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
      orderBy: "added_time",
      orderDir: "DESC",
      filterCriterias: [],
    };
    const res = await http.post<ApiResponse<ActivityHistoryResponse>>(
      "/api/crm/contact/activity-history-paginated",
      body
    );

    return res.data.payload;
  } catch (err: any) {
    console.log('[ActivityHistoryApi] ERROR STATUS:', err?.response?.status);
    console.log('[ActivityHistoryApi] ERROR DATA:', err?.response?.data);
    console.log('[ActivityHistoryApi] FULL ERROR:', err);
    throw err;
  }
}
