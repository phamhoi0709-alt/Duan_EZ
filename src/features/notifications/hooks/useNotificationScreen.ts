import * as React from "react";
import { Linking } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
    getNotifications,
    markNotificationReadLocal,
    decrementUnreadCount,
} from "../store/notification.slice";
import type { NotificationItemModel } from "../types/notification.types";
import { markNotificationRead } from "../api/notification.api";

const DEFAULT_PAGE_SIZE = 50;

type NotificationQuery = {
    page: number;
    size: number;
    refresh?: boolean;
    loadMore?: boolean;
};

type UseNotificationScreenArgs = {
    initialQuery?: Partial<NotificationQuery>;
    autoFetch?: boolean;
};

function toNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === "") return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
}

function isCoursePurchaseNotification(type?: string | null) {
    const normalized = String(type ?? "").toUpperCase();
    return [
        "COURSE_ORDER_CREATED",
        "COURSE_PURCHASE_REQUEST",
        "COURSE_ORDER_REQUESTED",
        "COURSE_PAYMENT_CREATED",
    ].includes(normalized);
}

function isChatNotification(item: NotificationItemModel) {
    return (
        String(item.type ?? "").toUpperCase() === "CHAT_MESSAGE" ||
        Boolean(item.roomId || item.data?.roomId || item.data?.chatRoomId)
    );
}

function normalizeQuery(input?: Partial<NotificationQuery>): NotificationQuery {
    const page = Number(input?.page ?? 1);
    const size = Number(input?.size ?? DEFAULT_PAGE_SIZE);

    return {
        page: Number.isNaN(page) || page < 1 ? 1 : page,
        size: Number.isNaN(size) || size <= 0 ? DEFAULT_PAGE_SIZE : size,
        refresh: Boolean(input?.refresh),
        loadMore: Boolean(input?.loadMore),
    };
}

export function useNotificationScreen(args: UseNotificationScreenArgs = {}) {
    const dispatch = useAppDispatch();
    const navigation = useNavigation<any>();

    const {
        data,
        loading,
        refreshing,
        loadingMore,
        error,
        currentPage,
        hasMore,
        totalUnreadCount,
    } = useAppSelector((s) => s.notification);

    const autoFetch = args.autoFetch ?? true;

    const normalizedInitialQuery = React.useMemo<NotificationQuery>(() => {
        return normalizeQuery(args.initialQuery);
    }, [args.initialQuery?.page, args.initialQuery?.size]);

    const initialQueryKey = React.useMemo(() => {
        return [normalizedInitialQuery.page, normalizedInitialQuery.size].join("|");
    }, [normalizedInitialQuery.page, normalizedInitialQuery.size]);

    const [query, setQueryState] = React.useState<NotificationQuery>(
        () => normalizedInitialQuery
    );

    const queryRef = React.useRef<NotificationQuery>(normalizedInitialQuery);

    const setQuery = React.useCallback((next: NotificationQuery) => {
        queryRef.current = next;
        setQueryState(next);
    }, []);

    const notifications = React.useMemo<NotificationItemModel[]>(() => {
        const list =
            (data as any)?.list ??
            (data as any)?.items ??
            (data as any)?.data ??
            (data as any)?.payload;

        return Array.isArray(list) ? (list as NotificationItemModel[]) : [];
    }, [data]);

    const unreadCount = React.useMemo(() => {
        if (totalUnreadCount !== null && totalUnreadCount >= 0) {
            return totalUnreadCount;
        }
        return notifications.filter((item) => Number(item?.isRead) === 0).length;
    }, [notifications, totalUnreadCount]);

    const runQuery = React.useCallback(
        async (patch?: Partial<NotificationQuery>) => {
            const nextQuery = normalizeQuery({
                ...queryRef.current,
                ...(patch ?? {}),
            });

            setQuery(nextQuery);
            return dispatch(getNotifications(nextQuery as any)).unwrap();
        },
        [dispatch, setQuery]
    );

    const fetch = React.useCallback(
        async (next?: Partial<NotificationQuery>) => {
            return runQuery(next);
        },
        [runQuery]
    );

    const refresh = React.useCallback(async () => {
        return runQuery({
            page: 1,
            size: queryRef.current.size,
            refresh: true,
            loadMore: false,
        });
    }, [runQuery]);

    const loadMore = React.useCallback(async () => {
        if (loading || refreshing || loadingMore || !hasMore) return;

        const nextPage = Number(currentPage ?? queryRef.current.page ?? 0) + 1;

        return runQuery({
            page: nextPage,
            size: queryRef.current.size,
            refresh: false,
            loadMore: true,
        });
    }, [currentPage, hasMore, loading, loadingMore, refreshing, runQuery]);

    const tryOpenDeeplink = React.useCallback(async (url?: string | null) => {
        if (!url) return false;

        try {
            const supported = await Linking.canOpenURL(url);
            if (!supported) return false;

            await Linking.openURL(url);
            return true;
        } catch {
            return false;
        }
    }, []);

    const onPressNotification = React.useCallback(
        async (item: NotificationItemModel) => {
            if (!item) return;

            if (Number(item.isRead) === 0) {
                dispatch(decrementUnreadCount());
            }
            dispatch(markNotificationReadLocal(item.notificationId));
            void markNotificationRead(item.notificationId);

            if (isChatNotification(item)) {
                const roomId = toNumber(
                    item.roomId ?? item.data?.roomId ?? item.data?.chatRoomId ?? item.entityId
                );
                const mid = toNumber(item.messageId ?? item.data?.messageId);

                if (roomId) {
                    navigation.navigate("HomeTabs", {
                        screen: "Chat",
                        params: {
                            screen: "ChatPageScreens",
                            params: {
                                roomId,
                                ...(mid ? { mid } : {}),
                            },
                        },
                    });
                    return;
                }
            }

            if (item.type === "POST_COMMENT") {
                const postId = toNumber(item.entityId ?? item.data?.entityId);

                if (postId) {
                    const opened = await tryOpenDeeplink(item.deeplink);
                    if (opened) return;

                    navigation.navigate("NotificationDetail", { item });
                    return;
                }
            }

            if (isCoursePurchaseNotification(item.type)) {
                navigation.navigate("NotificationDetail", { item });
                return;
            }

            if (item.type === "COMMUNITY_ORDER_CREATED") {
                const paymentId = toNumber(
                    item.entityId ?? item.data?.paymentId ?? item.data?.entityId
                );

                if (paymentId) {
                    const opened = await tryOpenDeeplink(item.deeplink);
                    if (opened) return;

                    navigation.navigate("NotificationDetail", { item });
                    return;
                }
            }

            if (item.type === "TASK_REMINDER") {
                const contactId = toNumber(
                    item.data?.contactId ?? item.entityId
                );

                if (contactId) {
                    navigation.navigate("HomeTabs", {
                        screen: "Roadmap",
                        params: {
                            screen: "ContactDetail",
                            params: {
                                contactId,
                            },
                        },
                    });
                    return;
                }

                navigation.navigate("NotificationDetail", { item });
                return;
            }

            const opened = await tryOpenDeeplink(item.deeplink);
            if (opened) return;

            navigation.navigate("NotificationDetail", { item });
        },
        [dispatch, navigation, tryOpenDeeplink]
    );

    const lastInitKeyRef = React.useRef<string>("");

    React.useEffect(() => {
        if (!autoFetch) return;

        if (lastInitKeyRef.current === initialQueryKey) return;
        lastInitKeyRef.current = initialQueryKey;

        queryRef.current = normalizedInitialQuery;
        setQueryState(normalizedInitialQuery);
        dispatch(getNotifications(normalizedInitialQuery as any));
    }, [autoFetch, dispatch, initialQueryKey, normalizedInitialQuery]);

    return {
        notifications,
        unreadCount,

        loading,
        refreshing,
        loadingMore,
        error,

        hasMore,
        currentPage,

        query,
        setQuery,

        fetch,
        refresh,
        loadMore,
        onPressNotification,
    };
}
