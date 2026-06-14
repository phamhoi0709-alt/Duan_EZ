import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { fetchNotifications } from "../api/notification.api";
import type {
    NotificationItemModel,
    NotificationListPayload,
} from "../types/notification.types";

type GetNotificationsInput = {
    page?: number;
    size?: number;
    loadMore?: boolean;
    refresh?: boolean;
};

type NotificationState = {
    data: NotificationListPayload | null;
    loading: boolean;
    refreshing: boolean;
    loadingMore: boolean;
    error: string | null;
    currentPage: number;
    hasMore: boolean;
    totalUnreadCount: number | null;
};

const initialState: NotificationState = {
    data: null,
    loading: false,
    refreshing: false,
    loadingMore: false,
    error: null,
    currentPage: 1,
    hasMore: true,
    totalUnreadCount: null,
};

function mergeUniqueNotifications(
    oldList: NotificationItemModel[],
    newList: NotificationItemModel[]
) {
    const map = new Map<number, NotificationItemModel>();

    [...oldList, ...newList].forEach((item) => {
        map.set(getNotificationKey(item), item);
    });

    return Array.from(map.values()).sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

function getNotificationKey(item: any) {
    return Number(item?.notificationId ?? item?.id ?? item?.entityId ?? 0);
}

function normalizeNotificationItem(item: any): NotificationItemModel {
    const payload =
        typeof item?.payload === "string"
            ? (() => {
                try {
                    return JSON.parse(item.payload);
                } catch {
                    return item.payload;
                }
            })()
            : item?.payload;

    const type = String(
        item?.type ??
        payload?.type ??
        payload?.eventType ??
        ""
    );
    const payloadData = payload?.data ?? payload;

    return {
        ...item,
        notificationId: Number(item?.notificationId ?? item?.id ?? item?.entityId ?? 0),
        receiverId: Number(item?.receiverId ?? 0),
        senderId: Number(item?.senderId ?? 0),
        entityId: item?.entityId ?? payloadData?.entityId ?? payloadData?.orderId ?? payloadData?.roomId ?? null,
        entityType: item?.entityType ?? payload?.eventType ?? null,
        type: type || "SYSTEM",
        title: String(item?.title ?? ""),
        content: String(item?.content ?? ""),
        imageUrl:
            item?.imageUrl ??
            payloadData?.senderAvatarUrl ??
            payloadData?.senderAvatarSlug ??
            payloadData?.senderSlug ??
            payloadData?.avatarUrl ??
            payloadData?.avatarSlug ??
            payloadData?.userAvatarSlug ??
            payloadData?.imageUrl ??
            payloadData?.slug ??
            null,
        url: item?.url ?? null,
        isRead: item?.isRead === true || Number(item?.isRead) === 1 ? 1 : 0,
        createdAt: String(item?.createdAt ?? item?.createTime ?? item?.createdTime ?? ""),
        deeplink: item?.deeplink ?? null,
        messageId: item?.messageId ?? payloadData?.messageId ?? null,
        roomId: item?.roomId ?? payloadData?.roomId ?? payloadData?.chatRoomId ?? null,
        data: item?.data ?? payloadData ?? payload ?? null,
    };
}

function unwrapPayload(data: any) {
    return data?.payload ?? data?.data ?? data?.result ?? data;
}

function normalizeNotificationPayload(data: any): NotificationListPayload {
    const payload = unwrapPayload(data);
    const list =
        payload?.list ??
        payload?.items ??
        payload?.records ??
        payload?.content ??
        payload?.data ??
        (Array.isArray(payload) ? payload : []);

    const page = Number(payload?.page ?? payload?.number ?? 1);
    const pageSize = Number(payload?.pageSize ?? payload?.size ?? list?.length ?? 0);
    const totalCount = Number(
        payload?.totalCount ??
        payload?.totalItems ??
        payload?.totalElements ??
        payload?.total ??
        (Array.isArray(list) ? list.length : 0)
    );

    return {
        ...payload,
        page: Number.isFinite(page) && page > 0 ? page : 1,
        pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 20,
        totalCount: Number.isFinite(totalCount) ? totalCount : 0,
        unreadCount: payload?.unreadCount ?? payload?.totalUnread,
        totalUnread: payload?.totalUnread ?? payload?.unreadCount,
        list: Array.isArray(list) ? list.map(normalizeNotificationItem) : [],
    };
}

export const getNotifications = createAsyncThunk(
    "notification/getNotifications",
    async (input: GetNotificationsInput = {}, { rejectWithValue }) => {
        try {
            const data = await fetchNotifications({
                page: input.page ?? 1,
                size: input.size ?? 50,
            });

            return {
                payload: normalizeNotificationPayload(data),
                meta: {
                    page: input.page ?? 1,
                    size: input.size ?? 50,
                    loadMore: input.loadMore ?? false,
                    refresh: input.refresh ?? false,
                },
            };
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch notifications failed";
            return rejectWithValue(msg);
        }
    }
);

const notificationSlice = createSlice({
    name: "notification",
    initialState,
    reducers: {
        clearNotifications(state) {
            state.data = null;
            state.loading = false;
            state.refreshing = false;
            state.loadingMore = false;
            state.error = null;
            state.currentPage = 1;
            state.hasMore = true;
            state.totalUnreadCount = null;
        },
        markNotificationReadLocal(state, action: PayloadAction<number>) {
            const id = action.payload;
            const list = state.data?.list ?? [];
            const found = list.find((item) => item.notificationId === id);
            if (found) {
                found.isRead = 1;
            }
        },
        markAllNotificationsReadLocal(state) {
            const list = state.data?.list ?? [];
            list.forEach((item) => {
                item.isRead = 1;
            });
        },
        updateUnreadCount(state, action: PayloadAction<number>) {
            state.totalUnreadCount = action.payload;
        },
        decrementUnreadCount(state) {
            if (state.totalUnreadCount !== null && state.totalUnreadCount > 0) {
                state.totalUnreadCount -= 1;
            }
        },
        incrementUnreadCount(state) {
            if (state.totalUnreadCount !== null) {
                state.totalUnreadCount += 1;
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getNotifications.pending, (state, action) => {
                const { loadMore, refresh } = action.meta.arg || {};

                state.error = null;

                if (loadMore) {
                    state.loadingMore = true;
                    return;
                }

                if (refresh) {
                    state.refreshing = true;
                    return;
                }

                state.loading = true;
            })
            .addCase(getNotifications.fulfilled, (state, action) => {
                const incoming = action.payload.payload;
                const requestMeta = action.payload.meta;

                const oldList =
                    requestMeta.loadMore ? state.data?.list ?? [] : [];
                const newList = incoming?.list ?? [];

                const mergedList = mergeUniqueNotifications(oldList, newList);

                state.loading = false;
                state.refreshing = false;
                state.loadingMore = false;
                state.error = null;
                state.currentPage = requestMeta.page;

                state.data = {
                    ...incoming,
                    list: mergedList,
                };

                if (requestMeta.refresh || !requestMeta.loadMore) {
                    state.totalUnreadCount = incoming?.unreadCount ?? incoming?.totalUnread ?? null;
                }

                const totalCount = incoming?.totalCount ?? mergedList.length;
                state.hasMore = mergedList.length < totalCount;
            })
            .addCase(getNotifications.rejected, (state, action) => {
                state.loading = false;
                state.refreshing = false;
                state.loadingMore = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const {
    clearNotifications,
    markNotificationReadLocal,
    markAllNotificationsReadLocal,
    updateUnreadCount,
    decrementUnreadCount,
    incrementUnreadCount,
} = notificationSlice.actions;

export default notificationSlice.reducer;
