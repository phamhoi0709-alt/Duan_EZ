import * as React from "react";
import { useChatSocket } from "./ChatSocketProvider";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { applyIncomingMessageToRooms } from "../store/chatRoomSlice";

function extractPayload(evt: any) {
    return evt?.payload ?? evt?.data ?? evt?.message ?? evt;
}

export function useChatRoomsRealtime() {
    const { subscribe } = useChatSocket();
    const dispatch = useAppDispatch();

    const currentUserId = useAppSelector((s) => Number((s as any)?.auth?.user?.id ?? 0));
    const currentUserIdRef = React.useRef(currentUserId);

    React.useEffect(() => {
        currentUserIdRef.current = currentUserId;
    }, [currentUserId]);

    React.useEffect(() => {
        const unsub = subscribe((evt: any) => {
            if (!evt || typeof evt !== "object") return;

            const type = String(evt?.type ?? "").toLowerCase();
            if (type !== "message") return;

            const m = extractPayload(evt);
            if (!m) return;

            const roomId = Number(m.chatRoomId ?? m.roomId ?? 0);
            const msgId = Number(m.id ?? m.messageId ?? 0);
            if (!roomId || !msgId) return;

            dispatch(
                applyIncomingMessageToRooms({
                    msg: {
                        chatRoomId: roomId,
                        id: msgId,
                        addedTime: m.addedTime ?? null,
                        updatedTime: m.updatedTime ?? null,
                        content: m.content ?? null,
                        sender: m.sender ?? null,
                        isDeleted: !!m.isDeleted,
                        isEdited: !!m.isEdited,
                        typeRoom: m.typeRoom ?? null,
                        roomName: m.roomName ?? null,
                        roomAvatarSlug: m.roomAvatarSlug ?? null,
                    },
                    currentUserId: currentUserIdRef.current,
                })
            );
        });

        return unsub;
    }, [subscribe, dispatch]);
}