import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import {ReferralPaginatedBody, ReferralPaginatedPayload } from "../types/referralPaginated.types";


export async function getReferralMembersPaginated(
    body: ReferralPaginatedBody
): Promise<ReferralPaginatedPayload> {
    const res = await http.post<ApiResponse<ReferralPaginatedPayload>>(
        "/api/authen/user/referral-code/paginated",
        {
            page: body.page ?? 1,
            pageSize: body.pageSize ?? 5,
            orderBy: body.orderBy ?? "urc.created_time",
            orderDir: body.orderDir ?? "DESC",
            filterCriterias: body.filterCriterias ?? [],
        }
    );

    return res.data.payload;
}

export async function getReferralSalesTotal(): Promise<number> {
    const res = await http.get<ApiResponse<number>>(
        "/api/authen/user/referral-code/sales-total"
    );

    return Number(res.data?.payload ?? 0);
}