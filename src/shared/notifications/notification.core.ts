import { Platform } from "react-native";
import notifee, {
    AndroidCategory,
    AndroidImportance,
    AndroidStyle,
    EventType,
    type Event,
    type NotificationAndroid,
} from "@notifee/react-native";

import { getApp } from "@react-native-firebase/app";
import {
    getMessaging,
    getToken,
    getInitialNotification as getInitialNotificationMod,
    onMessage as onMessageMod,
    onNotificationOpenedApp as onNotificationOpenedAppMod,
    onTokenRefresh as onTokenRefreshMod,
    registerDeviceForRemoteMessages,
    requestPermission,
    AuthorizationStatus,
    type FirebaseMessagingTypes,
} from "@react-native-firebase/messaging";
import { http } from "../services/api/client";

export type RemoteMessage = FirebaseMessagingTypes.RemoteMessage;

type InAppNotificationCallback = (message: RemoteMessage) => void;

let globalInAppNotificationCallback: InAppNotificationCallback | null = null;

export function setGlobalInAppNotificationCallback(cb: InAppNotificationCallback | null) {
    globalInAppNotificationCallback = cb;
}

export function getGlobalInAppNotificationCallback(): InAppNotificationCallback | null {
    return globalInAppNotificationCallback;
}

const CHANNEL_ID = "ez_default_high";
const CHAT_CHANNEL_ID = "ez_chat_high";
const APP_NOTIFICATION_ICON = "ic_stat_notify";
const APP_LARGE_ICON = "ic_launcher";
const APP_NOTIFICATION_COLOR = "#4F46E5";
const messaging = getMessaging(getApp());

const RECENT_NOTIFICATION_WINDOW_MS = 8000;
const recentNotificationKeys = new Map<string, number>();

function safeString(v: unknown): string | undefined {
    if (typeof v === "string" && v.trim().length > 0) return v;
    return undefined;
}

function extractSenderFromBody(body: string | undefined): string | undefined {
    if (!body) return undefined;
    const dotIndex = body.indexOf(".");
    if (dotIndex > 0 && dotIndex < 50) {
        const sender = body.substring(0, dotIndex).trim();
        if (sender.length > 0 && sender.length < 100) {
            return sender;
        }
    }
    return undefined;
}

function extractMessageContent(body: string | undefined, senderName: string): string | undefined {
    if (!body) return undefined;
    const prefix = senderName + ". ";
    if (body.startsWith(prefix)) {
        return body.substring(prefix.length).trim();
    }
    const dotIndex = body.indexOf(".");
    if (dotIndex > 0 && dotIndex < 50) {
        const potentialSender = body.substring(0, dotIndex).trim();
        if (potentialSender === senderName) {
            return body.substring(dotIndex + 1).trim();
        }
    }
    return body;
}

function getSenderName(
    data: Record<string, unknown>,
    notificationTitle?: string,
    notificationBody?: string
): string {
    return (
        safeString(data.senderName) ??
        safeString(data.name) ??
        safeString(data.displayName) ??
        safeString(data.userName) ??
        safeString(data.from) ??
        safeString(data.sender) ??
        safeString(data.author) ??
        safeString(notificationTitle) ??
        extractSenderFromBody(notificationBody) ??
        "Ezsharing"
    );
}

function toOptionalString(value: unknown): string | undefined {
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed.length ? trimmed : undefined;
    }
    if (typeof value === "number") return String(value);
    return undefined;
}

function buildNotificationDedupeKey(remoteMessage: RemoteMessage) {
    const data = remoteMessage.data ?? {};
    return String(
        data.notificationId ??
        data.messageId ??
        data.id ??
        data.entityId ??
        `${data.type ?? ""}|${remoteMessage.notification?.title ?? data.title ?? ""}|${remoteMessage.notification?.body ?? data.body ?? data.messageContent ?? ""}`
    );
}

function buildLocalNotificationId(remoteMessage: RemoteMessage) {
    return `ez-${buildNotificationDedupeKey(remoteMessage)}`
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .slice(0, 120);
}

function shouldSkipDuplicateNotification(remoteMessage: RemoteMessage) {
    const key = buildNotificationDedupeKey(remoteMessage);
    const now = Date.now();

    for (const [storedKey, timestamp] of recentNotificationKeys.entries()) {
        if (now - timestamp > RECENT_NOTIFICATION_WINDOW_MS) {
            recentNotificationKeys.delete(storedKey);
        }
    }

    const lastShownAt = recentNotificationKeys.get(key);
    if (lastShownAt && now - lastShownAt < RECENT_NOTIFICATION_WINDOW_MS) {
        return true;
    }

    recentNotificationKeys.set(key, now);
    return false;
}

function mediaUrlFromValue(value: unknown): string | undefined {
    const raw = toOptionalString(value);
    if (!raw) return undefined;
    if (/^https?:\/\//i.test(raw)) return raw;

    const clean = raw.replace(/^\/+/, "");
    return `https://account.ezsharing.vn/user-file?slug=${encodeURIComponent(clean)}`;
}

function pickFirstUrl(data: Record<string, unknown>, keys: string[]): string | undefined {
    for (const key of keys) {
        const url = mediaUrlFromValue(data[key]);
        if (url) return url;
    }

    return undefined;
}

function pickSenderAvatarUrl(data: Record<string, unknown>) {
    return pickFirstUrl(data, [
        "senderAvatarUrl",
        "senderAvatar",
        "senderAvatarSlug",
        "senderSlug",
        "avatarUrl",
        "avatarSlug",
        "userAvatarUrl",
        "userAvatarSlug",
        "fromAvatarUrl",
        "fromAvatarSlug",
        "accountLogoUrl",
        "accountLogoSlug",
        "largeIconUrl",
    ]);
}

async function fetchChatSenderAvatarUrl(data: Record<string, unknown>) {
    const roomId = Number(data.roomId ?? data.chatRoomId ?? 0);
    if (!roomId) return undefined;

    try {
        const res = await http.get(`/api/community/chat-room/${roomId}/detail`, {
            params: { limit: 3 },
        });
        const payload = res.data?.payload ?? res.data?.data ?? res.data;
        const messages = Array.isArray(payload?.room?.messages)
            ? payload.room.messages
            : [];
        const targetMessageId = Number(data.messageId ?? 0);
        const message =
            messages.find((item: any) => Number(item?.id) === targetMessageId) ??
            messages[0];

        return mediaUrlFromValue(
            message?.sender?.avatarSlug ??
            payload?.room?.avatarSlug
        );
    } catch (error) {
        console.warn("[Notification] Failed to fetch chat sender avatar:", error);
        return undefined;
    }
}

async function resolveSenderAvatarUrl(data: Record<string, unknown>) {
    return pickSenderAvatarUrl(data) ?? await fetchChatSenderAvatarUrl(data);
}

function buildPressData(remoteMessage: RemoteMessage) {
    const data = remoteMessage.data ?? {};
    const notificationId =
        data.notificationId ??
        data.id ??
        data.entityId ??
        "";
    const title =
        data.title ??
        data.notificationTitle ??
        remoteMessage.notification?.title ??
        "";
    const content =
        data.messageContent ??
        data.body ??
        data.notificationBody ??
        data.description ??
        remoteMessage.notification?.body ??
        "";

    return {
        ...Object.fromEntries(
            Object.entries(data).map(([key, value]) => [key, String(value ?? "")])
        ),
        type: String(data.type ?? "notification"),
        roomId: String(data.roomId ?? ""),
        messageId: String(data.messageId ?? ""),
        senderId: String(data.senderId ?? ""),
        deeplink: String(data.deeplink ?? ""),
        notificationId: String(notificationId),
        title: String(title),
        content: String(content),
        imageUrl: String(
            data.senderAvatarUrl ??
            data.senderAvatarSlug ??
            data.senderSlug ??
            data.accountLogoSlug ??
            data.avatarUrl ??
            data.avatarSlug ??
            data.imageUrl ??
            data.imageSlug ??
            data.slug ??
            ""
        ),
        createdAt: String(data.createdAt ?? new Date().toISOString()),
        payload: String(data.payload ?? ""),
    };
}

export async function ensureDefaultChannel() {
    if (Platform.OS !== "android") return;

    await notifee.createChannel({
        id: CHANNEL_ID,
        name: "Ezsharing",
        importance: AndroidImportance.HIGH,
        vibration: true,
        sound: "default",
    });

    await notifee.createChannel({
        id: CHAT_CHANNEL_ID,
        name: "Tin nhắn",
        importance: AndroidImportance.HIGH,
        vibration: true,
        sound: "default",
    });
}

export async function requestPushPermission() {
    if (Platform.OS === "android") {
        try {
            await notifee.requestPermission();
        } catch { }
    }

    const authStatus = await requestPermission(messaging);
    const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

    return { enabled, authStatus };
}

export async function getFcmToken() {
    try {
        await registerDeviceForRemoteMessages(messaging);
    } catch { }

    return getToken(messaging);
}

async function displayFromRemoteLegacy(remoteMessage: RemoteMessage) {
    const data = remoteMessage.data ?? {};

    console.log("[Notification] Full remoteMessage:", JSON.stringify({
        notification: remoteMessage.notification,
        data: data,
        from: remoteMessage.from,
    }, null, 2));

    const notificationType = String(data.type ?? "");
    const isChatMessage = notificationType === "CHAT_MESSAGE";

    const senderName = getSenderName(
        data,
        remoteMessage.notification?.title,
        remoteMessage.notification?.body
    );
    const groupName = safeString(data.groupName) ?? "";
    const displaySubtitle = groupName || senderName;

    const messageContent =
        safeString(data.messageContent) ||
        extractMessageContent(remoteMessage.notification?.body, senderName) ||
        remoteMessage.notification?.body ||
        "Bạn có tin nhắn mới";

    // Avatar người gửi - ưu tiên accountLogoSlug (từ server trả về)
    // Fallback sang senderSlug nếu không có accountLogoSlug
    const directSenderAvatarUrl = safeString(data.senderAvatarUrl);
    const accountLogoSlug = safeString(data.accountLogoSlug);
    const senderSlug = safeString(data.senderSlug);
    const avatarSlug = accountLogoSlug || senderSlug;
    const senderAvatarUrl =
        directSenderAvatarUrl ||
        (avatarSlug ? mediaUrlFromValue(avatarSlug) : undefined);

    // Image nếu có
    const imageSlug = safeString(data.slug);
    const imageUrl = imageSlug
        ? `https://account.ezsharing.vn/user-file/${imageSlug}`
        : undefined;

    await ensureDefaultChannel();

    const channelId = isChatMessage ? CHAT_CHANNEL_ID : CHANNEL_ID;

    // Tạo person object cho MessagingStyle
    const senderPerson = senderAvatarUrl
        ? {
            name: senderName,
            icon: senderAvatarUrl,
        }
        : {
            name: senderName,
        };

    if (isChatMessage) {
        // Sử dụng MessagingStyle cho tin nhắn chat - hiện avatar đẹp như Zalo
        // với person icon từ accountLogoSlug
        await notifee.displayNotification({
            title: displaySubtitle || "Ezsharing",
            body: messageContent,
            data: buildPressData(remoteMessage),
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                smallIcon: APP_NOTIFICATION_ICON,
                color: APP_NOTIFICATION_COLOR,
                pressAction: {
                    id: "default",
                },
                // Avatar người gửi từ accountLogoSlug (URL trực tiếp)
                // Notifee sẽ download và cache avatar này
                largeIcon: senderAvatarUrl ?? APP_LARGE_ICON,
                style: {
                    type: AndroidStyle.MESSAGING,
                    person: senderPerson,
                    messages: [
                        {
                            text: messageContent,
                            timestamp: Date.now(),
                            person: senderPerson,
                        },
                    ],
                },
            },
        });
    } else {
        // Style khác cho notification thường (CRM, Task Reminder, etc.)
        // Sử dụng BIGTEXT style với avatar từ accountLogoSlug
        const androidStyle: NotificationAndroid["style"] = imageUrl
            ? {
                type: AndroidStyle.BIGPICTURE,
                picture: imageUrl,
            }
            : {
                type: AndroidStyle.BIGTEXT,
                text: messageContent,
            };

        await notifee.displayNotification({
            title: senderName,
            body: messageContent,
            data: buildPressData(remoteMessage),
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                smallIcon: APP_NOTIFICATION_ICON,
                color: APP_NOTIFICATION_COLOR,
                pressAction: {
                    id: "default",
                },
                // Avatar từ accountLogoSlug (URL trực tiếp)
                largeIcon: senderAvatarUrl ?? APP_LARGE_ICON,
                style: androidStyle,
            },
        });
    }
}

export async function displayFromRemote(remoteMessage: RemoteMessage) {
    if (shouldSkipDuplicateNotification(remoteMessage)) {
        return;
    }

    const data = remoteMessage.data ?? {};

    console.log("[Notification] Full remoteMessage:", JSON.stringify({
        notification: remoteMessage.notification,
        data,
        from: remoteMessage.from,
    }, null, 2));

    const senderName = getSenderName(
        data,
        remoteMessage.notification?.title,
        remoteMessage.notification?.body
    );
    const groupName = safeString(data.groupName) ?? "";
    const displayTitle =
        safeString(data.title) ||
        safeString(data.notificationTitle) ||
        remoteMessage.notification?.title ||
        groupName ||
        senderName ||
        "Ezsharing";

    const messageContent =
        safeString(data.messageContent) ||
        safeString(data.body) ||
        safeString(data.notificationBody) ||
        safeString(data.description) ||
        extractMessageContent(remoteMessage.notification?.body, senderName) ||
        remoteMessage.notification?.body ||
        "Bạn có thông báo mới";

    const senderAvatarUrl = await resolveSenderAvatarUrl(data);
    const senderPerson = senderAvatarUrl
        ? {
            name: senderName,
            icon: senderAvatarUrl,
        }
        : {
            name: senderName,
        };

    const imageUrl = pickFirstUrl(data, [
        "imageUrl",
        "thumbnailUrl",
        "bigPictureUrl",
        "pictureUrl",
        "coverUrl",
        "image",
        "thumbnail",
        "bigPicture",
        "picture",
        "coverFile",
        "thumbnailFile",
        "imageSlug",
        "coverSlug",
        "slug",
    ]);

    await ensureDefaultChannel();

    const isChatMessage =
        String(data.type ?? "").toUpperCase() === "CHAT_MESSAGE" ||
        Boolean(data.roomId);

    const androidStyle: NotificationAndroid["style"] = isChatMessage
        ? {
            type: AndroidStyle.MESSAGING,
            person: senderPerson,
            messages: [
                {
                    text: messageContent,
                    timestamp: Date.now(),
                    person: senderPerson,
                },
            ],
        }
        : imageUrl
        ? {
            type: AndroidStyle.BIGPICTURE,
            picture: imageUrl,
            title: displayTitle,
            summary: messageContent,
        }
        : {
            type: AndroidStyle.BIGTEXT,
            text: messageContent,
        };

    await notifee.displayNotification({
        id: buildLocalNotificationId(remoteMessage),
        title: displayTitle,
        body: messageContent,
        data: buildPressData(remoteMessage),
        android: {
            channelId: isChatMessage ? CHAT_CHANNEL_ID : CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            category: isChatMessage ? AndroidCategory.MESSAGE : AndroidCategory.STATUS,
            smallIcon: APP_NOTIFICATION_ICON,
            color: APP_NOTIFICATION_COLOR,
            largeIcon: senderAvatarUrl ?? APP_LARGE_ICON,
            circularLargeIcon: true,
            showTimestamp: true,
            timestamp: Date.now(),
            pressAction: {
                id: "default",
            },
            style: androidStyle,
        },
    });
}

export function onForegroundMessage(cb?: (m: RemoteMessage) => void) {
    return onMessageMod(messaging, async (m) => {
        cb?.(m);
        globalInAppNotificationCallback?.(m);
        await displayFromRemote(m);
    });
}

export function onOpenFromBackground(cb: (m: RemoteMessage) => void) {
    return onNotificationOpenedAppMod(messaging, (m) => {
        cb(m);
    });
}

export async function getInitialNotification() {
    return getInitialNotificationMod(messaging);
}

export async function getNotifeeInitialNotification() {
    return notifee.getInitialNotification();
}

export function onTokenRefreshListener(cb: (token: string) => void) {
    return onTokenRefreshMod(messaging, cb);
}

export function onNotifeeForegroundPress(
    cb: (payload: { deeplink?: string; roomId?: string; messageId?: string }) => void
) {
    return notifee.onForegroundEvent(({ type, detail }: Event) => {
        if (type !== EventType.PRESS) return;

        cb({
            deeplink: toOptionalString(detail.notification?.data?.deeplink),
            roomId: toOptionalString(detail.notification?.data?.roomId),
            messageId: toOptionalString(detail.notification?.data?.messageId),
        });
    });
}
