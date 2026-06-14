import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type {
    BioLinkPaginatedBody,
    PaginatedBioLink,
} from "../types/biolink.types";
import type {
    BioLinkLibraryAnalyticsBody,
    BioLinkSourceAnalyticsBody,
    BioLinkSourceAnalyticsPayload,
    BioLinkTrafficAnalyticsBody,
    BioLinkTrafficAnalyticsPayload,
} from "../types/biolinkAnalytics.types";

export const EZLINK_URL = "https://account.ezsharing.vn/ezlink";

export async function fetchBioLinksPaginated(input: BioLinkPaginatedBody) {
    const body: BioLinkPaginatedBody = {
        page: input.page ?? "1",
        pageSize: input.pageSize ?? "10",
        orderBy: input.orderBy ?? "created_time",
        orderDir: input.orderDir ?? "DESC",
        filterCriterias: input.filterCriterias ?? [],
    };

    const res = await http.post<ApiResponse<PaginatedBioLink>>(
        "/api/ezlink/ezlink/paginated",
        body
    );

    return res.data;
}

/**
 * API cũ:
 * action = get_content_clicks
 * lấy pageVisits + linkClicks theo linkType
 */
export async function fetchBioLinkTrafficAnalytics(
    input: BioLinkTrafficAnalyticsBody
) {
    const body: BioLinkTrafficAnalyticsBody = {
        bioId: input.bioId,
        action: input.action ?? "get_content_clicks",
        startDate: input.startDate,
        endDate: input.endDate,
        linkType: input.linkType ?? "social_in_bio",
    };

    const res = await http.post<ApiResponse<BioLinkTrafficAnalyticsPayload>>(
        "/api/ezlink/bio-page-access-statistics",
        body
    );

    return res.data;
}

/**
 * API mới:
 * action = get_source_analytics
 * lấy thống kê theo nguồn truy cập
 */
export async function fetchBioLinkSourceAnalytics(
    input: BioLinkSourceAnalyticsBody
) {
    const body: BioLinkSourceAnalyticsBody = {
        bioId: input.bioId,
        action: input.action ?? "get_source_analytics",
        startDate: input.startDate,
        endDate: input.endDate,
    };

    const res = await http.post<ApiResponse<BioLinkSourceAnalyticsPayload>>(
        "/api/ezlink/bio-page-access-statistics",
        body
    );

    return res.data;
}

/**
 * API mới:
 * action = get_lib_page_visits_and_link_clicks
 * lấy thống kê pageVisits + linkClicks theo mốc thời gian
 */
export async function fetchBioLinkLibraryAnalytics(
    input: BioLinkLibraryAnalyticsBody
) {
    const body: BioLinkLibraryAnalyticsBody = {
        bioId: input.bioId,
        action: input.action ?? "get_lib_page_visits_and_link_clicks",
        startDate: input.startDate,
        endDate: input.endDate,
        timeAggregation: input.timeAggregation ?? "daily",
    };

    const res = await http.post<ApiResponse<BioLinkTrafficAnalyticsPayload>>(
        "/api/ezlink/bio-page-access-statistics",
        body
    );

    return res.data;
}

/**
 * Giữ tương thích code cũ
 */
export const fetchBioLinkAnalytics = fetchBioLinkTrafficAnalytics;