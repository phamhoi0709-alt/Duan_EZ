import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type {
    PersonalAffiliateTransactionLogPaginatedBody,
    PersonalAffiliateTransactionLogPaginatedPayload,
} from "../types/personalAffiliate.types";

export async function getPersonalAffiliateTransactionLogs(
    body: PersonalAffiliateTransactionLogPaginatedBody
): Promise<PersonalAffiliateTransactionLogPaginatedPayload> {
    console.log("getPersonalAffiliateTransactionLogs res", "body", body);
    const res = await http.post<
        ApiResponse<PersonalAffiliateTransactionLogPaginatedPayload>
    >("/api/affiliate/transaction-log/paginated", {
        page: body.page ?? 1,
        pageSize: body.pageSize ?? 5,
        orderBy: body.orderBy ?? "commission_record.payment_time",
        orderDir: body.orderDir ?? "DESC",
        filterCriterias: body.filterCriterias ?? [],
    });

    return res.data.payload;
}