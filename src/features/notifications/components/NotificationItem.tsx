import React from "react";
import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import type { NotificationItemModel } from "../types/notification.types";
import {
    buildNotificationImageUrl,
    formatNotificationTime,
    getNotificationMeta,
    isUnread,
} from "../utils/notification.utils";

type Props = {
    item: NotificationItemModel;
    onPress: (item: NotificationItemModel) => void;
};

const getSenderDisplay = (item: NotificationItemModel) => {
    if (isChatNotification(item)) {
        return item.title || item.data?.senderName || item.data?.fullName || "Người gửi";
    }

    switch (item.type) {
        case "TASK_REMINDER":
            return "Nhắc nhở";
        case "POST_COMMENT":
            return item.title || "Bình luận mới";
        case "COMMUNITY_ORDER_CREATED":
            return item.title || "Đơn hàng mới";
        case "COURSE_ORDER_CREATED":
        case "COURSE_PURCHASE_REQUEST":
        case "COURSE_ORDER_REQUESTED":
        case "COURSE_PAYMENT_CREATED":
            return item.title || "Yêu cầu mua khóa học";
        default:
            return item.title || "Thông báo";
    }
};

const getContentDisplay = (item: NotificationItemModel) => {
    if (isChatNotification(item)) {
        return item.content || item.data?.messageContent || item.data?.body || "Bạn có tin nhắn mới";
    }

    switch (item.type) {
        case "TASK_REMINDER":
            return item.content || "Bạn có nhắc nhở công việc";
        default:
            return item.content || "Bạn có thông báo mới";
    }
};

function isChatNotification(item: NotificationItemModel) {
    return (
        String(item.type ?? "").toUpperCase() === "CHAT_MESSAGE" ||
        Boolean(item.roomId || item.data?.roomId || item.data?.chatRoomId)
    );
}

function getNotificationAvatar(item: NotificationItemModel) {
    return (
        item.imageUrl ||
        item.data?.senderAvatarUrl ||
        item.data?.senderAvatarSlug ||
        item.data?.senderSlug ||
        item.data?.avatarUrl ||
        item.data?.avatarSlug ||
        item.data?.userAvatarSlug ||
        item.data?.imageUrl ||
        item.data?.slug ||
        null
    );
}

export const NotificationItem = ({ item, onPress }: Props) => {
    const meta = getNotificationMeta(item.type);
    const unread = isUnread(item);
    const imageUri = buildNotificationImageUrl(getNotificationAvatar(item));
    const senderDisplay = getSenderDisplay(item);
    const contentDisplay = getContentDisplay(item);

    const isChat = isChatNotification(item);
    const isReminder = item.type === "TASK_REMINDER";





    

    const badgeColor = isChat
        ? "#34D399"
        : isReminder
        ? "#F59E0B"
        : "#6366F1";

    return (
        <Pressable
            onPress={() => onPress(item)}
            style={[styles.container, unread && styles.containerUnread]}
        >
            <View style={styles.left}>
                {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.image} />
                ) : (
                    <View style={[styles.iconBox, { backgroundColor: badgeColor + "20" }]}>
                        <Text style={[styles.iconText, { color: badgeColor }]}>{meta.shortLabel}</Text>
                    </View>
                )}
                {unread && <View style={[styles.unreadDot, { backgroundColor: badgeColor }]} />}
            </View>

            <View style={styles.contentWrap}>
                <View style={styles.topRow}>
                    <Text style={styles.title} numberOfLines={1}>
                        {senderDisplay}
                    </Text>

                    <Text style={styles.timeText}>
                        {formatNotificationTime(item.createdAt)}
                    </Text>
                </View>

                <Text style={styles.content} numberOfLines={2}>
                    {contentDisplay}
                </Text>

                <View style={styles.bottomRow}>
                    <View style={[styles.badge, { backgroundColor: badgeColor + "15" }]}>
                        <Text style={[styles.badgeText, { color: badgeColor }]}>{meta.label}</Text>
                    </View>

                    {isChat && item.data?.roomName && (
                        <Text style={styles.roomName} numberOfLines={1}>
                            {item.data.roomName}
                        </Text>
                    )}
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        width: "100%",
        flexDirection: "row",
        alignItems: "flex-start",
        padding: 12,
        marginBottom: 10,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#ECEFF3",
    },

    containerUnread: {
        backgroundColor: "#F8FBFF",
        borderColor: "#D8E8FF",
    },

    left: {
        marginRight: 12,
        alignItems: "center",
    },

    image: {
        width: 52,
        height: 52,
        borderRadius: 14,
        backgroundColor: "#E5E7EB",
    },

    iconBox: {
        width: 52,
        height: 52,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
    },

    iconText: {
        fontSize: 11,
        fontWeight: "700",
    },

    unreadDot: {
        position: "absolute",
        top: -2,
        right: -2,
        width: 12,
        height: 12,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: "#FFFFFF",
    },

    contentWrap: {
        flex: 1,
    },

    topRow: {
        flexDirection: "row",
        alignItems: "center",
    },

    title: {
        flex: 1,
        fontSize: 15,
        lineHeight: 20,
        fontWeight: "700",
        color: "#111827",
    },

    content: {
        marginTop: 6,
        fontSize: 14,
        lineHeight: 20,
        color: "#4B5563",
    },

    bottomRow: {
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    badge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
    },

    badgeText: {
        fontSize: 12,
        fontWeight: "600",
    },

    timeText: {
        fontSize: 12,
        color: "#6B7280",
        flexShrink: 1,
        textAlign: "right",
    },

    roomName: {
        fontSize: 12,
        color: "#6B7280",
        flexShrink: 1,
        textAlign: "right",
    },
});
