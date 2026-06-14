import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
    getChatRoomsByUser,
    clearChatRooms,
    loadMoreChatRooms,
} from "../store/chatRoomSlice";
import type { ChatRoomQuery, ChatRoom } from "../types/chat.types";
import type { HeaderTabItem } from "../../../shared/components/ui/Header/ChatHeaderTabs";

type UseChatScreenArgs = {
    initialQuery?: ChatRoomQuery;
    autoFetch?: boolean;
};

const DEFAULT_QUERY: ChatRoomQuery = {
    limit: 20,
    name: "",
    type: "all",
    cursor: null,
};

function normalizeQuery(input?: Partial<ChatRoomQuery>): ChatRoomQuery {
    return {
        limit: Number(input?.limit ?? DEFAULT_QUERY.limit),
        name: String(input?.name ?? DEFAULT_QUERY.name),
        type: String(input?.type ?? DEFAULT_QUERY.type),
        cursor: null,
    };
}

export function useChatScreen(args: UseChatScreenArgs = {}) {
    const dispatch = useAppDispatch();

    const { data, loading, fetching, loadingMore, error, lastQuery } = useAppSelector(
        (s) => s.chatRoom
    );

    const autoFetch = args.autoFetch ?? true;

    const normalizedInitialQuery = React.useMemo<ChatRoomQuery>(() => {
        return normalizeQuery(args.initialQuery);
    }, [
        args.initialQuery?.limit,
        args.initialQuery?.name,
        args.initialQuery?.type,
    ]);

    const initialQueryKey = React.useMemo(() => {
        return [
            normalizedInitialQuery.limit,
            normalizedInitialQuery.name,
            normalizedInitialQuery.type,
        ].join("|");
    }, [normalizedInitialQuery]);

    const [query, setQueryState] = React.useState<ChatRoomQuery>(() => normalizedInitialQuery);

    const queryRef = React.useRef<ChatRoomQuery>(normalizedInitialQuery);

    const setQuery = React.useCallback((next: ChatRoomQuery) => {
        queryRef.current = next;
        setQueryState(next);
    }, []);

    const tabs: HeaderTabItem[] = React.useMemo(
        () => [
            { key: "all", label: "Tất cả" },
            // { key: "forum", label: "Forum hệ thống" },
            { key: "community", label: "Cộng đồng hệ thống" },
            // { key: "my_community", label: "Cộng đồng đang quản lý" },
            { key: "private", label: "Cá nhân" },
            { key: "group", label: "Nhóm" },
        ],
        []
    );

    const activeTab = query.type ?? "all";

    const runQuery = React.useCallback(
        async (patch?: Partial<ChatRoomQuery>) => {
            const nextQuery = normalizeQuery({
                ...queryRef.current,
                ...(patch ?? {}),
            });

            setQuery(nextQuery);
            return dispatch(getChatRoomsByUser(nextQuery)).unwrap();
        },
        [dispatch, setQuery]
    );

    const fetch = React.useCallback(
        async (next?: Partial<ChatRoomQuery>) => {
            return runQuery(next);
        },
        [runQuery]
    );

    const refresh = React.useCallback(async () => {
        return runQuery({
            ...queryRef.current,
            cursor: null,
        });
    }, [runQuery]);

    const setKeyword = React.useCallback(
        async (name: string) => {
            const trimmed = String(name ?? "").trim();
            return runQuery({
                name: trimmed,
                cursor: null,
            });
        },
        [runQuery]
    );

    const setActiveTab = React.useCallback(
        async (type: string) => {
            const nextType = String(type ?? "all");
            if (queryRef.current.type === nextType) return;

            return runQuery({
                type: nextType,
                cursor: null,
            });
        },
        [runQuery]
    );

    const clear = React.useCallback(() => {
        dispatch(clearChatRooms());
    }, [dispatch]);

    const lastInitKeyRef = React.useRef<string>("");

    React.useEffect(() => {
        if (!autoFetch) return;

        if (lastInitKeyRef.current === initialQueryKey) return;
        lastInitKeyRef.current = initialQueryKey;

        queryRef.current = normalizedInitialQuery;
        setQueryState(normalizedInitialQuery);
        dispatch(getChatRoomsByUser(normalizedInitialQuery));
    }, [autoFetch, dispatch, initialQueryKey, normalizedInitialQuery]);

    const rooms: ChatRoom[] = React.useMemo(() => {
        const list =
            (data as any)?.list ??
            (data as any)?.items ??
            (data as any)?.data ??
            (data as any)?.payload;

        return Array.isArray(list) ? (list as ChatRoom[]) : [];
    }, [data]);

    const hasMore = !!(data as any)?.hasMore;
    const nextCursor: string | null = ((data as any)?.nextCursor ?? null) as string | null;

    const loadMore = React.useCallback(async () => {
        if (loading || fetching || loadingMore) return;
        if (!hasMore || !nextCursor) return;

        return dispatch(loadMoreChatRooms()).unwrap();
    }, [dispatch, loading, fetching, loadingMore, hasMore, nextCursor]);

    return {
        tabs,
        activeTab,
        setActiveTab,

        loading,
        fetching,
        loadingMore,
        error,
        lastQuery,

        hasMore,
        nextCursor,
        loadMore,

        rooms,

        query,
        setQuery,

        fetch,
        refresh,
        setKeyword,
        clear,
    };
}