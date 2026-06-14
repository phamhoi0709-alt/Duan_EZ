import { http } from "../../../shared/services/api/client";
import { ApiResponse } from "../../../shared/types/types.pagination";
import type {ChatRoomDetailPayload } from "../types/chatDetail.types";
import { ChatRoomResourceItem, ChatRoomResourceType } from "../types/chatRoomResource.types";
import type { FetchPrivateRoomResult, PaginatedChatUsersPayload, UserInfoChat } from "../types/member.types";

export async function fetchChatRoomDetail(
    roomId: number,
    limit = 10,
    cursor?: string | null
) {
    const params: Record<string, any> = { limit };
    if (cursor) params.cursor = cursor;

    const res = await http.get<ApiResponse<ChatRoomDetailPayload>>(
        `/api/community/chat-room/${roomId}/detail`,
        { params }
    );

    return res.data;
}

export async function patchMuteChatRoomParticipant(
    roomId: number,
    isMuted: boolean
) {
    const res = await http.patch(
        `/api/community/chat-room-participant/${roomId}/mute`,
        {
            isMuted,
        }
    );

    return res.data;
}

export async function fetchChatRoomResources(params: {
    chatRoomId: number;
    resourceType?: ChatRoomResourceType | "all";
    limit?: number;
}) {
    const queryParams: Record<string, any> = {
        chatRoomId: params.chatRoomId,
        limit: params.limit ?? 20,
    };

    if (params.resourceType && params.resourceType !== "all") {
        queryParams.resourceType = params.resourceType;
    }

    const res = await http.get<ApiResponse<ChatRoomResourceItem[]>>(
        "/api/community/chat-room-resources/list",
        { params: queryParams }
    );
    return Array.isArray(res.data?.payload) ? res.data.payload : [];
}


export async function fetchUserInfoChat(userId: number) {
    const res = await http.get<ApiResponse<UserInfoChat>>(
        `/api/community/chat-room-participant/user-info-chat`,
        {
            params: {
                userId,
            },
        }
    );

    return res.data?.payload ?? null;
}


export async function fetchPrivateRoom(userIdTarget: number): Promise<FetchPrivateRoomResult> {
    try {
        const res = await http.get(`/api/community/chat-room/get-private-room`, {
            params: { userIdTarget },
        });

        if (res?.data?.payload?.id) {
            return {
                found: true,
                room: res.data.payload,
            };
        }

        return { found: false };
    } catch (error: any) {
        const status = error?.response?.status;
        const errorCode = error?.response?.data?.errorCode;

        if (status === 404 || errorCode === "404") {
            return { found: false };
        }

        throw error;
    }
}


export async function fetchChatParticipantUsersPaginated(params: {
    roomId: number;
    page?: number;
    pageSize?: number;
    name?: string;
}) {
    const res = await http.get<{
        code: number;
        message: string;
        payload: PaginatedChatUsersPayload;
    }>(`/api/community/chat-room-participant/${params.roomId}/users/available/paginated`, {
        params: {
            page: params.page ?? 1,
            pageSize: params.pageSize ?? 20,
            name: params.name ?? "",
        },
    });

    return res.data.payload;
}

export function buildCreatePrivateRoomWsPayload(userIdTarget: number) {
    return {
        type: "room_participants",
        action: "create_room",
        room: {
            type: "PRIVATE",
        },
        participants: [{ userId: userIdTarget }],
    };
}

export function buildCreateGroupRoomWsPayload(params: {
    name: string;
    userIds: number[];
}) {
    return {
        type: "room_participants",
        action: "create_room",
        room: {
            type: "GROUP",
            name: params.name,
        },
        participants: params.userIds.map((userId) => ({ userId })),
    };
}