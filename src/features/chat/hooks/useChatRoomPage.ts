import * as React from "react";
import type { ChatMessageApi, ChatRoomDetailPayload } from "../types/chatDetail.types";
import type { ChatMessageUi, ChatRoomUi } from "../types/chatUi.types";

import { parseApiTimeToMs } from "../utils/chatUtils";
import { fetchChatRoomDetail } from "../api/chatParticipantApi";
import { useChatSocket } from "../socket/ChatSocketProvider";
import { mediaUrl, uploadMultipleFiles } from "../../../shared/config/media";

type State = {
    room: ChatRoomUi | null;
    messagesChron: ChatMessageUi[];
    loading: boolean;
    loadingMore: boolean;
    error: string | null;

    paging: {
        limit: number;
        hasMore: boolean;
        nextCursor: string | null;
    };

    readState: { lastReadMessageId: number | null };
    unreadMeta: { firstUnreadMessageId: number | null; separatorLabel: string };

    isMuted: boolean;
};

type CachedRoomState = {
    room: ChatRoomUi | null;
    messagesChron: ChatMessageUi[];
    lastReadMessageId: number | null;
    firstUnreadMessageId: number | null;
    unreadLabel: string;
    paging: {
        limit: number;
        hasMore: boolean;
        nextCursor: string | null;
    };
    isMuted: boolean;
    updatedAt: number;
};

const roomMemoryCache = new Map<number, CachedRoomState>();

function buildInitialState(
    roomId: number,
    limit: number,
    seedRoom?: ChatRoomUi | null
): State {
    const cached = roomMemoryCache.get(roomId);

    return {
        room: cached?.room ?? seedRoom ?? null,
        messagesChron: cached?.messagesChron ?? [],
        loading: !(cached?.messagesChron?.length || cached?.room || seedRoom),
        loadingMore: false,
        error: null,
        paging: cached?.paging ?? { limit, hasMore: false, nextCursor: null },
        readState: { lastReadMessageId: cached?.lastReadMessageId ?? null },
        unreadMeta: {
            firstUnreadMessageId: cached?.firstUnreadMessageId ?? null,
            separatorLabel: cached?.unreadLabel ?? "Tin nhắn chưa đọc",
        },
        isMuted: cached?.isMuted ?? false,
    };
}

function normalizeRoom(payload: ChatRoomDetailPayload): ChatRoomUi {
    const r = payload?.room ?? ({} as any);

    return {
        id: Number(r.id ?? 0),
        name: r.name ?? "",
        type: r.type ?? "",
        status: Number(r.status ?? 0),
        memberCount: Number(r.memberCount ?? 0),
        unreadCount: Number(payload?.readState?.unreadCount ?? r.unreadCount ?? 0),
        allowChat: Number(r.allowChat ?? 1),
        avatarSlug: r.avatarSlug ?? null,
        isMuted: payload?.isMuted ?? false,
        userAdminId: Number(r.userIdAdmin) || null,
    } as ChatRoomUi;
}

function normalizeReplyTo(rt: any) {
    if (!rt) return null;

    const c: any = rt?.content ?? {};
    const rawType = String(c?.type ?? "text").trim().toLowerCase();

    const senderId = Number(rt?.sender?.id ?? 0);
    const senderFullName = String(rt?.sender?.fullName ?? "");
    const isSystem = senderId === 0 || senderFullName.toLowerCase() === "system";

    const ct = rawType === "notify" || (isSystem && rawType === "text") ? "notify" : rawType;

    let text = "";
    if (ct === "notify") text = String(c?.text ?? "");
    else if (ct === "text") text = String(c?.text ?? "");
    else if (ct === "link") text = String(c?.text ?? "");
    else if (ct === "media") text = String(c?.caption ?? "");
    else if (ct === "file") text = String(c?.caption ?? "");
    else if (ct === "location") text = String(c?.label ?? "");
    else if (ct === "voice") text = "";

    const avatarSlug = rt?.sender?.avatarSlug;

    return {
        id: Number(rt?.id ?? 0),
        type: ct,
        text,
        isDeleted: !!rt?.isDeleted,
        sender: {
            id: senderId,
            fullName: rt?.sender?.fullName ?? (isSystem ? "System" : "Người dùng"),
            avatarUri: avatarSlug ? mediaUrl(String(avatarSlug)) : null,
        },
        mediaItems:
            ct === "media"
                ? (Array.isArray(c?.items) ? c.items : []).map((it: any) => ({
                    fileId: Number(it?.fileId ?? 0),
                    mediaType: it?.type ?? "",
                    extension: it?.extension ?? "",
                    url: mediaUrl(it?.url ?? it?.slug ?? null),
                    slug: it?.slug ?? null,
                    thumbnail: mediaUrl(it?.thumbnail ?? it?.slug ?? null),
                    title: it?.title ?? null,
                    description: it?.description ?? null,
                }))
                : [],
    };
}

function normalizeOneMessage(m: any): ChatMessageUi {
    const content: any = m?.content ?? {};
    const rawType = String(content?.type ?? "text").trim().toLowerCase();

    const senderId = Number(m?.sender?.id ?? 0);
    const senderName = String(m?.sender?.fullName ?? "");
    const isSystem = senderId === 0 || senderName.toLowerCase() === "system";

    const ct = rawType === "notify" || (isSystem && rawType === "text") ? "notify" : rawType;

    const avatarSlug = m?.sender?.avatarSlug;
    const base: any = {
        id: Number(m?.id ?? 0),
        chatRoomId: Number(m?.chatRoomId ?? 0),
        replyToId: Number(m?.replyToId ?? 0),
        replyTo: normalizeReplyTo(m?.replyTo),
        sender: {
            id: senderId,
            fullName: senderName || (isSystem ? "System" : "Người dùng"),
            avatarUri: avatarSlug ? mediaUrl(String(avatarSlug)) : null,
        },
        type: ct,
        addedTime: parseApiTimeToMs(m?.addedTime),
        isEdited: !!m?.isEdited,
        isDeleted: !!m?.isDeleted,
        sendingStatus: "sent",
    };

    if (ct === "notify") {
        return {
            ...base,
            text: String(content?.text ?? ""),
        } as any;
    }

    if (ct === "text") {
        return {
            ...base,
            text: String(content?.text ?? ""),
        } as ChatMessageUi;
    }

    if (ct === "link") {
        return {
            ...base,
            text: String(content?.text ?? ""),
            link: {
                url: String(content?.link ?? ""),
                domain: content?.domain ?? "",
                title: content?.title ?? "",
                description: content?.description ?? "",
                thumbnail: content?.thumbnail ?? "",
            },
        } as any;
    }

    if (ct === "media") {
        const items = Array.isArray(content?.items) ? content.items : [];
        return {
            ...base,
            text: String(content?.caption ?? ""),
            mediaItems: items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                mediaType: it?.type ?? "",
                extension: it?.extension ?? "",
                url: mediaUrl(it?.url ?? it?.slug ?? null),
                slug: it?.slug ?? null,
                thumbnail: mediaUrl(it?.thumbnail ?? it?.slug ?? null),
                title: it?.title ?? null,
                description: it?.description ?? null,
            })),
        } as any;
    }

    if (ct === "file") {
        const items = Array.isArray(content?.items) ? content.items : [];
        return {
            ...base,
            text: String(content?.caption ?? ""),
            fileItems: items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                name: it?.name ?? "File",
                size: Number(it?.size ?? 0),
                extension: it?.extension ?? "",
                mimeType: it?.mimeType ?? "",
                url: mediaUrl(it?.url ?? it?.slug ?? null),
                slug: it?.slug ?? null,
            })),
        } as any;
    }

    if (ct === "location") {
        return {
            ...base,
            text: String(content?.label ?? ""),
            location: {
                lat: Number(content?.lat ?? 0),
                lng: Number(content?.lng ?? 0),
                label: String(content?.label ?? ""),
            },
        } as any;
    }

    if (ct === "voice") {
        return {
            ...base,
            text: "",
            voice: {
                fileId: Number(content?.fileId ?? 0),
                duration: Number(content?.duration ?? 0),
                url: mediaUrl(content?.url ?? content?.slug ?? null),
                slug: content?.slug ?? null,
            },
        } as any;
    }

    return {
        ...base,
        type: "text",
        text: "",
    } as any;
}

function normalizeMessages(payload: ChatRoomDetailPayload): ChatMessageUi[] {
    const msgs = (payload?.room?.messages ?? []) as any[];
    const list = msgs.map((m) => normalizeOneMessage(m));
    list.sort((a, b) => a.addedTime - b.addedTime);
    return list;
}

function mergeChron(oldChron: ChatMessageUi[], incomingChron: ChatMessageUi[]) {
    const map = new Map<number, ChatMessageUi>();

    for (const m of oldChron) map.set(m.id, m);
    for (const m of incomingChron) map.set(m.id, m);

    const merged = Array.from(map.values());
    merged.sort((a, b) => a.addedTime - b.addedTime);
    return merged;
}

function markMessageDeleted(oldChron: ChatMessageUi[], messageId: number) {
    return oldChron.map((m: any) => {
        if (Number(m.id) !== Number(messageId)) return m;

        return {
            ...m,
            isDeleted: true,
            isEdited: false,
            text: "",
            mediaItems: [],
            fileItems: [],
            link: undefined,
            voice: undefined,
            location: undefined,
            reactions: [],
            sendingStatus: "sent",
        };
    });
}

function normalizeTextForMatch(value?: string | null) {
    return String(value ?? "").trim().replace(/\s+/g, " ");
}

function findOptimisticMatchIndex(
    list: ChatMessageUi[],
    incoming: ChatMessageUi,
    currentUserId: number
) {
    if (Number((incoming as any)?.sender?.id ?? 0) !== Number(currentUserId)) return -1;

    const incomingType = String((incoming as any)?.type ?? "text").toLowerCase();

    return list.findIndex((m: any) => {
        if (Number(m?.id ?? 0) > 0) return false;
        if (Number(m?.sender?.id ?? 0) !== Number(currentUserId)) return false;

        const localType = String(m?.type ?? "text").toLowerCase();
        if (localType !== incomingType) return false;

        if (incomingType === "text") {
            const sameText =
                normalizeTextForMatch(m?.text) === normalizeTextForMatch((incoming as any)?.text);
            if (!sameText) return false;
            
            const localTime = Number(m?.addedTime ?? 0);
            const incomingTime = Number(incoming?.addedTime ?? 0);
            const nearTime = Math.abs(localTime - incomingTime) < 5 * 60 * 1000;
            return nearTime;
        }

        if (incomingType === "media") {
            const localCaption = normalizeTextForMatch(m?.text);
            const incomingCaption = normalizeTextForMatch((incoming as any)?.text);
            const sameCaption = localCaption === incomingCaption;
            
            const localCount = (m?.mediaItems ?? []).length;
            const incomingCount = ((incoming as any)?.mediaItems ?? []).length;
            const sameCount = localCount === incomingCount && localCount > 0;
            
            return sameCaption && sameCount;
        }

        if (incomingType === "file") {
            const localCaption = normalizeTextForMatch(m?.text);
            const incomingCaption = normalizeTextForMatch((incoming as any)?.text);
            const sameCaption = localCaption === incomingCaption;
            
            const localCount = (m?.fileItems ?? []).length;
            const incomingCount = ((incoming as any)?.fileItems ?? []).length;
            const sameCount = localCount === incomingCount && localCount > 0;
            
            return sameCaption && sameCount;
        }

        if (incomingType === "link") {
            const sameLink =
                String((m as any)?.link?.url ?? "").trim() ===
                String((incoming as any)?.link?.url ?? "").trim();
            return sameLink;
        }

        return false;
    });
}

function mergeIncomingRealtime(
    oldChron: ChatMessageUi[],
    incoming: ChatMessageUi,
    currentUserId: number
) {
    if (oldChron.some((m) => Number(m.id) === Number(incoming.id))) {
        return mergeChron(oldChron, [incoming]);
    }

    const optimisticIndex = findOptimisticMatchIndex(oldChron, incoming, currentUserId);
    if (optimisticIndex >= 0) {
        const next = [...oldChron];
        next.splice(optimisticIndex, 1, {
            ...(incoming as any),
            sendingStatus: "sent",
        });
        next.sort((a, b) => a.addedTime - b.addedTime);
        return next;
    }

    return mergeChron(oldChron, [incoming]);
}

function extractDomainFromUrl(input?: string | null) {
    const raw = String(input ?? "").trim();
    if (!raw) return "";

    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const match = normalized.match(/^https?:\/\/([^/?#]+)/i);

    return match?.[1] ?? "";
}

function guessMimeTypeFromName(name?: string | null) {
    const lower = String(name ?? "").toLowerCase();

    if (lower.endsWith(".pdf")) return "application/pdf";
    if (lower.endsWith(".doc")) return "application/msword";
    if (lower.endsWith(".docx")) {
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
    if (lower.endsWith(".xls")) return "application/vnd.ms-excel";
    if (lower.endsWith(".xlsx")) {
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    }
    if (lower.endsWith(".ppt")) return "application/vnd.ms-powerpoint";
    if (lower.endsWith(".pptx")) {
        return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    }
    if (lower.endsWith(".txt")) return "text/plain";
    if (lower.endsWith(".zip")) return "application/zip";
    if (lower.endsWith(".rar")) return "application/vnd.rar";
    if (lower.endsWith(".mp3")) return "audio/mpeg";
    if (lower.endsWith(".m4a")) return "audio/mp4";
    if (lower.endsWith(".wav")) return "audio/wav";
    if (lower.endsWith(".aac")) return "audio/aac";
    return "application/octet-stream";
}

function guessExtension(name?: string | null, mimeType?: string | null) {
    const safeName = String(name ?? "").trim();
    const lastDot = safeName.lastIndexOf(".");
    if (lastDot >= 0 && lastDot < safeName.length - 1) {
        return safeName.slice(lastDot + 1).toLowerCase();
    }

    const mime = String(mimeType ?? "").toLowerCase();
    if (mime === "application/pdf") return "pdf";
    if (mime.includes("word")) return "docx";
    if (mime.includes("sheet")) return "xlsx";
    if (mime.includes("presentation")) return "pptx";
    if (mime === "text/plain") return "txt";
    if (mime === "audio/mpeg") return "mp3";
    if (mime === "audio/mp4") return "m4a";
    if (mime === "audio/wav") return "wav";
    if (mime === "audio/aac") return "aac";
    return "";
}

type IncomingWs =
    | { type: "message"; payload: ChatMessageApi }
    | {
        type: "read";
        payload: {
            roomId: number;
            userId: number;
            lastReadMessageId: number;
            updatedTime?: string;
        };
    }
    | {
        type: "message_delete";
        payload: {
            messageId: number;
            userId: number;
            deletedForAll: boolean;
            userResponse?: {
                id: number;
                fullName?: string | null;
                avatarSlug?: string | null;
            };
        };
        chatRoomId?: number;
    }
    | {
        type: "room_updated";
        payload: {
            action?: string;
            chatRoomId: number;
            updatedBy?: number;
            operator?: {
                id: number;
                fullName?: string | null;
                avatarSlug?: string | null;
            };
            changes?: {
                name?: string | null;
                allowChat?: 0 | 1 | null;
                imageSlug?: string | null;
                themeColorKey?: string | null;
            };
            updatedTime?: string | null;
        };
    }
    | { type: string;[k: string]: any };

type OutgoingWs =
    | {
        type: "message";
        message: {
            chatRoomId: number;
            replyToId: number;
            content: { type: string;[k: string]: any };
        };
    }
    | { type: "read"; roomId: number; lastReadMessageId: number }
    | {
        type: "message_delete";
        chatRoomId: number;
        messageId: number;
        deleteAll: boolean;
    }
    | { type: string;[k: string]: any };

export function useChatRoomPage(
    roomId: number,
    currentUserId: number,
    limit = 10,
    autoFetch = true,
    seedRoom?: ChatRoomUi | null
) {
    const socket = useChatSocket();

    const buildState = React.useCallback(
        () => buildInitialState(roomId, limit, seedRoom),
        [roomId, limit, seedRoom]
    );

    const [state, setState] = React.useState<State>(() => buildState());

    const readMapRef = React.useRef<Map<number, number>>(new Map());
    const [readVersion, setReadVersion] = React.useState(0);
    const lastSentReadRef = React.useRef<number>(0);

    React.useEffect(() => {
        setState(buildState());
        readMapRef.current.clear();
        lastSentReadRef.current = 0;
        setReadVersion((x) => x + 1);
    }, [buildState, currentUserId]);

    React.useEffect(() => {
        if (!roomId) return;
        if (!state.room && state.messagesChron.length === 0) return;

        roomMemoryCache.set(roomId, {
            room: state.room,
            messagesChron: state.messagesChron,
            lastReadMessageId: state.readState.lastReadMessageId,
            firstUnreadMessageId: state.unreadMeta.firstUnreadMessageId,
            unreadLabel: state.unreadMeta.separatorLabel,
            paging: state.paging,
            isMuted: state.isMuted,
            updatedAt: Date.now(),
        });
    }, [
        roomId,
        state.room,
        state.messagesChron,
        state.readState.lastReadMessageId,
        state.unreadMeta.firstUnreadMessageId,
        state.unreadMeta.separatorLabel,
        state.paging,
        state.isMuted,
    ]);

    const pagingRef = React.useRef(state.paging);
    React.useEffect(() => {
        pagingRef.current = state.paging;
    }, [state.paging]);

    React.useEffect(() => {
        if (!autoFetch || !roomId) return;
        if (!socket || typeof socket.subscribe !== "function") return;

        const unsub = socket.subscribe((evt: IncomingWs) => {
            if (!evt || typeof evt !== "object") return;

            if (evt.type === "message" && (evt as any).payload) {
                const payload = (evt as any).payload;
                if (Number(payload.chatRoomId) !== Number(roomId)) return;

                const ui = normalizeOneMessage(payload);
                setState((s) => ({
                    ...s,
                    messagesChron: mergeIncomingRealtime(
                        s.messagesChron,
                        ui,
                        currentUserId
                    ),
                }));
                return;
            }

            if (evt.type === "message_delete" && (evt as any).payload) {
                const p = (evt as any).payload;
                const eventRoomId = Number(
                    (evt as any)?.chatRoomId ?? p?.chatRoomId ?? roomId
                );
                if (eventRoomId !== Number(roomId)) return;

                const messageId = Number(p?.messageId ?? 0);
                if (!messageId) return;

                setState((s) => ({
                    ...s,
                    messagesChron: markMessageDeleted(s.messagesChron, messageId),
                }));
                return;
            }

            if (evt.type === "read" && (evt as any).payload) {
                const p = (evt as any).payload as {
                    roomId: number;
                    userId: number;
                    lastReadMessageId: number;
                };

                if (Number(p.roomId) !== Number(roomId)) return;

                const uid = Number(p.userId);
                const last = Number(p.lastReadMessageId);
                const prev = readMapRef.current.get(uid) ?? 0;

                if (last > prev) {
                    readMapRef.current.set(uid, last);
                    setReadVersion((x) => x + 1);
                }
                return;
            }

            if (evt.type === "room_updated" && (evt as any).payload) {
                const p = (evt as any).payload;
                if (Number(p?.chatRoomId ?? 0) !== Number(roomId)) return;

                const changes = p?.changes ?? {};

                setState((s) => {
                    if (!s.room) return s;

                    const nextRoom: any = { ...s.room };

                    if (changes.name !== undefined && changes.name !== null) {
                        nextRoom.name = changes.name;
                    }

                    if (changes.allowChat !== undefined && changes.allowChat !== null) {
                        nextRoom.allowChat = Number(changes.allowChat) === 0 ? 0 : 1;
                    }

                    if (changes.imageSlug !== undefined) {
                        nextRoom.avatarSlug = changes.imageSlug;
                    }

                    if (changes.themeColorKey !== undefined) {
                        nextRoom.themeColorKey = changes.themeColorKey;
                    }

                    return {
                        ...s,
                        room: nextRoom,
                    };
                });

                return;
            }
        });

        return () => {
            try {
                if (typeof unsub === "function") unsub();
            } catch {
                //
            }
        };
    }, [autoFetch, roomId, socket, currentUserId]);

    const fetchInitial = React.useCallback(
        async ({ silent = false }: { silent?: boolean } = {}) => {
            try {
                setState((s) => ({
                    ...s,
                    loading: silent ? s.loading : s.messagesChron.length === 0 && !s.room,
                    error: null,
                    paging: { ...s.paging, limit },
                }));

                const res = await fetchChatRoomDetail(roomId, limit, null);
                const payload = (res as any).payload as ChatRoomDetailPayload;
                const msgs = normalizeMessages(payload);
                const room = normalizeRoom(payload);

                setState((s) => ({
                    ...s,
                    room,
                    messagesChron: mergeChron(s.messagesChron, msgs),
                    loading: false,
                    loadingMore: false,
                    error: null,
                    paging: {
                        limit: Number(payload?.paging?.limit ?? limit),
                        hasMore: !!payload?.paging?.hasMore,
                        nextCursor: payload?.paging?.nextCursor ?? null,
                    },
                    readState: {
                        lastReadMessageId: payload?.readState?.lastReadMessageId ?? null,
                    },
                    unreadMeta: {
                        firstUnreadMessageId:
                            payload?.unreadMeta?.firstUnreadMessageId ?? null,
                        separatorLabel:
                            payload?.unreadMeta?.separatorLabel ?? "Tin nhắn chưa đọc",
                    },
                    isMuted: payload?.isMuted ?? false,
                }));
            } catch (e: any) {
                const msg = e?.response?.data?.message || e?.message || "Fetch chat room failed";
                setState((s) => ({ ...s, loading: false, loadingMore: false, error: msg }));
            }
        },
        [roomId, limit]
    );

    const loadMore = React.useCallback(async () => {
        const p = pagingRef.current;
        if (!p?.nextCursor || !p?.hasMore) return;

        setState((s) => ({ ...s, loadingMore: true }));

        try {
            const res = await fetchChatRoomDetail(roomId, p.limit, p.nextCursor);
            const payload = (res as any).payload as ChatRoomDetailPayload;
            const incoming = normalizeMessages(payload);

            setState((s) => ({
                ...s,
                messagesChron: mergeChron(s.messagesChron, incoming),
                paging: {
                    limit: Number(payload?.paging?.limit ?? s.paging.limit),
                    hasMore: !!payload?.paging?.hasMore,
                    nextCursor: payload?.paging?.nextCursor ?? null,
                },
                loadingMore: false,
                error: null,
                isMuted: payload?.isMuted ?? s.isMuted,
                room: s.room
                    ? {
                        ...s.room,
                        userAdminId:
                            Number(
                                (payload as any)?.room?.userIdAdmin ??
                                (payload as any)?.room?.userAdminId ??
                                s.room.userAdminId ??
                                0
                            ) || null,
                        allowChat:
                            Number((payload as any)?.room?.allowChat ?? s.room.allowChat ?? 1) === 0
                                ? 0
                                : 1,
                        name: (payload as any)?.room?.name ?? s.room.name,
                        avatarSlug:
                            (payload as any)?.room?.avatarSlug !== undefined
                                ? (payload as any)?.room?.avatarSlug
                                : s.room.avatarSlug,
                    }
                    : s.room,
            }));
        } catch (e: any) {
            const msg = e?.response?.data?.message || e?.message || "Load more failed";
            setState((s) => ({ ...s, loadingMore: false, error: msg }));
        }
    }, [roomId]);

    React.useEffect(() => {
        if (!autoFetch || !roomId) return;
        fetchInitial({ silent: true });
    }, [autoFetch, roomId, fetchInitial]);

    const getSeenCountForMessage = React.useCallback((msgId: number, me: number) => {
        let c = 0;
        const meId = Number(me);
        const mId = Number(msgId);

        for (const [uid, lastId] of readMapRef.current.entries()) {
            if (Number(uid) === meId) continue;
            if (Number(lastId) >= mId) c++;
        }
        return c;
    }, []);

    const sendRead = React.useCallback(
        async (lastReadMessageId: number) => {
            if (!autoFetch || !roomId) return false;

            const lastId = Number(lastReadMessageId);
            if (!lastId || lastId <= 0) return false;
            if (lastId <= (lastSentReadRef.current || 0)) return true;

            lastSentReadRef.current = lastId;

            setState((s) => {
                const prev = s.readState.lastReadMessageId ?? 0;
                if (lastId <= prev) return s;
                return { ...s, readState: { lastReadMessageId: lastId } };
            });

            const payload: OutgoingWs = { type: "read", roomId, lastReadMessageId: lastId };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendText = React.useCallback(
        async (text: string, replyToId = 0) => {
            if (!autoFetch || !roomId) return false;

            const trimmed = String(text ?? "").trim();
            if (!trimmed) return false;

            const now = Date.now();
            const tempId = -now;

            const optimisticMessage: ChatMessageUi = {
                id: tempId,
                chatRoomId: roomId,
                sender: {
                    id: currentUserId,
                    fullName: "Bạn",
                    avatarUri: null,
                },
                type: "text",
                text: trimmed,
                addedTime: now,
                isEdited: false,
                isDeleted: false,
            } as any;

            (optimisticMessage as any).replyToId = Number(replyToId ?? 0);
            (optimisticMessage as any).replyTo = null;
            (optimisticMessage as any).sendingStatus = "sending";

            setState((s) => ({
                ...s,
                messagesChron: [...s.messagesChron, optimisticMessage],
            }));

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: { type: "text", text: trimmed, mentions: [] },
                },
            };

            if (!socket || typeof socket.send !== "function") {
                setState((s) => ({
                    ...s,
                    messagesChron: s.messagesChron.map((m: any) =>
                        Number(m.id) === tempId ? { ...m, sendingStatus: "failed" } : m
                    ),
                }));
                return false;
            }

            try {
                const r = await Promise.resolve(socket.send(payload) as any);

                // Remove optimistic message - server will broadcast the real one
                setState((s) => ({
                    ...s,
                    messagesChron: s.messagesChron.filter(
                        (m: any) => Number(m.id) !== tempId
                    ),
                }));

                if (!r) {
                    // If send failed, show error message
                    setState((s) => ({
                        ...s,
                        messagesChron: [
                            ...s.messagesChron,
                            {
                                ...optimisticMessage,
                                sendingStatus: "failed",
                            },
                        ],
                    }));
                    return false;
                }

                return true;
            } catch {
                setState((s) => ({
                    ...s,
                    messagesChron: s.messagesChron.map((m: any) =>
                        Number(m.id) === tempId ? { ...m, sendingStatus: "failed" } : m
                    ),
                }));
                return false;
            }
        },
        [autoFetch, roomId, socket, currentUserId]
    );

    const sendLinkMessage = React.useCallback(
        async (
            input: {
                url: string;
                text?: string;
                domain?: string;
                title?: string;
                description?: string;
                thumbnail?: string;
            },
            replyToId = 0
        ) => {
            if (!autoFetch || !roomId) return false;

            const url = String(input?.url ?? "").trim();
            if (!url) return false;

            let domain = String(input?.domain ?? "").trim();
            if (!domain) {
                domain = extractDomainFromUrl(url);
            }

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: {
                        type: "link",
                        text: String(input?.text ?? url),
                        link: url,
                        domain,
                        title: String(input?.title ?? ""),
                        description: String(input?.description ?? ""),
                        thumbnail: String(input?.thumbnail ?? ""),
                        mentions: [],
                    },
                },
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendMediaMessage = React.useCallback(
        async (
            items: Array<{
                fileId?: number;
                type?: string;
                extension?: string;
                slug?: string | null;
                thumbnail?: string | null;
                title?: string | null;
                description?: string | null;
            }>,
            caption = "",
            replyToId = 0
        ) => {
            if (!autoFetch || !roomId) return false;
            if (!Array.isArray(items) || items.length === 0) return false;

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: {
                        type: "media",
                        caption,
                        items: items.map((it) => {
                            const fullUrl = mediaUrl(it?.slug ?? null);

                            return {
                                fileId: Number(it?.fileId ?? 0),
                                type: it?.type ?? "image",
                                extension: it?.extension ?? "",
                                url: it?.slug ?? null,
                                thumbnail: fullUrl,
                                title: it?.title ?? null,
                                description: it?.description ?? null,
                            };
                        }),
                        mentions: [],
                    },
                },
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendMediaFromPicker = React.useCallback(
        async (
            assets: Array<{
                uri: string;
                fileName?: string;
                type?: string;
            }>,
            caption = "",
            replyToId = 0
        ) => {
            if (!Array.isArray(assets) || assets.length === 0) return false;

            const uploadRes = await uploadMultipleFiles(
                assets.map((a) => ({
                    uri: a.uri,
                    name: a.fileName,
                    type: a.type,
                }))
            );

            const uploadedList = Array.isArray((uploadRes as any)?.payload)
                ? (uploadRes as any).payload
                : [];

            const items = uploadedList.map((it: any) => {
                const mimeType = String(it?.mimeType ?? "").toLowerCase();
                const ext = String(it?.extension ?? "").toLowerCase();

                let mediaType = "image";
                if (mimeType.startsWith("video/")) mediaType = "video";
                else if (mimeType.startsWith("audio/")) mediaType = "audio";
                else if (mimeType.startsWith("image/")) mediaType = "image";
                else if (Number(it?.fileType ?? 0) === 2) mediaType = "video";

                const slug = it?.slug ? String(it.slug) : null;

                return {
                    fileId: Number(it?.id ?? 0),
                    type: mediaType,
                    extension: ext,
                    slug,
                    thumbnail: slug,
                    title: it?.fileName ?? null,
                    description: null,
                };
            });

            if (!items.length) {
                throw new Error("Upload thành công nhưng không có file hợp lệ");
            }

            return sendMediaMessage(items, caption, replyToId);
        },
        [sendMediaMessage]
    );

    const sendFileMessage = React.useCallback(
        async (
            items: Array<{
                fileId?: number;
                name?: string;
                size?: number;
                extension?: string;
                mimeType?: string;
            }>,
            caption = "",
            replyToId = 0
        ) => {
            if (!autoFetch || !roomId) return false;
            if (!Array.isArray(items) || items.length === 0) return false;

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: {
                        type: "file",
                        caption,
                        items: items.map((it) => ({
                            fileId: Number(it?.fileId ?? 0),
                            name: String(it?.name ?? "File"),
                            size: Number(it?.size ?? 0),
                            extension: String(it?.extension ?? ""),
                            mimeType: String(it?.mimeType ?? "application/octet-stream"),
                        })),
                    },
                },
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendFilesFromPicker = React.useCallback(
        async (
            assets: Array<{
                uri: string;
                fileName?: string;
                type?: string;
            }>,
            caption = "",
            replyToId = 0
        ) => {
            if (!Array.isArray(assets) || assets.length === 0) return false;

            const uploadRes = await uploadMultipleFiles(
                assets.map((a, index) => ({
                    uri: a.uri,
                    name: a.fileName ?? `file_${index + 1}`,
                    type: a.type ?? guessMimeTypeFromName(a.fileName),
                }))
            );

            const uploadedList = Array.isArray((uploadRes as any)?.payload)
                ? (uploadRes as any).payload
                : [];

            const items = uploadedList.map((it: any, index: number) => {
                const original = assets[index];
                const fileName =
                    String(it?.fileName ?? original?.fileName ?? `file_${index + 1}`);
                const mimeType = String(
                    it?.mimeType ?? original?.type ?? guessMimeTypeFromName(fileName)
                );
                const extension = String(
                    it?.extension ?? guessExtension(fileName, mimeType)
                );

                return {
                    fileId: Number(it?.id ?? 0),
                    name: fileName,
                    size: Number(it?.size ?? 0),
                    extension,
                    mimeType,
                };
            });

            if (!items.length) {
                throw new Error("Upload thành công nhưng không có file hợp lệ");
            }

            return sendFileMessage(items, caption, replyToId);
        },
        [sendFileMessage]
    );

    const sendLocationMessage = React.useCallback(
        async (
            input: {
                lat: number;
                lng: number;
                label: string;
            },
            replyToId = 0
        ) => {
            if (!autoFetch || !roomId) return false;

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: {
                        type: "location",
                        lat: Number(input.lat),
                        lng: Number(input.lng),
                        label: String(input.label ?? ""),
                    },
                },
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendVoiceFromFile = React.useCallback(
        async (
            asset: {
                uri: string;
                fileName?: string;
                type?: string;
                durationSec?: number;
            },
            replyToId = 0
        ) => {
            if (!autoFetch || !roomId) return false;
            if (!asset?.uri) return false;

            const uploadRes = await uploadMultipleFiles([
                {
                    uri: asset.uri,
                    name: "voice.m4a",
                    type: "audio/mp4",
                },
            ]);

            const uploaded = Array.isArray((uploadRes as any)?.payload)
                ? (uploadRes as any).payload[0]
                : null;

            if (!uploaded?.id) {
                throw new Error("Upload ghi âm thất bại");
            }

            const payload: OutgoingWs = {
                type: "message",
                message: {
                    chatRoomId: roomId,
                    replyToId,
                    content: {
                        type: "voice",
                        fileId: Number(uploaded.id),
                        duration: Number(asset.durationSec ?? 0),
                    },
                },
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    const sendDeleteMessage = React.useCallback(
        async (messageId: number, deleteAll = true) => {
            if (!autoFetch || !roomId) return false;

            const msgId = Number(messageId);
            if (!msgId) return false;

            setState((s) => ({
                ...s,
                messagesChron: markMessageDeleted(s.messagesChron, msgId),
            }));

            const payload: OutgoingWs = {
                type: "message_delete",
                chatRoomId: roomId,
                messageId: msgId,
                deleteAll,
            };

            if (!socket || typeof socket.send !== "function") return false;

            try {
                const r = await Promise.resolve(socket.send(payload) as any);
                return !!r;
            } catch {
                return false;
            }
        },
        [autoFetch, roomId, socket]
    );

    return {
        room: state.room,
        messagesChron: state.messagesChron,
        loading: state.loading,
        loadingMore: state.loadingMore,
        error: state.error,

        hasMore: state.paging.hasMore,
        nextCursor: state.paging.nextCursor,

        firstUnreadMessageId: state.unreadMeta.firstUnreadMessageId,
        unreadLabel: state.unreadMeta.separatorLabel,
        lastReadMessageId: state.readState.lastReadMessageId,

        fetchInitial,
        loadMore,

        socketStatus: socket?.status ?? null,

        sendText,
        sendRead,
        sendDeleteMessage,
        sendLinkMessage,
        sendMediaMessage,
        sendMediaFromPicker,
        sendFileMessage,
        sendFilesFromPicker,
        sendLocationMessage,
        sendVoiceFromFile,

        getSeenCountForMessage,
        readVersion,
    };
}