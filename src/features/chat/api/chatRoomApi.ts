import { http } from "../../../shared/services/api/client";
import type { ChatRoomQuery, ChatRoom, CursorPaged } from "../types/chat.types";
import { RoomUpdateRequest } from "../types/chatSocket.types";

function clean(v: any) {
    const s = String(v ?? "").trim();
    return s.length ? s : "";
}

export async function fetchChatRoomsByUser(input: ChatRoomQuery) {
    const params: Record<string, any> = {};

    if (input.limit != null) {
        params.limit = Number(input.limit);
    }

    if (input.cursor) {
        params.cursor = String(input.cursor);
    }

    if (input.type && input.type !== "all") {
        params.type = String(input.type);
    }

    const name = clean(input.name);
    if (name) {
        params.name = name;
    }

    const res = await http.get("/api/community/chat-room/get-all-by-user", { params });

    const raw = res.data?.payload ?? res.data?.data ?? res.data;

    const list: ChatRoom[] = Array.isArray(raw?.list)
        ? raw.list
        : Array.isArray(raw)
            ? raw
            : [];

    const hasMore: boolean = Boolean(raw?.hasMore);
    const nextCursor: string | null = raw?.nextCursor ? String(raw.nextCursor) : null;

    const out: CursorPaged<ChatRoom> = {
        list,
        hasMore,
        nextCursor,
    };

    return out;
}

export async function updateChatRoomAllowChat(
    roomId: number,
    allowChat: 0 | 1
) {
    const res = await http.put(`/api/community/chat-room/${roomId}`, {
        allowChat,
    });

    return res.data?.payload ?? res.data?.data ?? res.data;
}

export function buildRoomAllowChatUpdatePayload(
    chatRoomId: number,
    allowChat: 0 | 1
): RoomUpdateRequest {
    return {
        type: "room_update",
        action: "update_info",
        chatRoomId,
        changes: {
            allowChat,
        },
    };
}