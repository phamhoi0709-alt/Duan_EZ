import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { getChatRoomsByUser, loadMoreChatRooms } from "../store/chatRoomSlice";
import type { ChatRoom, ChatRoomQuery } from "../types/chat.types";

function useDebounce<T>(value: T, delayMs = 300) {
    const [v, setV] = React.useState(value);
    React.useEffect(() => {
        const t = setTimeout(() => setV(value), delayMs);
        return () => clearTimeout(t);
    }, [value, delayMs]);
    return v;
}

export function useChatSearch(args?: { limit?: number; initialType?: string }) {
    const limit = args?.limit ?? 50;
    const initialType = args?.initialType ?? "all";

    const dispatch = useAppDispatch();
    const { data, loading, loadingMore, error } = useAppSelector((s) => s.chatRoom);

    const rooms: ChatRoom[] = React.useMemo(() => {
        const list = (data as any)?.list;
        return Array.isArray(list) ? (list as ChatRoom[]) : [];
    }, [data]);

    const hasMore = !!(data as any)?.hasMore;
    const nextCursor: string | null = ((data as any)?.nextCursor ?? null) as any;

    const [keyword, setKeyword] = React.useState("");
    const debounced = useDebounce(keyword, 300);

    const [type, setType] = React.useState<string>(initialType);

    const fetch = React.useCallback(
        (next?: Partial<ChatRoomQuery>) => {
            const q: ChatRoomQuery = {
                limit,
                name: debounced?.trim?.() ?? "",
                type: (next?.type ?? type ?? "all") as any,
                cursor: null,
            };
            return dispatch(getChatRoomsByUser(q));
        },
        [dispatch, debounced, type, limit]
    );

    React.useEffect(() => {
        fetch();
    }, [debounced]);

    const toggleType = React.useCallback(() => {
        const next = type === "all" ? "private" : "all";
        setType(next);
        fetch({ type: next });
    }, [type, fetch]);

    const loadMore = React.useCallback(() => {
        if (loading || loadingMore) return;
        if (!hasMore || !nextCursor) return;
        dispatch(loadMoreChatRooms());
    }, [dispatch, loading, loadingMore, hasMore, nextCursor]);

    return {
        // state
        loading,
        loadingMore,
        error,

        // paging
        hasMore,
        nextCursor,
        loadMore,

        // data
        rooms,

        // query UI
        keyword,
        setKeyword,
        debounced,
        type,
        setType,
        toggleType,

        // actions
        fetch,
    };
}