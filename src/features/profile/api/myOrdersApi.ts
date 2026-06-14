import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type {
    AppointmentOrderItem,
    CourseOrderItem,
    PaginatedBody,
    PaginatedPayload,
    ProductOrderItem,
} from "../types/myOrders.types";

export async function getMyCourseOrders(
    body: PaginatedBody
): Promise<PaginatedPayload<CourseOrderItem>> {
    const res = await http.post<ApiResponse<PaginatedPayload<CourseOrderItem>>>(
        "/api/academy/order/get-course-order-display-by-user-id",
        {
            page: body.page ?? 1,
            pageSize: body.pageSize ?? 6,
            orderBy: body.orderBy ?? "course_order.id",
            orderDir: body.orderDir ?? "DESC",
            filterCriterias: body.filterCriterias ?? [],
        }
    );

    return res.data.payload;
}

export async function getMyAppointmentOrders(
    body: PaginatedBody
): Promise<PaginatedPayload<AppointmentOrderItem>> {
    const res = await http.post<
        ApiResponse<PaginatedPayload<AppointmentOrderItem>>
    >("/api/appointment/book/paginated/my-order", {
        page: body.page ?? 1,
        pageSize: body.pageSize ?? 6,
        orderBy: body.orderBy ?? "ab.created_time",
        orderDir: body.orderDir ?? "DESC",
        filterCriterias: body.filterCriterias ?? [],
    });

    return res.data.payload;
}

export async function getMyProductOrders(params?: {
    page?: number;
    pageSize?: number;
    orderBy?: string;
    orderDir?: "ASC" | "DESC" | "asc" | "desc";
}): Promise<PaginatedPayload<ProductOrderItem>> {
    const res = await http.get<ApiResponse<PaginatedPayload<ProductOrderItem>>>(
        "/api/shop/shop-order/get-by-user",
        {
            params: {
                page: params?.page ?? 1,
                pageSize: params?.pageSize ?? 6,
                orderBy: params?.orderBy ?? "o.created_time",
                orderDir: params?.orderDir ?? "asc",
            },
        }
    );

    return res.data.payload;
}