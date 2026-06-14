import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Platform,
    Pressable,
    ViewStyle,
    Image,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import type { ChatRoom } from "../types/chat.types";
import { mediaUrl } from "../../../shared/config/media";

type Props = {
    room: ChatRoom;
    currentUserId?: number;
    onPress?: (room: ChatRoom) => void;
    onLongPress?: (room: ChatRoom) => void;
    style?: ViewStyle;
    rightSlot?: React.ReactNode;
    showOnlineDot?: boolean;
};

const AVATAR = 54;

const COLORS = {
    rowPressed: "#F6F8FB",
    text: "#0F172A",
    subText: "#64748B",
    mutedText: "#94A3B8",
    divider: "#EEF2F6",
    primary: "#0084FF",
    success: "#22C55E",
    badgeBg: "#F8FAFC",
    badgeText: "#475569",
    unreadBg: "#0084FF",
};

const AVATAR_PALETTE = [
    "#E5E7EB",
    "#F3F4F6",
    "#EDE9FE",
    "#FCE7F3",
    "#ECFCCB",
    "#FEF3C7",
    "#E0F2FE",
    "#F1F5F9",
];

function hasText(value?: string | null) {
    return typeof value === "string" && value.trim().length > 0;
}

function isAbsoluteUrl(value: string) {
    return /^https?:\/\//i.test(value);
}

function resolveMediaPath(value?: string | null) {
    if (!hasText(value)) return null;
    const safe = String(value).trim();
    if (isAbsoluteUrl(safe)) return safe;
    return mediaUrl(safe);
}

function isDirectRoom(room: ChatRoom) {
    const type = String((room as any)?.type ?? "").toUpperCase();
    return type === "PRIVATE" || type === "DIRECT";
}

function pickDisplayName(room: ChatRoom, currentUserId?: number) {
    const name = String(room.name ?? "").trim();
    if (name) return name;

    if (isDirectRoom(room)) {
        const members = Array.isArray((room as any)?.members) ? (room as any).members : [];
        const peer =
            members.find((m: any) => Number(m?.id) !== Number(currentUserId)) ?? members[0];
        const peerName = String(peer?.fullName ?? "").trim();
        if (peerName) return peerName;
    }

    return `Phòng #${room.id}`;
}

function initials(name: string) {
    const clean = String(name ?? "").trim();
    if (!clean) return "U";

    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase() || "U";
}

function hashString(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
}

function getAvatarBg(name: string) {
    return AVATAR_PALETTE[hashString(name) % AVATAR_PALETTE.length];
}

function formatTime(input?: string | null) {
    if (!input) return "";

    const raw = String(input).trim();
    if (!raw) return "";

    const normalized = raw.replace(" ", "T");
    const date = new Date(normalized);

    if (!Number.isNaN(date.getTime())) {
        const now = new Date();

        const sameDay =
            date.getFullYear() === now.getFullYear() &&
            date.getMonth() === now.getMonth() &&
            date.getDate() === now.getDate();

        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);

        const isYesterday =
            date.getFullYear() === yesterday.getFullYear() &&
            date.getMonth() === yesterday.getMonth() &&
            date.getDate() === yesterday.getDate();

        if (sameDay) {
            return date.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
            });
        }

        if (isYesterday) return "Hôm qua";

        if (date.getFullYear() === now.getFullYear()) {
            return date.toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
            });
        }

        return date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
        });
    }

    const m = raw.match(/\b(\d{1,2}):(\d{2})\b/);
    if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;

    return raw.length <= 8 ? raw : raw.slice(-5);
}

function typeBadgeLabel(type?: string | null) {
    const t = String(type ?? "").toUpperCase();
    if (!t) return null;
    if (t === "PRIVATE" || t === "DIRECT") return null;
    if (t === "SYSTEM") return "Hệ thống";
    if (t === "COMMUNITY") return "Cộng đồng";
    if (t === "GROUP") return "Nhóm";
    if (t === "FORUM") return "Forum";
    return t;
}

function getPeerAvatarSlug(room: ChatRoom, currentUserId?: number): string | null {
    const roomSlug = (room as any)?.avatarSlug ?? null;
    if (roomSlug) return roomSlug;

    if (!isDirectRoom(room)) return null;

    const members = Array.isArray((room as any)?.members) ? (room as any).members : [];
    if (!members.length) return null;

    const peer =
        members.find((m: any) => Number(m?.id) !== Number(currentUserId)) ?? members[0];

    return peer?.avatarSlug ?? null;
}

function normalizeLastMessageType(room: ChatRoom) {
    return String(room.lastMessageType ?? "").trim().toLowerCase();
}

function buildLastMessageMeta(room: ChatRoom, currentUserId?: number) {
    const raw = String(room.lastMessagePreview ?? "").trim();
    const type = normalizeLastMessageType(room);
    const isGroup = !isDirectRoom(room);

    let text = "";
    let kind = type || "text";

    if (type === "deleted") {
        text = "Tin nhắn đã bị xóa";
        kind = "deleted";
    } else if (raw) {
        try {
            const obj = JSON.parse(raw);
            const objType = String(obj?.type ?? type ?? "text").toLowerCase();
            kind = objType;

            if (objType === "text") {
                text = String(obj?.text ?? "").trim() || "Tin nhắn";
            } else if (objType === "image" || objType === "media") {
                text = "Ảnh";
            } else if (objType === "video") {
                text = "Video";
            } else if (objType === "file") {
                text = "Tệp đính kèm";
            } else if (objType === "location") {
                text = "Vị trí";
            } else if (objType === "audio" || objType === "voice") {
                text = "Ghi âm";
            } else {
                text = "Tin nhắn";
            }
        } catch {
            text = raw;
        }
    } else if (hasText((room as any).lastMessage)) {
        text = String((room as any).lastMessage).trim();
    } else {
        if (type === "image" || type === "media") text = "Ảnh";
        else if (type === "video") text = "Video";
        else if (type === "file") text = "Tệp đính kèm";
        else if (type === "location") text = "Vị trí";
        else if (type === "audio" || type === "voice") text = "Ghi âm";
        else if (type === "deleted") text = "Tin nhắn đã bị xóa";
        else text = "Hãy bắt đầu đoạn chat";
    }

    let prefix = "";
    const senderId = Number((room as any)?.lastMessageSenderId ?? 0);
    const senderName = String((room as any)?.lastMessageSenderName ?? "").trim();

    if (isGroup && senderId > 0 && text !== "Hãy bắt đầu đoạn chat") {
        prefix =
            currentUserId && senderId === Number(currentUserId)
                ? "Bạn: "
                : senderName
                    ? `${senderName}: `
                    : "";
    }

    let iconName: string | null = null;
    if (kind === "image" || kind === "media") iconName = "image-outline";
    else if (kind === "video") iconName = "videocam-outline";
    else if (kind === "file") iconName = "document-attach-outline";
    else if (kind === "location") iconName = "location-outline";
    else if (kind === "audio" || kind === "voice") iconName = "mic-outline";
    else if (kind === "deleted") iconName = "trash-outline";

    return {
        text: `${prefix}${text}`,
        iconName,
        isDeleted: kind === "deleted",
    };
}

function RoomAvatar({
    room,
    size,
    unread,
    currentUserId,
}: {
    room: ChatRoom;
    size: number;
    unread: number;
    currentUserId?: number;
}) {
    const name = pickDisplayName(room, currentUserId);
    const avatarSlug = getPeerAvatarSlug(room, currentUserId);
    const uri = resolveMediaPath(avatarSlug);
    const [imageFailed, setImageFailed] = React.useState(false);

    React.useEffect(() => {
        setImageFailed(false);
    }, [uri]);

    const bg = getAvatarBg(name);

    return (
        <View
            style={[
                styles.avatar,
                { width: size, height: size, borderRadius: size / 2 },
                unread > 0 && styles.avatarUnreadRing,
            ]}
        >
            {uri && !imageFailed ? (
                <Image
                    source={{ uri }}
                    style={[
                        styles.avatarImg,
                        { width: size, height: size, borderRadius: size / 2 },
                    ]}
                    resizeMode="cover"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <View
                    style={[
                        styles.avatarFallback,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2,
                            backgroundColor: bg,
                        },
                    ]}
                >
                    <Text style={styles.avatarText}>{initials(name)}</Text>
                </View>
            )}
        </View>
    );
}

export default function ChatRoomItem({
    room,
    currentUserId,
    onPress,
    onLongPress,
    style,
    rightSlot,
    showOnlineDot = true,
}: Props) {
    const name = pickDisplayName(room, currentUserId);
    const timeText = formatTime(room.lastMessageTime ?? (room as any).lastTime);
    const unread = Math.max(0, room.unreadCount ?? 0);
    const locked = room.allowChat === 0;
    const badge = typeBadgeLabel(room.type);
    const previewMeta = buildLastMessageMeta(room, currentUserId);
    const showPresence = showOnlineDot && isDirectRoom(room) && room.status === 1;

    return (
        <Pressable
            android_ripple={
                Platform.OS === "android"
                    ? { color: "rgba(15,23,42,0.05)" }
                    : undefined
            }
            style={({ pressed }) => [
                styles.container,
                pressed && styles.containerPressed,
                style,
            ]}
            onPress={() => onPress?.(room)}
            onLongPress={() => onLongPress?.(room)}
            accessibilityRole="button"
            accessibilityLabel={`Mở đoạn chat ${name}${unread > 0 ? `, ${unread} tin chưa đọc` : ""}`}
        >
            <View style={styles.avatarWrap}>
                <RoomAvatar
                    room={room}
                    size={AVATAR}
                    unread={unread}
                    currentUserId={currentUserId}
                />
                {showPresence && <View style={styles.onlineDot} />}
            </View>

            <View style={styles.main}>
                <View style={styles.topRow}>
                    <View style={styles.titleWrap}>
                        <Text
                            numberOfLines={1}
                            style={[styles.title, unread > 0 && styles.titleUnread]}
                        >
                            {name}
                        </Text>

                        {!!badge && (
                            <View style={styles.typeBadge}>
                                <Text style={styles.typeBadgeText}>{badge}</Text>
                            </View>
                        )}

                        {locked && (
                            <View style={styles.lockPill}>
                                <Ionicons
                                    name="lock-closed-outline"
                                    size={12}
                                    color="rgba(15,23,42,0.58)"
                                />
                                <Text style={styles.lockText}>Chỉ xem</Text>
                            </View>
                        )}
                    </View>

                    {!!timeText && (
                        <Text style={[styles.time, unread > 0 && styles.timeUnread]}>
                            {timeText}
                        </Text>
                    )}
                </View>

                <View style={styles.bottomRow}>
                    <View style={styles.previewWrap}>
                        {!!previewMeta.iconName && (
                            <Ionicons
                                name={previewMeta.iconName}
                                size={14}
                                color={previewMeta.isDeleted ? COLORS.mutedText : COLORS.subText}
                                style={styles.previewIcon}
                            />
                        )}

                        <Text
                            numberOfLines={1}
                            style={[
                                styles.preview,
                                unread > 0 && styles.previewUnread,
                                previewMeta.isDeleted && styles.previewDeleted,
                            ]}
                        >
                            {previewMeta.text}
                        </Text>
                    </View>

                    <View style={styles.rightMeta}>
                        {rightSlot}

                        {unread > 0 ? (
                            <View
                                style={styles.unreadBadge}
                                accessibilityLabel={`${unread} tin chưa đọc`}
                            >
                                <Text style={styles.unreadText}>
                                    {unread > 99 ? "99+" : String(unread)}
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.unreadSpacer} />
                        )}
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: "#FFFFFF",
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.divider,
    },

    containerPressed: {
        backgroundColor: COLORS.rowPressed,
    },

    avatarWrap: {
        width: AVATAR,
        height: AVATAR,
        marginRight: 12,
    },

    avatar: {
        overflow: "visible",
    },

    avatarImg: {
        position: "absolute",
        left: 0,
        top: 0,
    },

    avatarFallback: {
        alignItems: "center",
        justifyContent: "center",
    },

    avatarUnreadRing: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 1,
    },

    avatarText: {
        fontSize: 15,
        fontWeight: "800",
        color: COLORS.text,
        letterSpacing: 0.2,
    },

    onlineDot: {
        position: "absolute",
        right: 1,
        bottom: 1,
        width: 13,
        height: 13,
        borderRadius: 6.5,
        backgroundColor: COLORS.success,
        borderWidth: 2,
        borderColor: "#FFFFFF",
    },

    main: {
        flex: 1,
        minWidth: 0,
    },

    topRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 4,
    },

    titleWrap: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "nowrap",
        marginRight: 10,
    },

    title: {
        fontSize: 16,
        lineHeight: 20,
        fontWeight: "700",
        color: COLORS.text,
        flexShrink: 1,
        minWidth: 0,
    },

    titleUnread: {
        fontWeight: "800",
    },

    typeBadge: {
        marginLeft: 8,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: COLORS.badgeBg,
    },

    typeBadgeText: {
        fontSize: 10,
        fontWeight: "800",
        color: COLORS.badgeText,
    },

    lockPill: {
        marginLeft: 8,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: COLORS.badgeBg,
    },

    lockText: {
        marginLeft: 4,
        fontSize: 10,
        fontWeight: "800",
        color: "rgba(15,23,42,0.62)",
    },

    time: {
        fontSize: 12,
        color: COLORS.mutedText,
        fontWeight: "600",
    },

    timeUnread: {
        color: COLORS.primary,
        fontWeight: "800",
    },

    bottomRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    previewWrap: {
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        marginRight: 10,
    },

    previewIcon: {
        marginRight: 6,
    },

    preview: {
        flex: 1,
        minWidth: 0,
        fontSize: 14,
        lineHeight: 18,
        color: COLORS.subText,
        fontWeight: "500",
    },

    previewUnread: {
        color: COLORS.text,
        fontWeight: "700",
    },

    previewDeleted: {
        fontStyle: "italic",
        color: COLORS.mutedText,
    },

    rightMeta: {
        flexDirection: "row",
        alignItems: "center",
        marginLeft: 8,
    },

    unreadSpacer: {
        width: 22,
        height: 22,
    },

    unreadBadge: {
        minWidth: 22,
        height: 22,
        borderRadius: 11,
        paddingHorizontal: 6,
        backgroundColor: COLORS.unreadBg,
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 8,
    },

    unreadText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800",
    },
});