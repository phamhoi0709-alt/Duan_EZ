import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Image,
    Pressable,
    Modal,
    Animated,
    Easing,
    TouchableWithoutFeedback,
    Alert,
    Linking,
    Platform,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";

import type { ChatMessageUi } from "../types/chatUi.types";
import type { GroupMeta } from "../utils/chatUtils";
import { ImageViewerModal } from "../../../shared/components/ui/ImageViewer/ImageViewerModal";
import { mediaUrl, fetchFilePreviewUrl } from "../../../shared/config/media";
import { gradients } from "../../../shared/theme/gradients";

const AVATAR_SIZE = 38;
const AVATAR_SLOT = AVATAR_SIZE + 10;
const MEDIA_WIDTH = 248;
const MEDIA_GAP = 4;
const GRID_ITEM_SIZE = (MEDIA_WIDTH - MEDIA_GAP) / 2;
const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "😡"];

const COLORS = {
    primary: "#8D4DF3",
    primaryDeep: "#0120D4",
    primarySoft: "#EDE9FE",
    primarySoftBlue: "#EEF2FF",

    meBubbleSoft: "#2437DB",
    otherBubble: "#FFFFFF",
    surface: "#F7F5FF",

    text: "#0F172A",
    subText: "#64748B",
    mutedText: "#94A3B8",
    whiteText: "#FFFFFF",

    border: "rgba(141,77,243,0.12)",
    divider: "#E9E2FF",

    overlay: "rgba(1,32,212,0.28)",
    imageOverlay: "rgba(1,32,212,0.42)",

    deletedMe: "#3347B8",
    deletedOther: "#F3F0FF",
};

const AVATAR_PALETTE = [
    "#EDE9FE",
    "#EEF2FF",
    "#F5F3FF",
    "#E0E7FF",
    "#F3E8FF",
    "#DDD6FE",
    "#DBEAFE",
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

function formatVoiceMs(ms?: number) {
    const total = Math.max(0, Math.floor(Number(ms ?? 0) / 1000));
    const mm = Math.floor(total / 60);
    const ss = total % 60;
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function getVoiceProgressRatio(progressMs?: number, durationMs?: number) {
    const progress = Math.max(0, Number(progressMs ?? 0));
    const duration = Math.max(0, Number(durationMs ?? 0));

    if (!duration) return 0;
    return Math.max(0, Math.min(1, progress / duration));
}

function isMessageDeleted(message: Partial<ChatMessageUi> | null | undefined) {
    return Boolean(
        (message as any)?.isDelete ||
        message?.isDeleted ||
        (message as any)?.deleted ||
        (message as any)?.status === "DELETED"
    );
}

function getLinkPayload(message: any) {
    const rawLink = message?.link;
    const content = message?.content;

    if (rawLink && typeof rawLink === "object") {
        const url = rawLink.url ?? rawLink.link ?? rawLink.href ?? "";
        return {
            url: String(url).trim(),
            title: String(rawLink.title ?? rawLink.name ?? "").trim(),
            description: String(rawLink.description ?? rawLink.desc ?? "").trim(),
            thumbnail: String(rawLink.thumbnail ?? rawLink.image ?? rawLink.img ?? "").trim(),
            domain: String(rawLink.domain ?? rawLink.site ?? "").trim(),
            text: String(rawLink.text ?? "").trim(),
        };
    }

    if (content?.type === "link") {
        return {
            url: String(content.link ?? content.url ?? content.href ?? "").trim(),
            title: String(content.title ?? content.name ?? "").trim(),
            description: String(content.description ?? content.desc ?? "").trim(),
            thumbnail: String(content.thumbnail ?? content.image ?? content.img ?? "").trim(),
            domain: String(content.domain ?? content.site ?? "").trim(),
            text: String(content.text ?? "").trim(),
        };
    }

    const rawUrl = message?.url ?? message?.href ?? rawLink ?? content?.link ?? content?.url ?? "";
    const urlStr = String(rawUrl).trim();

    if (urlStr && /^https?:\/\//i.test(urlStr)) {
        return {
            url: urlStr,
            title: String(message?.title ?? message?.name ?? "").trim(),
            description: String(message?.description ?? message?.desc ?? "").trim(),
            thumbnail: String(message?.thumbnail ?? message?.image ?? "").trim(),
            domain: String(message?.domain ?? message?.site ?? "").trim(),
            text: String(message?.text ?? "").trim(),
        };
    }

    return {
        url: "",
        title: "",
        description: "",
        thumbnail: "",
        domain: "",
        text: "",
    };
}

function getHostname(input?: string | null) {
    const raw = String(input ?? "").trim();
    if (!raw) return "";

    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const match = normalized.match(/^https?:\/\/([^\/?#]+)/i);
    if (!match?.[1]) return "";

    return match[1].replace(/^www\./i, "");
}

function getReplyPreviewText(reply: ChatMessageUi | null | undefined) {
    if (!reply) return "—";
    if (isMessageDeleted(reply)) return "Tin nhắn đã bị xóa";

    const type = String(reply.type ?? "text").toLowerCase();
    const text = String(reply.text ?? "").trim();

    switch (type) {
        case "text":
            return text || "—";
        case "media":
            return text || "Ảnh";
        case "file":
            return text || "Tệp đính kèm";
        case "link": {
            const linkData = getLinkPayload(reply as any);
            return text || linkData.title || linkData.url || "Liên kết";
        }
        case "location":
            return text || "Vị trí";
        case "voice":
            return "Ghi âm";
        default:
            return text || "—";
    }
}

function getReplyTypeLabel(reply: ChatMessageUi | null | undefined) {
    if (!reply) return "";
    if (isMessageDeleted(reply)) return "Đã xóa";

    const type = String(reply.type ?? "text").toLowerCase();
    switch (type) {
        case "media":
            return "Ảnh";
        case "file":
            return "Tệp";
        case "link":
            return "Link";
        case "voice":
            return "Ghi âm";
        case "location":
            return "Vị trí";
        default:
            return "Tin nhắn";
    }
}

function getInitials(name?: string | null) {
    const safe = String(name ?? "").trim();
    if (!safe) return "?";

    const parts = safe.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashString(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
}

function getAvatarBg(name?: string | null) {
    const safe = String(name ?? "User");
    return AVATAR_PALETTE[hashString(safe) % AVATAR_PALETTE.length];
}

function buildBubbleShape(
    isMe: boolean,
    groupMeta: GroupMeta | undefined,
    skipShape: boolean
) {
    if (skipShape) return null;

    const start = groupMeta?.isGroupStart ?? true;
    const end = groupMeta?.isGroupEnd ?? true;

    if (isMe) {
        return {
            borderTopRightRadius: start ? 20 : 10,
            borderBottomRightRadius: end ? 8 : 10,
            borderTopLeftRadius: 20,
            borderBottomLeftRadius: 20,
        };
    }

    return {
        borderTopLeftRadius: start ? 20 : 10,
        borderBottomLeftRadius: end ? 8 : 10,
        borderTopRightRadius: 20,
        borderBottomRightRadius: 20,
    };
}

function GradientBubble({
    style,
    children,
}: {
    style?: any;
    children: React.ReactNode;
}) {
    return (
        <LinearGradient
            colors={gradients.primaryVertical.colors}
            start={gradients.primaryVertical.start}
            end={gradients.primaryVertical.end}
            style={style}
        >
            {children}
        </LinearGradient>
    );
}

export default function ChatBubble({
    msg,
    currentUserId,
    meta,
    isUnread,
    isFirstUnread,
    showTimestamp,
    onToggleTimestamp,
    allowChat,
    seenText,
    onRequestReply,
    onReact,
    onJumpToMessage,
    onDeleteMessage,
    onForwardMessage,
    onPlayVoiceMessage,
    onStopVoiceMessage,
    isVoicePlaying,
    voiceProgressMs,
    voiceDurationMs,
}: {
    msg: ChatMessageUi;
    currentUserId: number;
    meta?: GroupMeta;
    isUnread?: boolean;
    isFirstUnread?: boolean;
    showTimestamp?: boolean;
    onToggleTimestamp: (id: number) => void;
    allowChat?: number;
    seenText?: string | null;
    onRequestReply?: (m: ChatMessageUi) => void;
    onReact?: (m: ChatMessageUi, emoji: string) => void;
    onJumpToMessage?: (id: number) => boolean | void;
    onDeleteMessage?: (m: ChatMessageUi) => void;
    onForwardMessage?: (m: ChatMessageUi) => void;
    onPlayVoiceMessage?: (m: ChatMessageUi) => void | Promise<void>;
    onStopVoiceMessage?: (m: ChatMessageUi) => void | Promise<void>;
    isVoicePlaying?: boolean;
    voiceProgressMs?: number;
    voiceDurationMs?: number;
}) {
    void isFirstUnread;
    void onReact;
    void REACTIONS;

    const sender = msg.sender ?? { id: 0, fullName: "User", avatarUri: null };
    const senderId = Number(sender.id ?? 0);
    const isMe = senderId === Number(currentUserId);
    const deleted = isMessageDeleted(msg);

    const senderName = sender.fullName ?? "User";
    const avatarUri = resolveMediaPath(sender.avatarUri ?? null);

    const msgType = String(msg.type ?? "text").toLowerCase();
    const msgText = String(msg.text ?? "").trim();
    const mediaItems = deleted ? [] : msg.mediaItems ?? [];
    const reply = (msg as any)?.replyTo ?? null;
    const reactions = (((msg as any)?.reactions ?? []) as Array<any>) || [];
    const isVoiceMessage = !deleted && msgType === "voice";
    const voiceData = (msg as any)?.voice ?? null;
    const isMediaMessage = !deleted && msgType === "media";
    const hasCaption = isMediaMessage && hasText(msgText);

    const linkData = React.useMemo(() => getLinkPayload(msg as any), [msg]);
    const linkUrl = linkData.url;
    const linkTitle = linkData.title;
    const linkDescription = linkData.description;
    const linkThumbnail = resolveMediaPath(linkData.thumbnail || null);
    const linkDomain = linkData.domain || getHostname(linkUrl);
    const linkText = linkData.text || msgText;

    const canReply = !deleted && msgType !== "notify" && allowChat !== 0;
    const canReact = !deleted && msgType !== "notify";
    const canDelete = !deleted && msgType !== "notify" && isMe;
    const canForward = !deleted && msgType !== "notify";

    const groupMeta: GroupMeta = meta ?? {
        isGroupStart: true,
        isGroupEnd: true,
        compactTop: false,
        showAvatar: !isMe,
        showTail: true,
        showSenderName: !isMe,
    };

    const [avatarFailed, setAvatarFailed] = React.useState(false);

    const [viewerVisible, setViewerVisible] = React.useState(false);
    const [viewerUris, setViewerUris] = React.useState<string[]>([]);
    const [viewerIndex, setViewerIndex] = React.useState(0);

    const [actionsVisible, setActionsVisible] = React.useState(false);

    const pulse = React.useRef(new Animated.Value(1)).current;

    React.useEffect(() => {
        setAvatarFailed(false);
    }, [avatarUri]);

    const normalizedMediaUris = React.useMemo(() => {
        return mediaItems
            .map((it: any) =>
                resolveMediaPath(it?.url ?? it?.slug ?? it?.thumbnail ?? null)
            )
            .filter((x): x is string => !!x);
    }, [mediaItems]);

    function openViewerAt(index: number) {
        if (!normalizedMediaUris.length) return;
        const safeIndex = Math.max(0, Math.min(index, normalizedMediaUris.length - 1));
        setViewerUris(normalizedMediaUris);
        setViewerIndex(safeIndex);
        setViewerVisible(true);
    }

    async function resolveRemoteUrl(input: {
        url?: string | null;
        slug?: string | null;
        fileId?: number | null;
    }) {
        const direct = mediaUrl(input?.url ?? input?.slug ?? null);
        if (direct) return direct;

        const fileId = Number(input?.fileId ?? 0);
        if (!fileId) return null;
        try {
            return await fetchFilePreviewUrl(fileId);
        } catch {
            return null;
        }
    }

    async function openExternalUrl(url: string | null, errorText: string) {
        if (!url) {
            Alert.alert("Không thể mở", errorText);
            return;
        }

        const supported = await Linking.canOpenURL(url).catch(() => false);
        if (!supported) {
            Alert.alert("Không thể mở", errorText);
            return;
        }

        await Linking.openURL(url);
    }

    const rawVoiceDurationSec = Number(voiceData?.duration ?? 0);
    const resolvedVoiceDurationMs =
        Number(voiceDurationMs ?? 0) > 0
            ? Number(voiceDurationMs)
            : rawVoiceDurationSec > 0
                ? rawVoiceDurationSec * 1000
                : 0;

    const resolvedVoiceProgressMs = Math.max(0, Number(voiceProgressMs ?? 0));
    const voiceProgressRatio = getVoiceProgressRatio(
        resolvedVoiceProgressMs,
        resolvedVoiceDurationMs
    );

    const currentVoiceTimeText = formatVoiceMs(resolvedVoiceProgressMs);
    const totalVoiceTimeText = formatVoiceMs(resolvedVoiceDurationMs);

    const handleOpenVoice = React.useCallback(async () => {
        await Promise.resolve(onPlayVoiceMessage?.(msg));
    }, [msg, onPlayVoiceMessage]);

    const handleOpenFile = React.useCallback(async () => {
        const file = Array.isArray(msg.fileItems) ? msg.fileItems[0] : null;
        if (!file) {
            Alert.alert("Không thể mở", "Không tìm thấy file.");
            return;
        }

        const url = await resolveRemoteUrl({
            url: (file as any)?.url,
            slug: (file as any)?.slug,
            fileId: file?.fileId,
        });

        await openExternalUrl(url, "Không tìm thấy file.");
    }, [msg.fileItems]);

    const handleOpenLink = React.useCallback(async () => {
        const raw = String(linkUrl ?? "").trim();
        if (!raw) {
            Alert.alert("Không thể mở", "Liên kết không hợp lệ.");
            return;
        }

        const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        await openExternalUrl(normalized, "Liên kết không hợp lệ.");
    }, [linkUrl]);

    const handleOpenLocation = React.useCallback(async () => {
        const location = (msg as any)?.location;
        const lat = Number(location?.lat ?? 0);
        const lng = Number(location?.lng ?? 0);
        const label = encodeURIComponent(String(location?.label ?? "Vị trí"));

        if (!lat || !lng) {
            Alert.alert("Không thể mở", "Không có tọa độ vị trí.");
            return;
        }

        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
        const geoUrl =
            Platform.OS === "android"
                ? `geo:${lat},${lng}?q=${lat},${lng}(${label})`
                : `http://maps.apple.com/?ll=${lat},${lng}&q=${label}`;

        const supportedGeo = await Linking.canOpenURL(geoUrl).catch(() => false);
        if (supportedGeo) {
            await Linking.openURL(geoUrl);
            return;
        }

        await openExternalUrl(googleMapsUrl, "Không mở được vị trí.");
    }, [msg]);

    const handleBubblePress = React.useCallback(async () => {
        onToggleTimestamp(msg.id);

        if (deleted) return;

        if (msgType === "voice") {
            await handleOpenVoice();
            return;
        }

        if (msgType === "file") {
            await handleOpenFile();
            return;
        }

        if (msgType === "link") {
            await handleOpenLink();
            return;
        }

        if (msgType === "location") {
            await handleOpenLocation();
        }
    }, [
        msg.id,
        deleted,
        msgType,
        onToggleTimestamp,
        handleOpenVoice,
        handleOpenFile,
        handleOpenLink,
        handleOpenLocation,
    ]);

    function renderAvatar() {
        if (isMe) return <View style={styles.avatarSlot} />;
        if (!groupMeta.showAvatar) return <View style={styles.avatarSlot} />;

        const initials = getInitials(senderName);
        const bg = getAvatarBg(senderName);

        return (
            <View style={styles.avatarWrap}>
                {avatarUri && !avatarFailed ? (
                    <Image
                        source={{ uri: avatarUri }}
                        style={styles.avatar}
                        onError={() => setAvatarFailed(true)}
                    />
                ) : (
                    <View style={[styles.avatarFallback, { backgroundColor: bg }]}>
                        <Text style={styles.avatarFallbackText}>{initials}</Text>
                    </View>
                )}
            </View>
        );
    }

    function renderVoiceContent() {
        return (
            <>
                <View
                    style={[
                        styles.voiceIconWrap,
                        isMe ? styles.voiceIconWrapMe : styles.voiceIconWrapOther,
                    ]}
                >
                    <Ionicons
                        name={isVoicePlaying ? "pause" : "play"}
                        size={16}
                        color={isMe ? "#FFFFFF" : "#0F172A"}
                    />
                </View>

                <View style={styles.voiceMeta}>
                    <Text
                        style={[
                            styles.voiceTitle,
                            { color: isMe ? COLORS.whiteText : COLORS.text },
                        ]}
                    >
                        {isVoicePlaying ? "Ghi âm" : "Ghi âm"}
                    </Text>

                    <View
                        style={[
                            styles.voiceProgressTrack,
                            isMe
                                ? styles.voiceProgressTrackMe
                                : styles.voiceProgressTrackOther,
                        ]}
                    >
                        <View
                            style={[
                                styles.voiceProgressFill,
                                {
                                    width: `${voiceProgressRatio * 100}%`,
                                    backgroundColor: isMe
                                        ? "rgba(255,255,255,0.95)"
                                        : COLORS.primary,
                                },
                            ]}
                        />
                    </View>

                    <View style={styles.voiceTimeRow}>
                        <Text
                            style={[
                                styles.voiceDuration,
                                { color: isMe ? "#CBD5E1" : COLORS.subText },
                            ]}
                        >
                            {currentVoiceTimeText}
                        </Text>

                        <Text
                            style={[
                                styles.voiceDuration,
                                { color: isMe ? "#CBD5E1" : COLORS.subText },
                            ]}
                        >
                            {totalVoiceTimeText}
                        </Text>
                    </View>
                </View>
            </>
        );
    }

    function renderVoice() {
        const commonProps = {
            onPress: () => {
                if (isVoicePlaying) onStopVoiceMessage?.(msg);
                else onPlayVoiceMessage?.(msg);
            },
            onLongPress: () => {
                if (canReply || canReact || canDelete || canForward) {
                    setActionsVisible(true);
                }
            },
        };

        if (isMe) {
            return (
                <GradientBubble style={[styles.voiceBubble, styles.voiceBubbleMe]}>
                    <Pressable {...commonProps} style={styles.voiceInnerPressable}>
                        {renderVoiceContent()}
                    </Pressable>
                </GradientBubble>
            );
        }

        return (
            <Pressable
                {...commonProps}
                style={[styles.voiceBubble, styles.voiceBubbleOther]}
            >
                {renderVoiceContent()}
            </Pressable>
        );
    }

    function renderReplyPreviewBody() {
        if (!reply) return null;

        const replyDeleted = isMessageDeleted(reply);
        const name = reply.sender?.fullName ?? "User";
        const replyType = String(reply.type ?? "text").toLowerCase();
        const replyText = getReplyPreviewText(reply);

        const replyMediaItems = Array.isArray(reply.mediaItems) ? reply.mediaItems : [];

        const replyThumb =
            replyType === "media" && replyMediaItems.length > 0
                ? resolveMediaPath(
                    (replyMediaItems[0] as any)?.thumbnail ??
                    (replyMediaItems[0] as any)?.url ??
                    (replyMediaItems[0] as any)?.slug ??
                    null
                )
                : null;

        return (
            <>
                <View
                    style={[
                        styles.replyBar,
                        {
                            backgroundColor: isMe
                                ? "rgba(255,255,255,0.22)"
                                : COLORS.primary,
                        },
                    ]}
                />

                {!!replyThumb && !replyDeleted && (
                    <Image
                        source={{ uri: replyThumb }}
                        style={styles.replyThumb}
                        resizeMode="cover"
                    />
                )}

                <View style={styles.replyBody}>
                    <View style={styles.replyHeader}>
                        <Text
                            numberOfLines={1}
                            style={[
                                styles.replyAuthor,
                                { color: isMe ? "#F8FAFC" : COLORS.text },
                            ]}
                        >
                            {name}
                        </Text>

                        <Text
                            numberOfLines={1}
                            style={[
                                styles.replyType,
                                { color: isMe ? "#CBD5E1" : COLORS.subText },
                            ]}
                        >
                            {getReplyTypeLabel(reply)}
                        </Text>
                    </View>

                    <Text
                        numberOfLines={2}
                        ellipsizeMode="tail"
                        style={[
                            styles.replyText,
                            {
                                color: isMe ? "#E2E8F0" : "#475569",
                                fontStyle: replyDeleted ? "italic" : "normal",
                            },
                        ]}
                    >
                        {replyText}
                    </Text>
                </View>
            </>
        );
    }

    function renderReplyPreview() {
        if (!reply) return null;

        const replyDeleted = isMessageDeleted(reply);

        if (isMe) {
            return (
                <Pressable
                    style={[
                        styles.replyPreview,
                        isMediaMessage && styles.replyPreviewForMedia,
                    ]}
                    onPress={() => {
                        if (!replyDeleted) onJumpToMessage?.(reply.id);
                    }}
                    disabled={replyDeleted}
                >
                    <GradientBubble
                        style={[
                            styles.replyPreviewGradient,
                            isMediaMessage && styles.replyPreviewGradientFull,
                        ]}
                    >
                        {renderReplyPreviewBody()}
                    </GradientBubble>
                </Pressable>
            );
        }

        return (
            <Pressable
                style={[
                    styles.replyPreview,
                    styles.replyPreviewOther,
                    isMediaMessage && styles.replyPreviewForMedia,
                ]}
                onPress={() => {
                    if (!replyDeleted) onJumpToMessage?.(reply.id);
                }}
                disabled={replyDeleted}
            >
                {renderReplyPreviewBody()}
            </Pressable>
        );
    }

    function renderDeletedMessage() {
        return (
            <View style={styles.deletedWrap}>
                <Text
                    style={[
                        styles.deletedText,
                        { color: isMe ? "#E5E7EB" : COLORS.mutedText },
                    ]}
                >
                    Tin nhắn đã bị xóa
                </Text>
            </View>
        );
    }

    function renderText() {
        return (
            <Text style={[styles.text, { color: isMe ? COLORS.whiteText : COLORS.text }]}>
                {msgText}
            </Text>
        );
    }

    function renderLink() {
        const hasAnyLinkData =
            hasText(linkUrl) ||
            hasText(linkTitle) ||
            hasText(linkDescription) ||
            hasText(linkThumbnail) ||
            hasText(linkText);

        if (!hasAnyLinkData) {
            return (
                <Text style={[styles.text, { color: isMe ? COLORS.whiteText : COLORS.text }]}>
                    Liên kết
                </Text>
            );
        }

        const titleToShow = linkTitle || linkText || linkUrl || "Liên kết";

        if (isMe) {
            return (
                <Pressable
                    onPress={handleOpenLink}
                    onLongPress={() => setActionsVisible(true)}
                    style={styles.linkWrap}
                >
                    <GradientBubble style={styles.linkCardMe}>
                        {!!linkThumbnail && (
                            <Image
                                source={{ uri: linkThumbnail }}
                                style={styles.linkThumb}
                                resizeMode="cover"
                            />
                        )}

                        <View style={styles.linkBody}>
                            <Text style={styles.linkTitleMe} numberOfLines={2}>
                                {titleToShow}
                            </Text>

                            {!!linkDescription && (
                                <Text style={styles.linkDescMe} numberOfLines={2}>
                                    {linkDescription}
                                </Text>
                            )}

                            {!!linkDomain && (
                                <Text style={styles.linkDomainMe} numberOfLines={1}>
                                    {linkDomain}
                                </Text>
                            )}
                        </View>
                    </GradientBubble>
                </Pressable>
            );
        }

        return (
            <Pressable
                onPress={handleOpenLink}
                onLongPress={() => setActionsVisible(true)}
                style={styles.linkWrap}
            >
                <View style={styles.linkCardOther}>
                    {!!linkThumbnail && (
                        <Image
                            source={{ uri: linkThumbnail }}
                            style={styles.linkThumb}
                            resizeMode="cover"
                        />
                    )}

                    <View style={styles.linkBody}>
                        <Text style={styles.linkTitleOther} numberOfLines={2}>
                            {titleToShow}
                        </Text>

                        {!!linkDescription && (
                            <Text style={styles.linkDescOther} numberOfLines={2}>
                                {linkDescription}
                            </Text>
                        )}

                        {!!linkDomain && (
                            <Text style={styles.linkDomainOther} numberOfLines={1}>
                                {linkDomain}
                            </Text>
                        )}
                    </View>
                </View>
            </Pressable>
        );
    }

    function renderMediaCaption() {
        if (!hasCaption) return null;

        if (isMe) {
            return (
                <GradientBubble style={[styles.captionBubble, styles.captionBubbleMe]}>
                    <Text style={[styles.captionText, { color: COLORS.whiteText }]}>
                        {msgText}
                    </Text>
                </GradientBubble>
            );
        }

        return (
            <View style={[styles.captionBubble, styles.captionBubbleOther]}>
                <Text style={[styles.captionText, { color: COLORS.text }]}>{msgText}</Text>
            </View>
        );
    }

    function renderSingleMedia(item: any) {
        const uri = resolveMediaPath(item?.url ?? item?.slug ?? item?.thumbnail ?? null);

        return (
            <Pressable
                onPress={() => openViewerAt(0)}
                onLongPress={() => setActionsVisible(true)}
                style={styles.mediaCard}
            >
                <Image source={{ uri: uri || undefined }} style={styles.mediaSingle} />
                <View style={styles.imageHintChip}>
                    <Text style={styles.imageHintText}>Xem ảnh</Text>
                </View>
            </Pressable>
        );
    }

    function renderMediaGrid(items: any[]) {
        const displayItems = items.slice(0, 4);
        const hasMore = mediaItems.length > 4;

        return (
            <View style={styles.mediaGrid}>
                {displayItems.map((m, index) => {
                    const uri = resolveMediaPath(m?.url ?? m?.slug ?? m?.thumbnail ?? null);
                    const isLast = index === 3 && hasMore;
                    const viewerIndex = index;

                    return (
                        <Pressable
                            key={m?.fileId ?? `${uri}-${index}`}
                            onPress={() => openViewerAt(viewerIndex)}
                            onLongPress={() => setActionsVisible(true)}
                            style={styles.mediaGridItemWrap}
                        >
                            <Image
                                source={{ uri: uri || undefined }}
                                style={styles.mediaGridItem}
                            />
                            {isLast && hasMore && (
                                <Pressable
                                    style={styles.moreOverlay}
                                    onPress={() => openViewerAt(4)}
                                >
                                    <Text style={styles.moreText}>+{mediaItems.length - 4}</Text>
                                </Pressable>
                            )}
                        </Pressable>
                    );
                })}
            </View>
        );
    }

    function renderMedia() {
        if (!mediaItems.length) return null;

        return (
            <View style={styles.mediaMessageWrap}>
                {mediaItems.length === 1
                    ? renderSingleMedia(mediaItems[0])
                    : renderMediaGrid(mediaItems.slice(0, 4))}
                {renderMediaCaption()}
            </View>
        );
    }

    function renderBody() {
        if (deleted) return renderDeletedMessage();
        if (isMediaMessage) return renderMedia();
        if (isVoiceMessage) return renderVoice();
        if (msgType === "link") return renderLink();
        return renderText();
    }

    function renderReactions() {
        if (!reactions.length || deleted) return null;

        return (
            <View
                style={[
                    styles.reactionOverlay,
                    isMe ? styles.reactionOverlayRight : styles.reactionOverlayLeft,
                ]}
            >
                {reactions.map((r, index) => (
                    <View key={r.id ?? `${r.emoji}-${index}`} style={styles.reactionChip}>
                        <Text style={styles.reactionEmojiSmall}>{r.emoji}</Text>
                    </View>
                ))}
            </View>
        );
    }

    function ActionSheetModal() {
        return (
            <Modal
                visible={actionsVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setActionsVisible(false)}
            >
                <TouchableWithoutFeedback onPress={() => setActionsVisible(false)}>
                    <View style={styles.overlay} />
                </TouchableWithoutFeedback>

                <View style={styles.sheet}>
                    <View style={styles.divider} />

                    {canReact && <></>}

                    {canReply && (
                        <>
                            <Pressable
                                style={styles.actionBtn}
                                onPress={() => {
                                    setActionsVisible(false);
                                    onRequestReply?.(msg);
                                }}
                            >
                                <Text style={styles.actionBtnText}>Trả lời</Text>
                            </Pressable>
                            <View style={styles.divider} />
                        </>
                    )}

                    {/* {canForward && (
                        <>
                            <Pressable
                                style={styles.actionBtn}
                                onPress={() => {
                                    setActionsVisible(false);
                                    onForwardMessage?.(msg);
                                }}
                            >
                                <Text style={styles.actionBtnText}>Chuyển tiếp</Text>
                            </Pressable>
                            <View style={styles.divider} />
                        </>
                    )} */}

                    {canDelete && (
                        <Pressable
                            style={styles.actionBtn}
                            onPress={() => {
                                setActionsVisible(false);
                                onDeleteMessage?.(msg);
                            }}
                        >
                            <Text style={styles.deleteBtnText}>Xóa tin nhắn</Text>
                        </Pressable>
                    )}
                </View>
            </Modal>
        );
    }

    const bubbleShape = buildBubbleShape(isMe, groupMeta, isMediaMessage);
    const rowSpacing = groupMeta.compactTop ? 2 : 8;
    const showGradientBubble = !isMediaMessage && !deleted && isMe;

    const bubbleContent = (
        <>
            <Pressable
                onPress={handleBubblePress}
                onLongPress={() => {
                    if (canReply || canReact || canDelete || canForward) {
                        setActionsVisible(true);
                    }
                }}
                android_ripple={{ color: "#00000008" }}
                style={isMediaMessage ? styles.mediaPressable : undefined}
            >
                {renderReplyPreview()}
                {renderBody()}
            </Pressable>

            {renderReactions()}
        </>
    );

    return (
        <>
            <View
                style={[
                    styles.row,
                    isMe ? styles.rowMe : styles.rowOther,
                    { marginTop: rowSpacing, marginBottom: 2 },
                ]}
            >
                {!isMe && renderAvatar()}

                <View style={styles.col}>
                    {!isMe && groupMeta.showSenderName && (
                        <Text style={styles.senderName} numberOfLines={1}>
                            {senderName}
                        </Text>
                    )}

                    <Animated.View
                        style={[
                            styles.bubble,
                            isMediaMessage
                                ? styles.bubbleMedia
                                : isMe
                                    ? styles.bubbleMeOuter
                                    : styles.bubbleOther,
                            bubbleShape,
                            deleted &&
                            (isMe ? styles.bubbleDeletedMe : styles.bubbleDeletedOther),
                            isUnread && styles.unreadBubble,
                            { transform: [{ scale: pulse }] },
                        ]}
                    >
                        {showGradientBubble ? (
                            <GradientBubble style={[styles.bubbleMeInner, bubbleShape]}>
                                {bubbleContent}
                            </GradientBubble>
                        ) : (
                            bubbleContent
                        )}
                    </Animated.View>

                    {!!seenText && isMe && <Text style={styles.seenText}>{seenText}</Text>}

                    {showTimestamp && (
                        <Text style={[styles.time, isMe ? styles.timeMe : styles.timeOther]}>
                            {new Date(msg.addedTime).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </Text>
                    )}
                </View>
            </View>

            <ImageViewerModal
                visible={viewerVisible}
                uris={viewerUris}
                initialIndex={viewerIndex}
                onRequestClose={() => setViewerVisible(false)}
            />

            <ActionSheetModal />
        </>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        paddingHorizontal: 12,
    },

    rowMe: {
        justifyContent: "flex-end",
    },

    rowOther: {
        justifyContent: "flex-start",
    },

    col: {
        maxWidth: "84%",
    },

    senderName: {
        marginBottom: 4,
        marginLeft: 4,
        fontSize: 12,
        fontWeight: "700",
        color: COLORS.subText,
    },

    avatarSlot: {
        width: AVATAR_SLOT,
    },

    avatarWrap: {
        width: AVATAR_SLOT,
        alignItems: "flex-start",
        justifyContent: "flex-end",
        paddingBottom: 2,
    },

    avatar: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        backgroundColor: "#EEF2F6",
    },

    avatarFallback: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    avatarFallbackText: {
        fontSize: 13,
        fontWeight: "800",
        color: COLORS.text,
        letterSpacing: 0.2,
    },

    bubble: {
        borderRadius: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 1,
        overflow: "hidden",
    },

    bubbleMeOuter: {
        alignSelf: "flex-end",
        shadowColor: "#0F172A",
        shadowOpacity: 0.12,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
    },

    bubbleMeInner: {
        paddingHorizontal: 13,
        paddingVertical: 10,
    },

    bubbleOther: {
        backgroundColor: COLORS.otherBubble,
        alignSelf: "flex-start",
        paddingHorizontal: 13,
        paddingVertical: 10,
        shadowColor: "#0F172A",
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
    },

    voiceBubble: {
        minWidth: 180,
        borderRadius: 18,
        overflow: "hidden",
        shadowColor: "#0F172A",
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
    },

    voiceBubbleMe: {
        minWidth: 180,
    },

    voiceBubbleOther: {
        minWidth: 180,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: COLORS.otherBubble,
    },

    voiceInnerPressable: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
    },

    voiceIconWrap: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },

    voiceIconWrapMe: {
        backgroundColor: "rgba(255,255,255,0.14)",
    },

    voiceIconWrapOther: {
        backgroundColor: COLORS.primarySoftBlue,
    },

    voiceMeta: {
        flex: 1,
        minWidth: 0,
    },

    voiceTitle: {
        fontSize: 14,
        fontWeight: "700",
    },

    voiceDuration: {
        marginTop: 2,
        fontSize: 12,
        fontWeight: "600",
    },

    bubbleDeletedMe: {
        backgroundColor: COLORS.deletedMe,
    },

    bubbleDeletedOther: {
        backgroundColor: COLORS.deletedOther,
        borderWidth: 0,
        shadowOpacity: 0,
        elevation: 0,
    },

    bubbleMedia: {
        backgroundColor: "transparent",
        paddingHorizontal: 0,
        paddingVertical: 0,
        shadowOpacity: 0,
        elevation: 0,
        overflow: "visible",
    },

    mediaPressable: {
        alignSelf: "auto",
    },

    unreadBubble: {
        shadowOpacity: 0.1,
    },

    text: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: "500",
    },

    deletedWrap: {
        minWidth: 120,
    },

    deletedText: {
        fontSize: 14,
        lineHeight: 20,
        fontStyle: "italic",
        paddingHorizontal: 12,
        paddingVertical: 8,
    },

    voiceProgressTrack: {
        height: 4,
        borderRadius: 999,
        overflow: "hidden",
        marginTop: 8,
    },

    voiceProgressTrackMe: {
        backgroundColor: "rgba(255,255,255,0.2)",
    },

    voiceProgressTrackOther: {
        backgroundColor: "#DDE5FF",
    },

    voiceProgressFill: {
        height: "100%",
        borderRadius: 999,
    },

    voiceTimeRow: {
        marginTop: 6,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    replyPreview: {
        flexDirection: "row",
        alignItems: "stretch",
        minWidth: 180,
        borderRadius: 18,
        overflow: "hidden",
        marginBottom: 8,
        shadowColor: "#0F172A",
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },

    replyPreviewForMedia: {
        width: MEDIA_WIDTH,
    },

    replyPreviewGradient: {
        flexDirection: "row",
        alignItems: "stretch",
        minWidth: 180,
        borderRadius: 18,
        overflow: "hidden",
    },

    replyPreviewGradientFull: {
        width: "100%",
    },

    replyPreviewOther: {
        backgroundColor: COLORS.surface,
    },

    replyBar: {
        width: 4,
        flexShrink: 0,
    },

    replyThumb: {
        width: 46,
        height: 46,
        marginLeft: 8,
        marginTop: 8,
        marginBottom: 8,
        borderRadius: 12,
        backgroundColor: "#E5E7EB",
    },

    replyBody: {
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 10,
        paddingVertical: 8,
        justifyContent: "center",
    },

    replyHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 4,
    },

    replyAuthor: {
        flex: 1,
        fontSize: 12,
        fontWeight: "700",
        marginRight: 8,
    },

    replyType: {
        fontSize: 11,
        fontWeight: "600",
    },

    replyText: {
        fontSize: 12,
        lineHeight: 16,
    },

    mediaMessageWrap: {
        width: MEDIA_WIDTH,
    },

    mediaCard: {
        width: MEDIA_WIDTH,
        height: MEDIA_WIDTH,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: "#EEF2FF",
    },

    mediaSingle: {
        width: "100%",
        height: "100%",
    },

    mediaGrid: {
        width: MEDIA_WIDTH,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
    },

    mediaGridItemWrap: {
        width: GRID_ITEM_SIZE,
        height: GRID_ITEM_SIZE,
        borderRadius: 20,
        overflow: "hidden",
        backgroundColor: "#EEF2FF",
        marginBottom: MEDIA_GAP,
    },

    mediaGridItem: {
        width: "100%",
        height: "100%",
    },

    imageHintChip: {
        position: "absolute",
        right: 10,
        bottom: 10,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: COLORS.imageOverlay,
    },

    imageHintText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700",
    },

    linkWrap: {
        minWidth: 220,
        maxWidth: MEDIA_WIDTH,
    },

    linkCardMe: {
        width: MEDIA_WIDTH,
        borderRadius: 20,
        overflow: "hidden",
        shadowColor: "#0F172A",
        shadowOpacity: 0.1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },

    linkCardOther: {
        width: MEDIA_WIDTH,
        borderRadius: 20,
        overflow: "hidden",
        backgroundColor: COLORS.otherBubble,
        shadowColor: "#0F172A",
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
    },

    linkThumb: {
        width: "100%",
        height: 138,
        backgroundColor: "#E5E7EB",
    },

    linkBody: {
        paddingHorizontal: 12,
        paddingVertical: 10,
    },

    linkTitleMe: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    linkTitleOther: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: "800",
        color: COLORS.text,
    },

    linkDescMe: {
        marginTop: 4,
        fontSize: 12,
        lineHeight: 18,
        color: "#E2E8F0",
    },

    linkDescOther: {
        marginTop: 4,
        fontSize: 12,
        lineHeight: 18,
        color: COLORS.subText,
    },

    linkDomainMe: {
        marginTop: 8,
        fontSize: 11,
        fontWeight: "700",
        color: "#CBD5E1",
        textTransform: "lowercase",
    },

    linkDomainOther: {
        marginTop: 8,
        fontSize: 11,
        fontWeight: "700",
        color: COLORS.primary,
        textTransform: "lowercase",
    },

    captionBubble: {
        marginTop: 8,
        borderRadius: 18,
        overflow: "hidden",
        shadowColor: "#0F172A",
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },

    captionBubbleMe: {
        width: MEDIA_WIDTH,
        alignSelf: "flex-end",
    },

    captionBubbleOther: {
        width: MEDIA_WIDTH,
        backgroundColor: COLORS.surface,
        alignSelf: "flex-start",
    },

    captionText: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: "500",
        paddingHorizontal: 14,
        paddingVertical: 10,
    },

    moreOverlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(15,23,42,0.36)",
        justifyContent: "center",
        alignItems: "center",
    },

    moreText: {
        color: "#FFFFFF",
        fontSize: 20,
        fontWeight: "800",
    },

    reactionOverlay: {
        position: "absolute",
        bottom: -12,
        flexDirection: "row",
    },

    reactionOverlayRight: {
        right: 8,
    },

    reactionOverlayLeft: {
        left: 8,
    },

    reactionChip: {
        minWidth: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 6,
        marginRight: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },

    reactionEmojiSmall: {
        fontSize: 14,
    },

    overlay: {
        flex: 1,
        backgroundColor: COLORS.overlay,
    },

    sheet: {
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 28,
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 18,
        elevation: 12,
    },

    divider: {
        height: 1,
        backgroundColor: COLORS.divider,
    },

    reactionRow: {
        flexDirection: "row",
        justifyContent: "space-around",
        paddingHorizontal: 10,
        paddingVertical: 12,
    },

    reactionBtn: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    reactionText: {
        fontSize: 24,
    },

    actionBtn: {
        paddingHorizontal: 18,
        paddingVertical: 15,
        alignItems: "center",
    },

    actionBtnText: {
        fontWeight: "800",
        fontSize: 15,
        color: COLORS.text,
    },

    deleteBtnText: {
        fontWeight: "800",
        fontSize: 15,
        color: "#DC2626",
    },

    seenText: {
        fontSize: 11,
        marginTop: 7,
        paddingRight: 4,
        textAlign: "right",
        color: "#64748B",
        opacity: 0.78,
    },

    time: {
        fontSize: 11,
        marginTop: 7,
        paddingHorizontal: 4,
        color: "#94A3B8",
    },

    timeMe: {
        textAlign: "right",
    },

    timeOther: {
        textAlign: "left",
    },
});