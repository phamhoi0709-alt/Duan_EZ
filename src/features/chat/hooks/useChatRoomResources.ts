import * as React from "react";
import type {
    ChatRoomResourceItem,
    ChatRoomResourceType,
} from "../types/chatRoomResource.types";
import { fetchChatRoomResources } from "../api/chatParticipantApi";

type UseChatRoomResourcesArgs = {
    chatRoomId: number;
    initialType?: ChatRoomResourceType;
    limit?: number;
    autoFetch?: boolean;
};

function normalizeResourceResponse(input: any): ChatRoomResourceItem[] {
    if (Array.isArray(input)) return input as ChatRoomResourceItem[];
    if (Array.isArray(input?.payload)) return input.payload as ChatRoomResourceItem[];
    if (Array.isArray(input?.data)) return input.data as ChatRoomResourceItem[];
    return [];
}

export function useChatRoomResources({
    chatRoomId,
    initialType = "all",
    limit = 50,
    autoFetch = true,
}: UseChatRoomResourcesArgs) {
    const [activeType, setActiveTypeState] =
        React.useState<ChatRoomResourceType>(initialType);

    const [items, setItems] = React.useState<ChatRoomResourceItem[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [refreshing, setRefreshing] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const requestIdRef = React.useRef(0);

    const fetchData = React.useCallback(
        async (
            nextType?: ChatRoomResourceType,
            opts?: { silent?: boolean }
        ) => {
            if (!chatRoomId) {
                setItems([]);
                setError(null);
                setLoading(false);
                setRefreshing(false);
                return [];
            }

            const type = nextType ?? activeType;
            const requestId = ++requestIdRef.current;
            const silent = !!opts?.silent;

            if (silent) setRefreshing(true);
            else setLoading(true);

            setError(null);

            try {
                const res = await fetchChatRoomResources({
                    chatRoomId,
                    resourceType: type === "all" ? undefined : type,
                    limit,
                });

                if (requestId !== requestIdRef.current) {
                    return [];
                }

                const list = normalizeResourceResponse(res);
                setItems(list);
                return list;
            } catch (e: any) {
                if (requestId !== requestIdRef.current) {
                    return [];
                }

                setItems([]);
                setError(e?.message || "Không tải được dữ liệu");
                return [];
            } finally {
                if (requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [chatRoomId, activeType, limit]
    );

    const setType = React.useCallback((type: ChatRoomResourceType) => {
        setActiveTypeState((prev) => (prev === type ? prev : type));
    }, []);

    const refresh = React.useCallback(() => {
        return fetchData(activeType, { silent: true });
    }, [activeType, fetchData]);

    const clear = React.useCallback(() => {
        requestIdRef.current += 1;
        setItems([]);
        setError(null);
        setLoading(false);
        setRefreshing(false);
    }, []);

    React.useEffect(() => {
        setActiveTypeState(initialType);
    }, [initialType, chatRoomId]);

    React.useEffect(() => {
        if (!autoFetch) return;
        fetchData(activeType);
    }, [activeType, autoFetch, fetchData]);

    return {
        activeType,
        setActiveType: setType,
        items,
        loading,
        refreshing,
        error,
        refresh,
        clear,
        fetchData,
        isEmpty: !loading && items.length === 0,
    };
}