import { http } from "../../../shared/services/api/client";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { PublicAffiliateBody, PublicCoursesBody, SlideResponse } from "../types/home.types";

export async function fetchPublicAffiliate(input: PublicAffiliateBody) {
    const body: PublicAffiliateBody = {
        ...input,
    };

    const res = await http.post("/api/affiliate/campaign/paginated-not-token", body);
    return res.data;
}

export async function fetchPublicCourses(input: Omit<PublicCoursesBody, "accountId">) {
    const session = await getAuthSession();
    const accountId = session.accountId ?? 1;

    const body: PublicCoursesBody = {
        ...input,
        accountId,
    };

    const res = await http.post("/api/academy/public/course/public-paginated", body);
    return res.data;
}




export async function fetchPublicSlides() {
    const res = await http.get<SlideResponse>(
        `/api/authen/account/slide/get-list`
    );

    return res.data;
}

// Shop Products API
export async function fetchShopProducts(page: number = 1, pageSize: number = 10, userId: number = 0) {
    const res = await http.get(`/api/shop/shop-product/get-by-user`, {
        params: {
            page,
            pageSize,
            orderBy: "added_time",
            orderDir: "asc",
            userId,
        },
    });
    return res.data;
}

// Community API
export async function fetchCommunity(accountId: number = 0, page: number = 1, pageSize: number = 9) {
    const res = await http.get(`/api/community/community/all-by-account`, {
        params: {
            accountId,
            page,
            pageSize,
        },
    });
    return res.data;
}

// Appointment API (cho trang Khám phá - hiển thị loại lịch hẹn)
export async function fetchAppointmentTypesForExplore(userId: number = 0, page: number = 1, pageSize: number = 50) {
    const res = await http.post(`/api/appointment/public/paginated/${userId}`, {
        page,
        pageSize,
        orderBy: "id",
        orderDir: "DESC",
        filterCriterias: [],
    });
    return res.data;
}

// Affiliate Campaign API (for shop owner - uses token auth)
export async function fetchAffiliateCampaigns(input: PublicAffiliateBody) {
    const body: PublicAffiliateBody = {
        ...input,
    };

    const res = await http.post("/api/affiliate/campaign/paginated", body);
    return res.data;
}
