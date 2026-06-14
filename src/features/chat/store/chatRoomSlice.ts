import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { ChatRoom, ChatRoomQuery, CursorPaged } from "../types/chat.types";
import { fetchChatRoomsByUser } from "../api/chatRoomApi";

type ChatRoomState = {
    data: CursorPaged<ChatRoom> | null;
    loading: boolean;
    fetching: boolean;
    loadingMore: boolean;
    error: string | null;
    lastQuery: ChatRoomQuery | null;
    activeRoomId: number | null;
    currentRequestId: string | null;
};

const initialState: ChatRoomState = {
    data: null,
    loading: false,
    fetching: false,
    loadingMore: false,
    error: null,
    lastQuery: null,
    activeRoomId: null,
    currentRequestId: null,
};

export const getChatRoomsByUser = createAsyncThunk(
    "chat/getChatRoomsByUser",
    async (input: ChatRoomQuery, { rejectWithValue }) => {
        try {
            const data = await fetchChatRoomsByUser({ ...input, cursor: null });
            return data as CursorPaged<ChatRoom>;
        } catch (e: any) {
            const msg = e?.response?.data?.message || e?.message || "Fetch chat rooms failed";
            return rejectWithValue(msg);
        }
    }
);

export const loadMoreChatRooms = createAsyncThunk(
    "chat/loadMoreChatRooms",
    async (_: void, { getState, rejectWithValue }) => {
        try {
            const state: any = getState();
            const chatRoom: ChatRoomState = state.chatRoom;

            const lastQuery = chatRoom.lastQuery ?? {
                limit: 20,
                type: "all",
                name: "",
                cursor: null,
            };

            const nextCursor = chatRoom.data?.nextCursor ?? null;
            const hasMore = !!chatRoom.data?.hasMore;

            if (!hasMore || !nextCursor) {
                return {
                    list: [],
                    hasMore: false,
                    nextCursor: null,
                } as CursorPaged<ChatRoom>;
            }

            const data = await fetchChatRoomsByUser({
                ...lastQuery,
                cursor: nextCursor,
            });

            return data as CursorPaged<ChatRoom>;
        } catch (e: any) {
            const msg = e?.response?.data?.message || e?.message || "Load more chat rooms failed";
            return rejectWithValue(msg);
        }
    }
);

type IncomingMessageLite = {
    chatRoomId: number;
    id: number;
    addedTime?: string | number | null;
    updatedTime?: string | number | null;
    content?: any;
    sender?: {
        id: number;
        fullName?: string | null;
        avatarSlug?: string | null;
    } | null;
    isDeleted?: boolean;
    isEdited?: boolean;
    typeRoom?: string | null;
    roomName?: string | null;
    roomAvatarSlug?: string | null;
};

type RoomInfoChanges = {
    name?: string | null;
    allowChat?: 0 | 1 | null;
    imageSlug?: string | null;
    themeColorKey?: string | null;
};

function safeStringify(value: any) {
    try {
        return JSON.stringify(value);
    } catch {
        return JSON.stringify({ type: "text", text: "Tin nhắn" });
    }
}

function normalizeText(v: any) {
    return String(v ?? "").trim();
}

function normalizeTime(v: any): string {
    if (v == null) return new Date().toISOString();

    const raw = String(v).trim();
    if (!raw) return new Date().toISOString();

    return raw;
}

function timeToNumber(v: any): number {
    if (v == null) return 0;

    if (typeof v === "number" && Number.isFinite(v)) {
        return v;
    }

    const raw = String(v).trim();
    if (!raw) return 0;

    const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
    const parsed = Date.parse(normalized);
    if (Number.isFinite(parsed)) return parsed;

    const asNumber = Number(raw);
    return Number.isFinite(asNumber) ? asNumber : 0;
}

function contentToPreview(content: any, isDeleted?: boolean): string {
    if (isDeleted) return "Tin nhắn đã thu hồi";

    const t = String(content?.type ?? "").toLowerCase();

    if (t === "text") {
        const s = normalizeText(content?.text);
        return s || "Tin nhắn";
    }

    if (t === "notify") {
        const s = normalizeText(content?.text);
        return s || "Thông báo";
    }

    if (t === "image") return "Ảnh";
    if (t === "video") return "Video";
    if (t === "media") return "Ảnh";
    if (t === "file") return "Tệp đính kèm";
    if (t === "location") return "Vị trí";
    if (t === "voice" || t === "audio") return "Ghi âm";
    if (t === "link") return "Liên kết";

    return "Tin nhắn";
}

function getRoomsArray(data: CursorPaged<ChatRoom> | null): ChatRoom[] {
    if (!data) return [];

    const arr =
        (data as any)?.list ??
        (data as any)?.items ??
        (data as any)?.data ??
        (data as any)?.payload;

    return Array.isArray(arr) ? (arr as ChatRoom[]) : [];
}

function setRoomsArray(data: CursorPaged<ChatRoom>, rooms: ChatRoom[]) {
    (data as any).list = rooms;
}

function ensureDataShape(state: ChatRoomState) {
    if (!state.data) {
        state.data = {
            list: [],
            hasMore: false,
            nextCursor: null,
        } as any;
        return;
    }

    const existing = getRoomsArray(state.data);
    (state.data as any).list = existing;
}

function sortRoomsByActivity(rooms: ChatRoom[]) {
    return rooms.slice().sort((a: any, b: any) => {
        const ta = timeToNumber(a?.lastMessageTime ?? a?.lastTime ?? a?.updatedTime);
        const tb = timeToNumber(b?.lastMessageTime ?? b?.lastTime ?? b?.updatedTime);
        return tb - ta;
    });
}

function mergeRooms(prev: ChatRoom[], next: ChatRoom[]) {
    if (!next.length) return prev;

    const map = new Map<string, ChatRoom>();

    for (const room of prev) {
        map.set(String(room.id), room);
    }

    for (const room of next) {
        const key = String(room.id);
        const existing = map.get(key);

        if (!existing) {
            map.set(key, room);
            continue;
        }

        map.set(key, {
            ...existing,
            ...room,
        });
    }

    return sortRoomsByActivity(Array.from(map.values()));
}

function buildRoomStubFromMessage(
    msg: IncomingMessageLite,
    currentUserId: number,
    activeRoomId: number | null
): ChatRoom {
    const roomId = Number(msg.chatRoomId);
    const senderId = Number(msg.sender?.id ?? 0);
    const isMine = senderId > 0 && senderId === Number(currentUserId || 0);
    const isViewing = Number(activeRoomId ?? 0) === roomId;

    const lastTime = normalizeTime(msg.addedTime ?? msg.updatedTime);
    const previewText = contentToPreview(msg.content, msg.isDeleted);
    const previewPayload =
        msg.content != null
            ? safeStringify(msg.content)
            : safeStringify({ type: "text", text: previewText });

    const roomName =
        normalizeText(msg.roomName) ||
        normalizeText(msg.sender?.fullName) ||
        "Cuộc trò chuyện mới";

    return {
        id: roomId as any,
        name: roomName as any,
        fullName: roomName as any,
        type: (msg.typeRoom ?? "PRIVATE") as any,
        typeRoom: (msg.typeRoom ?? "PRIVATE") as any,
        avatarSlug: (msg.roomAvatarSlug ?? msg.sender?.avatarSlug ?? null) as any,
        imageSlug: (msg.roomAvatarSlug ?? msg.sender?.avatarSlug ?? null) as any,
        unreadCount: (!isMine && !isViewing ? 1 : 0) as any,
        memberCount: 0 as any,
        allowChat: 1 as any,
        lastMessageId: Number(msg.id) as any,
        lastMessageTime: lastTime as any,
        lastTime: lastTime as any,
        updatedTime: lastTime as any,
        lastMessagePreview: previewPayload as any,
        lastMessage: previewText as any,
        lastMessageType: msg.content?.type ?? "text",
        lastMessageSenderId: (senderId || null) as any,
        lastMessageSenderName: (msg.sender?.fullName ?? null) as any,
        isStub: true as any,
    } as ChatRoom;
}

function makeQueryKey(q?: ChatRoomQuery | null) {
    return [
        Number(q?.limit ?? 20),
        String(q?.name ?? ""),
        String(q?.type ?? "all"),
    ].join("|");
}

const chatRoomSlice = createSlice({
    name: "chatRoom",
    initialState,
    reducers: {
        clearChatRooms(state) {
            state.data = null;
            state.loading = false;
            state.fetching = false;
            state.loadingMore = false;
            state.error = null;
            state.lastQuery = null;
            state.activeRoomId = null;
            state.currentRequestId = null;
        },

        setActiveRoomId(state, action: PayloadAction<number | null>) {
            state.activeRoomId = action.payload;
        },

        markRoomRead(state, action: PayloadAction<{ roomId: number }>) {
            ensureDataShape(state);

            const roomId = Number(action.payload?.roomId ?? 0);
            if (!roomId || !state.data) return;

            const rooms = getRoomsArray(state.data);
            const idx = rooms.findIndex((r) => Number(r.id) === roomId);
            if (idx < 0) return;

            const nextRooms = rooms.slice();
            nextRooms[idx] = {
                ...nextRooms[idx],
                unreadCount: 0,
            };

            setRoomsArray(state.data, nextRooms);
        },

        applyRoomMemberCountDeltaToRooms(
            state,
            action: PayloadAction<{ roomId: number; delta: number }>
        ) {
            if (!state.data) return;

            const roomId = Number(action.payload?.roomId ?? 0);
            const delta = Number(action.payload?.delta ?? 0);
            if (!roomId || !delta) return;

            const rooms = getRoomsArray(state.data);
            const idx = rooms.findIndex((r) => Number(r.id) === roomId);
            if (idx < 0) return;

            const cur = Number((rooms[idx] as any).memberCount ?? 0);
            const next = Math.max(0, cur + delta);

            const nextRooms = rooms.slice();
            nextRooms[idx] = {
                ...nextRooms[idx],
                memberCount: next,
            };

            setRoomsArray(state.data, nextRooms);
        },

        applyIncomingMessageToRooms(
            state,
            action: PayloadAction<{ msg: IncomingMessageLite; currentUserId: number }>
        ) {
            const { msg, currentUserId } = action.payload;
            const roomId = Number(msg.chatRoomId ?? 0);
            const msgId = Number(msg.id ?? 0);

            if (!roomId || !msgId) return;

            ensureDataShape(state);

            const rooms = getRoomsArray(state.data);
            const idx = rooms.findIndex((r) => Number(r.id) === roomId);

            const lastTime = normalizeTime(msg.addedTime ?? msg.updatedTime);
            const previewText = contentToPreview(msg.content, msg.isDeleted);
            const previewPayload =
                msg.content != null
                    ? safeStringify(msg.content)
                    : safeStringify({ type: "text", text: previewText });

            const senderId = Number(msg.sender?.id ?? 0);
            const isMine = senderId > 0 && senderId === Number(currentUserId || 0);
            const isViewing = Number(state.activeRoomId ?? 0) === roomId;

            if (idx < 0) {
                const stubRoom = buildRoomStubFromMessage(msg, currentUserId, state.activeRoomId);
                setRoomsArray(state.data!, [stubRoom, ...rooms]);
                return;
            }

            const room: any = rooms[idx];
            const isSameLastMessage = Number(room?.lastMessageId ?? 0) === msgId;
            const currentUnread = Math.max(0, Number(room?.unreadCount ?? 0));

            let nextUnread = currentUnread;
            if (isViewing) {
                nextUnread = 0;
            } else if (!isMine && !isSameLastMessage) {
                nextUnread = currentUnread + 1;
            }

            const updatedRoom: ChatRoom = {
                ...room,
                unreadCount: nextUnread,
                lastMessageId: msgId as any,
                lastMessageTime: lastTime as any,
                lastTime: lastTime as any,
                updatedTime: lastTime as any,
                lastMessagePreview: previewPayload as any,
                lastMessage: previewText as any,
                lastMessageType: msg.content?.type ?? room?.lastMessageType,
                lastMessageSenderId: (senderId || room?.lastMessageSenderId || null) as any,
                lastMessageSenderName:
                    msg.sender?.fullName ?? room?.lastMessageSenderName ?? null,
                type: (msg.typeRoom ?? room?.type ?? room?.typeRoom) as any,
                typeRoom: (msg.typeRoom ?? room?.typeRoom ?? room?.type) as any,
                avatarSlug:
                    msg.roomAvatarSlug ??
                    room?.avatarSlug ??
                    room?.imageSlug ??
                    msg.sender?.avatarSlug ??
                    null,
                imageSlug:
                    msg.roomAvatarSlug ??
                    room?.imageSlug ??
                    room?.avatarSlug ??
                    msg.sender?.avatarSlug ??
                    null,
                isStub: room?.isStub ?? false,
            };

            const nextRooms = rooms.slice();
            nextRooms.splice(idx, 1);
            nextRooms.unshift(updatedRoom);

            setRoomsArray(state.data!, nextRooms);
        },

        updateRoomInfoFromSocket(
            state,
            action: PayloadAction<{
                roomId: number;
                changes: RoomInfoChanges;
                updatedTime?: string | null;
            }>
        ) {
            ensureDataShape(state);

            const roomId = Number(action.payload?.roomId ?? 0);
            if (!roomId) return;

            const changes = action.payload?.changes ?? {};
            const updatedTime = action.payload?.updatedTime ?? null;

            const rooms = getRoomsArray(state.data);
            const idx = rooms.findIndex((r) => Number(r.id) === roomId);

            if (idx < 0) {
                const fallbackTime = normalizeTime(updatedTime);

                const stub: any = {
                    id: roomId,
                    name: changes.name ?? "Cuộc trò chuyện",
                    fullName: changes.name ?? "Cuộc trò chuyện",
                    allowChat: changes.allowChat ?? 1,
                    avatarSlug: changes.imageSlug ?? null,
                    imageSlug: changes.imageSlug ?? null,
                    themeColorKey: changes.themeColorKey ?? null,
                    unreadCount: 0,
                    memberCount: 0,
                    lastMessageTime: fallbackTime,
                    lastTime: fallbackTime,
                    updatedTime: fallbackTime,
                    lastMessage: "",
                    lastMessagePreview: safeStringify({ type: "text", text: "" }),
                    isStub: true,
                };

                setRoomsArray(state.data!, [stub as ChatRoom, ...rooms]);
                return;
            }

            const currentRoom: any = rooms[idx];
            const nextRoom: any = {
                ...currentRoom,
            };

            if (changes.name !== undefined && changes.name !== null) {
                nextRoom.name = changes.name;
                nextRoom.fullName = changes.name;
            }

            if (changes.allowChat !== undefined && changes.allowChat !== null) {
                nextRoom.allowChat = changes.allowChat;
            }

            if (changes.imageSlug !== undefined) {
                nextRoom.avatarSlug = changes.imageSlug;
                nextRoom.imageSlug = changes.imageSlug;
            }

            if (changes.themeColorKey !== undefined) {
                nextRoom.themeColorKey = changes.themeColorKey;
            }

            if (updatedTime !== undefined && updatedTime !== null) {
                nextRoom.updatedTime = updatedTime;
            }

            const nextRooms = rooms.slice();
            nextRooms[idx] = nextRoom;

            setRoomsArray(state.data!, nextRooms);
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(getChatRoomsByUser.pending, (state, action) => {
                state.error = null;

                const nextQuery: ChatRoomQuery = {
                    ...action.meta.arg,
                    cursor: null,
                };

                const prevKey = makeQueryKey(state.lastQuery);
                const nextKey = makeQueryKey(nextQuery);
                const queryChanged = prevKey !== nextKey;

                state.lastQuery = nextQuery;
                state.currentRequestId = action.meta.requestId;
                state.loadingMore = false;

                if (queryChanged) {
                    state.data = null;
                    state.loading = true;
                    state.fetching = false;
                    return;
                }

                if (state.data) {
                    state.fetching = true;
                    state.loading = false;
                } else {
                    state.loading = true;
                    state.fetching = false;
                }
            })
            .addCase(getChatRoomsByUser.fulfilled, (state, action) => {
                if (state.currentRequestId !== action.meta.requestId) return;

                state.loading = false;
                state.fetching = false;
                state.currentRequestId = null;

                const incoming = action.payload;
                const incomingRooms = getRoomsArray(incoming);

                state.data = {
                    ...(incoming as any),
                    list: incomingRooms,
                } as any;
            })
            .addCase(getChatRoomsByUser.rejected, (state, action) => {
                if (state.currentRequestId !== action.meta.requestId) return;

                state.loading = false;
                state.fetching = false;
                state.currentRequestId = null;
                state.error = (action.payload as string) || "Unknown error";
            })
            .addCase(loadMoreChatRooms.pending, (state) => {
                state.loadingMore = true;
                state.error = null;
            })
            .addCase(loadMoreChatRooms.fulfilled, (state, action) => {
                state.loadingMore = false;

                if (!state.data) {
                    state.data = {
                        ...(action.payload as any),
                        list: getRoomsArray(action.payload),
                    } as any;
                    return;
                }

                const prev = getRoomsArray(state.data);
                const next = getRoomsArray(action.payload);

                setRoomsArray(state.data, mergeRooms(prev, next));
                state.data.hasMore = !!action.payload?.hasMore;
                state.data.nextCursor = action.payload?.nextCursor ?? null;
            })
            .addCase(loadMoreChatRooms.rejected, (state, action) => {
                state.loadingMore = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const {
    clearChatRooms,
    setActiveRoomId,
    markRoomRead,
    applyIncomingMessageToRooms,
    applyRoomMemberCountDeltaToRooms,
    updateRoomInfoFromSocket,
} = chatRoomSlice.actions;

export default chatRoomSlice.reducer;