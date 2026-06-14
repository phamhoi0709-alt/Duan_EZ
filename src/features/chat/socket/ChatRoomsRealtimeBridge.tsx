import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
    applyIncomingMessageToRooms,
    applyRoomMemberCountDeltaToRooms,
    getChatRoomsByUser,
    updateRoomInfoFromSocket,
} from "../store/chatRoomSlice";

type Props = {
    subscribe: (fn: (evt: any) => void) => () => void;
    currentUserId: number;
};

function getRoomsArray(data: any) {
    if (!data) return [];
    const arr = data.items ?? data.data ?? data.payload ?? data.list ?? [];
    return Array.isArray(arr) ? arr : [];
}

function extractPayload(evt: any) {
    return evt?.payload ?? evt?.data ?? evt?.message ?? evt;
}

function extractRoomId(p: any) {
    return Number(p?.chatRoomId ?? p?.roomId ?? p?.id ?? 0);
}

function extractMessageId(p: any) {
    return Number(p?.messageId ?? p?.id ?? 0);
}

function extractUsersCount(p: any) {
    const arr =
        p?.participants ??
        p?.participantList ??
        p?.members ??
        p?.users ??
        p?.userIds ??
        p?.participantIds ??
        p?.targets;

    if (Array.isArray(arr)) return arr.length;

    const n = Number(p?.count ?? p?.delta ?? 0);
    return Number.isFinite(n) ? n : 0;
}

function extractUserIds(p: any): number[] {
    const raw =
        p?.userIds ??
        p?.participantIds ??
        (Array.isArray(p?.participants)
            ? p.participants.map((x: any) => x?.id ?? x?.userId)
            : null) ??
        (Array.isArray(p?.users) ? p.users.map((x: any) => x?.id ?? x?.userId) : null) ??
        (Array.isArray(p?.members) ? p.members.map((x: any) => x?.id ?? x?.userId) : null) ??
        (Array.isArray(p?.targets) ? p.targets.map((x: any) => x?.id ?? x?.userId) : null);

    if (!Array.isArray(raw)) return [];
    return raw.map((x) => Number(x)).filter((x) => Number.isFinite(x) && x > 0);
}

function extractActorUserId(p: any) {
    return Number(
        p?.userId ??
        p?.actorUserId ??
        p?.sender?.id ??
        p?.participant?.id ??
        p?.participant?.userId ??
        0
    );
}

function normalizeParticipantAction(type: string, evt: any, p: any) {
    const raw =
        type === "room_participants"
            ? String(evt?.action ?? p?.action ?? "").toLowerCase()
            : type;

    if (raw === "add" || raw === "add_room_participants") {
        return "add_room_participants";
    }

    if (raw === "remove" || raw === "remove_room_participants") {
        return "remove_room_participants";
    }

    if (raw === "leave" || raw === "leave_room") {
        return "leave_room";
    }

    if (raw === "create" || raw === "create_room") {
        return "create_room";
    }

    if (raw === "delete" || raw === "delete_room") {
        return "delete_room";
    }

    return raw;
}

export function ChatRoomsRealtimeBridge({ subscribe, currentUserId }: Props) {
    const dispatch = useAppDispatch();
    const chatRoomState = useAppSelector((s) => s.chatRoom);

    const roomsRef = React.useRef<any[]>([]);
    React.useEffect(() => {
        roomsRef.current = getRoomsArray(chatRoomState.data);
    }, [chatRoomState.data]);

    const lastQueryRef = React.useRef(chatRoomState.lastQuery);
    React.useEffect(() => {
        lastQueryRef.current = chatRoomState.lastQuery;
    }, [chatRoomState.lastQuery]);

    const currentUserIdRef = React.useRef(Number(currentUserId || 0));
    React.useEffect(() => {
        currentUserIdRef.current = Number(currentUserId || 0);
    }, [currentUserId]);

    const lastRefetchAtRef = React.useRef(0);

    const refetchRoomsThrottled = React.useCallback(() => {
        const now = Date.now();
        if (now - lastRefetchAtRef.current < 1500) return;

        lastRefetchAtRef.current = now;

        dispatch(
            getChatRoomsByUser(
                lastQueryRef.current ?? {
                    limit: 20,
                    type: "all",
                    name: "",
                    cursor: null,
                }
            )
        );
    }, [dispatch]);

    React.useEffect(() => {
        const unsub = subscribe((evt: any) => {
            if (!evt || typeof evt !== "object") return;

            const type = String(evt?.type ?? "").toLowerCase();
            const p = extractPayload(evt);
            const me = Number(currentUserIdRef.current || 0);
            const rooms = roomsRef.current;

            if (type === "message") {
                const roomId = Number(p?.chatRoomId ?? p?.roomId ?? 0);
                const msgId = Number(p?.id ?? p?.messageId ?? 0);
                if (!roomId || !msgId) return;

                dispatch(
                    applyIncomingMessageToRooms({
                        msg: {
                            chatRoomId: roomId,
                            id: msgId,
                            addedTime: p?.addedTime ?? null,
                            updatedTime: p?.updatedTime ?? null,
                            content: p?.content ?? null,
                            sender: p?.sender ?? null,
                            isDeleted: !!p?.isDeleted,
                            isEdited: !!p?.isEdited,
                            typeRoom: p?.typeRoom ?? null,
                            roomName: p?.roomName ?? null,
                            roomAvatarSlug: p?.roomAvatarSlug ?? null,
                        },
                        currentUserId: me,
                    })
                );

                return;
            }

            if (type === "message_delete") {
                const roomId = extractRoomId(p);
                const msgId = extractMessageId(p);
                if (!roomId || !msgId) return;

                const room = rooms.find((r: any) => Number(r?.id) === roomId);
                const currentLastMessageId = Number(room?.lastMessageId ?? 0);

                if (room && currentLastMessageId === msgId) {
                    refetchRoomsThrottled();
                }
                return;
            }

            if (type === "room_updated") {
                const roomId = extractRoomId(p);
                if (!roomId) return;

                dispatch(
                    updateRoomInfoFromSocket({
                        roomId,
                        changes: p?.changes ?? {},
                        updatedTime: p?.updatedTime ?? null,
                    })
                );

                return;
            }

            if (
                type === "room_participants" ||
                type === "add_room_participants" ||
                type === "remove_room_participants" ||
                type === "leave_room"
            ) {
                const action = normalizeParticipantAction(type, evt, p);

                if (action === "create_room" || action === "delete_room") {
                    refetchRoomsThrottled();
                    return;
                }

                const roomId = extractRoomId(p);
                if (!roomId) return;

                const room = rooms.find((r: any) => Number(r?.id) === roomId);
                const roomExistsInCache = !!room;

                const ids = extractUserIds(p);
                const actorUserId = extractActorUserId(p);

                const affectsMe =
                    (me > 0 && ids.includes(me)) ||
                    (me > 0 && actorUserId > 0 && actorUserId === me);

                const n = extractUsersCount(p);

                if (action === "add_room_participants") {
                    if (roomExistsInCache && n > 0) {
                        dispatch(applyRoomMemberCountDeltaToRooms({ roomId, delta: n }));
                    }

                    if (affectsMe) {
                        refetchRoomsThrottled();
                    }

                    return;
                }

                if (action === "remove_room_participants") {
                    if (roomExistsInCache && n > 0) {
                        dispatch(applyRoomMemberCountDeltaToRooms({ roomId, delta: -n }));
                    }

                    if (affectsMe) {
                        refetchRoomsThrottled();
                    }

                    return;
                }

                if (action === "leave_room") {
                    if (roomExistsInCache && n > 0) {
                        dispatch(applyRoomMemberCountDeltaToRooms({ roomId, delta: -n }));
                    }

                    if (affectsMe) {
                        refetchRoomsThrottled();
                    }

                    return;
                }
            }
        });

        return unsub;
    }, [subscribe, dispatch, refetchRoomsThrottled]);

    return null;
}