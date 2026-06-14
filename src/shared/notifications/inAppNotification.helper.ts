import { type RemoteMessage } from "./notification.core";
import { showInAppNotification, type InAppNotificationData } from "../components/InAppNotification";
import { store } from "../../store";
import { incrementUnreadCount } from "../../features/notifications/store/notification.slice";

function safeString(v: unknown): string {
    if (typeof v === "string" && v.trim().length > 0) return v.trim();
    return "";
}

function mediaUrl(value: unknown): string | null {
    const raw = safeString(value);
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://account.ezsharing.vn/user-file?slug=${encodeURIComponent(raw.replace(/^\/+/, ""))}`;
}

function pickFirstMedia(source: Record<string, unknown> | undefined | null, keys: string[]) {
    if (!source) return null;
    for (const key of keys) {
        const url = mediaUrl(source[key]);
        if (url) return url;
    }
    return null;
}

export function buildInAppNotificationData(remoteMessage: RemoteMessage): Omit<InAppNotificationData, "id"> | null {
    const title =
        safeString(remoteMessage.notification?.title) ||
        safeString(remoteMessage.data?.title) ||
        "Thông báo";

    const body =
        safeString(remoteMessage.notification?.body) ||
        safeString(remoteMessage.data?.body) ||
        "Bạn có tin mới";

    const type = safeString(remoteMessage.data?.type) || "notification";

    // Parse notificationOverride from payload if exists
    let imageUrl: string | null = null;
    let appIconUrl: string | null = null;

    const payloadStr = safeString(remoteMessage.data?.payload);
    if (payloadStr) {
        try {
            const payload = JSON.parse(payloadStr);
            const override = payload.notificationOverride || payload;
            if (override) {
                imageUrl = pickFirstMedia(override, [
                    "senderAvatarUrl",
                    "senderAvatarSlug",
                    "senderSlug",
                    "avatarUrl",
                    "avatarSlug",
                    "userAvatarSlug",
                    "imageUrl",
                    "slug",
                ]);
                appIconUrl = pickFirstMedia(override, ["accountLogoUrl", "accountLogoSlug"]);
            }
        } catch (e) {
            imageUrl = pickFirstMedia(remoteMessage.data, [
                "senderAvatarUrl",
                "senderAvatarSlug",
                "senderSlug",
                "avatarUrl",
                "avatarSlug",
                "userAvatarSlug",
                "imageUrl",
                "slug",
            ]);
            appIconUrl = pickFirstMedia(remoteMessage.data, ["accountLogoUrl", "accountLogoSlug"]);
        }
    } else {
        imageUrl = pickFirstMedia(remoteMessage.data, [
            "senderAvatarUrl",
            "senderAvatarSlug",
            "senderSlug",
            "avatarUrl",
            "avatarSlug",
            "userAvatarSlug",
            "imageUrl",
            "slug",
        ]);
        appIconUrl = pickFirstMedia(remoteMessage.data, ["accountLogoUrl", "accountLogoSlug"]);
    }

    const deeplink = safeString(remoteMessage.data?.deeplink) || undefined;
    const roomId = safeString(remoteMessage.data?.roomId) || undefined;
    const messageId = safeString(remoteMessage.data?.messageId) || undefined;

    let icon = "notifications";
    let iconColor = "#3B82F6";

    switch (type.toUpperCase()) {
        case "CHAT_MESSAGE":
        case "CHAT":
            icon = "chatbubble-ellipses";
            iconColor = "#10B981";
            break;
        case "POST_COMMENT":
        case "COMMENT":
            icon = "chatbox-ellipses";
            iconColor = "#F59E0B";
            break;
        case "COMMUNITY_ORDER_CREATED":
        case "ORDER":
            icon = "cart";
            iconColor = "#EF4444";
            break;
        case "SYSTEM":
            icon = "information-circle";
            iconColor = "#6366F1";
            break;
        default:
            icon = "notifications";
            iconColor = "#3B82F6";
    }

    return {
        title,
        body,
        imageUrl,
        appIconUrl,
        icon,
        iconColor,
        type,
        data: {
            deeplink,
            roomId,
            messageId,
            ...remoteMessage.data,
        },
    };
}

export function triggerInAppNotification(remoteMessage: RemoteMessage) {
    const notificationData = buildInAppNotificationData(remoteMessage);
    if (notificationData) {
        store.dispatch(incrementUnreadCount());
        showInAppNotification(notificationData);
    }
}
