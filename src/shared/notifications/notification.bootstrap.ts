import { Linking } from "react-native";
import notifee, { EventType, type Event } from "@notifee/react-native";
import {
    onForegroundMessage,
    onOpenFromBackground,
    setGlobalInAppNotificationCallback,
    type RemoteMessage,
} from "./notification.core";

let started = false;
let lastOpenedUrl = "";
let lastOpenedAt = 0;

let unsubMsg: (() => void) | null = null;
let unsubOpen: (() => void) | null = null;
let unsubNotifeePress: (() => void) | null = null;

function buildChatDeepLink(message?: RemoteMessage | null): string | null {
    if (!message) return null;

    const deeplink = String(message.data?.deeplink ?? "").trim();
    if (deeplink) return deeplink;

    const roomId = String(message.data?.roomId ?? "").trim();
    const messageId = String(message.data?.messageId ?? "").trim();

    if (!roomId) return null;

    return `ezsharing://chat/room/${roomId}${messageId ? `?mid=${messageId}` : ""}`;
}

function encodeParam(value?: unknown) {
    const text = String(value ?? "").trim();
    return text ? encodeURIComponent(text) : "";
}

function buildNotificationDetailDeepLink(input?: {
    type?: unknown;
    notificationId?: unknown;
    title?: unknown;
    content?: unknown;
    imageUrl?: unknown;
    createdAt?: unknown;
    deeplink?: unknown;
    url?: unknown;
    payload?: unknown;
} | null): string {
    const entries = {
        notificationId: input?.notificationId,
        type: input?.type,
        title: input?.title,
        content: input?.content,
        imageUrl: input?.imageUrl,
        createdAt: input?.createdAt,
        deeplink: input?.deeplink,
        url: input?.url,
        data: input?.payload,
    };

    const query = Object.entries(entries)
        .map(([key, value]) => {
            const encoded = encodeParam(value);
            return encoded ? `${key}=${encoded}` : "";
        })
        .filter(Boolean)
        .join("&");

    return `ezsharing://notification/detail${query ? `?${query}` : ""}`;
}

function buildNotificationDeepLink(message?: RemoteMessage | null): string | null {
    if (!message) return null;

    const data = message.data ?? {};
    const deeplink = String(data.deeplink ?? "").trim();
    if (deeplink) return deeplink;

    const chatUrl = buildChatDeepLink(message);
    if (chatUrl) return chatUrl;

    return buildNotificationDetailDeepLink({
        type: data.type,
        notificationId: data.notificationId ?? data.id ?? data.entityId,
        title: data.title ?? data.notificationTitle ?? message.notification?.title,
        content:
            data.content ??
            data.messageContent ??
            data.body ??
            data.notificationBody ??
            data.description ??
            message.notification?.body,
        imageUrl: data.imageUrl ?? data.imageSlug ?? data.slug,
        createdAt: data.createdAt,
        url: data.url,
        payload: data.payload ? data.payload : JSON.stringify(data),
    });
}

function buildTaskReminderDeepLink(
    taskId: string | undefined,
    contactId: string | undefined
): string | null {
    if (!contactId) return null;
    return `ezsharing://contact/${contactId}${taskId ? `?taskId=${taskId}` : ""}`;
}

async function openUrlSafe(url?: string | null) {
    const finalUrl = String(url ?? "").trim();
    if (!finalUrl) return;

    const now = Date.now();
    if (finalUrl === lastOpenedUrl && now - lastOpenedAt < 1500) return;

    lastOpenedUrl = finalUrl;
    lastOpenedAt = now;

    try {
        await Linking.openURL(finalUrl);
    } catch (error) {
        console.error("[notification.bootstrap] openURL failed:", finalUrl, error);
    }
}

async function openMessageDeepLink(message?: RemoteMessage | null) {
    await openUrlSafe(buildNotificationDeepLink(message));
}

export function startNotificationListeners() {
    if (started) return () => { };
    started = true;

    unsubMsg = onForegroundMessage();

    const openHandler = (m: RemoteMessage) => {
        void openMessageDeepLink(m);
    };
    unsubOpen = onOpenFromBackground(openHandler);

    const notifeeHandler = (payload: {
        type?: string;
        deeplink?: string;
        roomId?: string;
        messageId?: string;
        taskId?: string;
        contactId?: string;
        notificationId?: string;
        title?: string;
        content?: string;
        imageUrl?: string;
        createdAt?: string;
        url?: string;
        payload?: string;
    }) => {
        // Handle task reminder notifications
        if (payload.type === "TASK_REMINDER" && payload.contactId) {
            const url = buildTaskReminderDeepLink(payload.taskId, payload.contactId);
            void openUrlSafe(url);
            return;
        }

        // Handle chat messages
        const url =
            payload.deeplink ||
            (payload.roomId
                ? `ezsharing://chat/room/${payload.roomId}${payload.messageId ? `?mid=${payload.messageId}` : ""}`
                : buildNotificationDetailDeepLink(payload));

        void openUrlSafe(url);
    };

    unsubNotifeePress = notifee.onForegroundEvent(({ type, detail }: Event) => {
        if (type !== EventType.PRESS) return;

        const data = detail.notification?.data as Record<string, string | undefined> | undefined;

        notifeeHandler({
            type: data?.type,
            deeplink: data?.deeplink,
            roomId: data?.roomId,
            messageId: data?.messageId,
            taskId: data?.taskId,
            contactId: data?.contactId,
            notificationId: data?.notificationId,
            title: data?.title,
            content: data?.content,
            imageUrl: data?.imageUrl,
            createdAt: data?.createdAt,
            url: data?.url,
            payload: data?.payload,
        });
    });

    return () => {
        started = false;
        unsubMsg?.();
        unsubOpen?.();
        unsubNotifeePress?.();
        unsubMsg = null;
        unsubOpen = null;
        unsubNotifeePress = null;
    };
}

export function stopNotificationListeners() {
    unsubMsg?.();
    unsubOpen?.();
    unsubNotifeePress?.();
    unsubMsg = null;
    unsubOpen = null;
    unsubNotifeePress = null;
    started = false;
    setGlobalInAppNotificationCallback(null);
    console.log("[notification.bootstrap] All listeners stopped");
}
