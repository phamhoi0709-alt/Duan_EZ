import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type {
    DashboardOverviewPayload,
    DashboardOverviewRes,
    ProfileOverview,
} from "../types/profileOverview.types";

export async function getDashboardOverview(): Promise<DashboardOverviewPayload | null> {
    const res = await http.get<DashboardOverviewRes>(
        "/api/authen/user/dashboard-overview"
    );
    return res?.data?.payload ?? null;
}

export async function fetchMyProfileByToken(): Promise<ProfileOverview> {
    const res = await http.get<ApiResponse<ProfileOverview>>(
        "/api/authen/user/details-by-token"
    );
    return res.data.payload;
}