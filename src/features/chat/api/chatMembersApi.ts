import { http } from "../../../shared/services/api/client";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type { ChatRoomParticipantsResponse, SelectableChatUser } from "../types/member.types";

export async function fetchChatRoomParticipants(params: {
    id: number;
    page: number;
    pageSize: number;
    keyWord?: string;
}) {
    const queryParams: Record<string, any> = {
        id: params.id,
        page: params.page,
        pageSize: params.pageSize,
    };

    if (params.keyWord) {
        queryParams.keyWord = params.keyWord;
    }

    const res = await http.get<ApiResponse<ChatRoomParticipantsResponse>>(
        "/api/community/chat-room-participant",
        { params: queryParams }
    );
    const session = await getAuthSession();
    const payload = res.data?.payload;

    if (payload) {
        const currentPage = Number(payload.page ?? 1);
        const pageSize = Number(payload.pageSize ?? 10);
        const totalCount = Number(payload.totalCount ?? 0);
        const currentItems = (payload.list ?? []).length;

        payload.hasMore = (currentPage * pageSize) < totalCount;

    }
    return payload;
}

export async function fetchChatRoomParticipantsWithCursor(params: {
    id: number;
    limit: number;
    keyword?: string;
    cursor?: string | null;
}) {
    const queryParams: Record<string, any> = {
        id: params.id,
        limit: params.limit,
    };

    if (params.keyword) {
        queryParams.keyWord = params.keyword;
    }

    if (params.cursor) {
        queryParams.cursor = params.cursor;
    }

    const res = await http.get<ApiResponse<ChatRoomParticipantsResponse>>(
        "/api/community/chat-room-participant",
        { params: queryParams }
    );

    const payload = res.data?.payload;

    if (payload) {
        const currentPage = Number(payload.page ?? 1);
        const pageSize = Number(payload.pageSize ?? 10);
        const totalCount = Number(payload.totalCount ?? 0);

        payload.hasMore = (currentPage * pageSize) < totalCount;
    }
    return payload;
}

export async function fetchCreateGroupUsersPaginated(params: {
    page?: number;
    pageSize?: number;
    name?: string;
}) {
    const res = await http.get<{
        code: number;
        message: string;
        payload: {
            page: number;
            pageSize: number;
            totalCount: number;
            list: Array<{
                id: number;
                email: string | null;
                fullName: string;
                phoneNumber: string | null;
                planType: string | null;
                loginTime: string | null;
                createdTime: string | null;
                avatarSlug: string | null;
            }>;
        };
    }>(`/api/community/chat-room-participant/users/paginated`, {
        params: {
            page: params.page ?? 1,
            pageSize: params.pageSize ?? 10,
            name: params.name ?? "",
        },
    });

    const payload = res.data.payload;

    return {
        page: payload.page,
        pageSize: payload.pageSize,
        totalCount: payload.totalCount,
        list: (payload.list ?? []).map((u) => ({
            id: Number(u.id),
            fullName: String(u.fullName ?? ""),
            email: u.email ?? null,
            phoneNumber: u.phoneNumber ?? null,
            gender: null,
            genderText: null,
            createdTime: u.createdTime ?? null,
            premium: null,
            premiumText: u.planType ?? null,
            slug: u.avatarSlug ?? null,
            birthday: null,
        })) as SelectableChatUser[],
    };
}