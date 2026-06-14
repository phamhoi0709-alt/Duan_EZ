import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Pressable,
    ActivityIndicator,
    Image,
    Linking,
    Modal,
    Dimensions,
    Platform,
    StatusBar,
    Share,
    Alert,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import Clipboard from "@react-native-clipboard/clipboard";
import Video from "react-native-video";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import type {
    ChatRoomResourceItem,
    ChatRoomResourceType,
} from "../types/chatRoomResource.types";
import { mediaUrl, fetchFilePreviewUrl } from "../../../shared/config/media";
import { useChatRoomResources } from "../hooks/useChatRoomResources";

const TABS: Array<{ key: ChatRoomResourceType; label: string }> = [
    { key: "all", label: "Tất cả" },
    { key: "media_image", label: "Ảnh" },
    // { key: "file", label: "File" },
    { key: "link", label: "Link" },
    // { key: "location", label: "Vị trí" },
];

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const GRID_GAP = 8;
const GRID_HORIZONTAL_PADDING = 16;
const GRID_ITEM_SIZE =
    (SCREEN_WIDTH - GRID_HORIZONTAL_PADDING * 2 - GRID_GAP * 2) / 3;

const AUDIO_EXTENSIONS = new Set([
    "mp3",
    "wav",
    "m4a",
    "m4b",
    "m4r",
    "aac",
    "ogg",
    "oga",
    "webm",
    "flac",
]);

function formatBytes(bytes?: number | null) {
    const n = Number(bytes ?? 0);
    if (!n) return "0 B";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
    return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function formatDuration(seconds?: number | null) {
    const total = Math.max(0, Math.floor(Number(seconds ?? 0)));
    const mm = Math.floor(total / 60);
    const ss = total % 60;
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function isExternalUrl(url?: string | null) {
    return !!url && /^https?:\/\//i.test(url);
}

function normalizeExternalUrl(url?: string | null) {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed) return null;

    if (/^https?:\/\//i.test(trimmed)) return trimmed;

    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
        return `https://${trimmed}`;
    }

    return trimmed;
}

function toMediaSourceUrl(path?: string | null) {
    if (!path) return null;
    if (isExternalUrl(path)) return path;
    return mediaUrl(path);
}

function getStringField(item: ChatRoomResourceItem, key: string) {
    const value = (item as any)?.[key];
    return typeof value === "string" ? value : "";
}

function getNumberField(item: ChatRoomResourceItem, key: string) {
    const value = (item as any)?.[key];
    return typeof value === "number" ? value : null;
}

function getResourceKind(item: ChatRoomResourceItem) {
    const type = String(item.resourceType ?? "").toLowerCase();
    const mimeType = getStringField(item, "mimeType").toLowerCase();
    const extension = String(item.extension ?? "").toLowerCase();

    if (type.includes("media") || mimeType.startsWith("image/")) return "image";
    if (type === "link") return "link";
    if (type === "location") return "location";

    if (
        type === "audio" ||
        mimeType.startsWith("audio/") ||
        AUDIO_EXTENSIONS.has(extension)
    ) {
        return "audio";
    }

    return "file";
}

function resolveThumbnailUrl(item: ChatRoomResourceItem) {
    const thumbnail = getStringField(item, "thumbnail");
    if (thumbnail) return toMediaSourceUrl(thumbnail);

    const original = getStringField(item, "original");
    if (original) return toMediaSourceUrl(original);

    if (item.slug) return toMediaSourceUrl(item.slug);
    if (item.url) return toMediaSourceUrl(item.url);

    return null;
}

function resolveRawFileUrl(item: ChatRoomResourceItem) {
    if (item.slug) return toMediaSourceUrl(item.slug);
    if (item.url) return toMediaSourceUrl(item.url);
    return null;
}

function resolveRawLinkUrl(item: ChatRoomResourceItem) {
    return normalizeExternalUrl(item.url || item.slug || "");
}

function getDisplayTitle(item: ChatRoomResourceItem) {
    return (
        item.title ||
        getStringField(item, "fileName") ||
        item.label ||
        item.url ||
        "Tài nguyên"
    );
}

function getTypeBadge(item: ChatRoomResourceItem) {
    const kind = getResourceKind(item);
    if (kind === "image") return "Ảnh";
    if (kind === "audio") return "Âm thanh";
    if (kind === "link") return "Link";
    if (kind === "location") return "Map";
    return "Tệp";
}

type ImageViewerModalProps = {
    visible: boolean;
    images: Array<{ id: string; uri: string; title?: string | null }>;
    initialIndex: number;
    onClose: () => void;
};

function ImageViewerModal({
    visible,
    images,
    initialIndex,
    onClose,
}: ImageViewerModalProps) {
    const listRef =
        React.useRef<FlatList<{ id: string; uri: string; title?: string | null }>>(null);
    const [currentIndex, setCurrentIndex] = React.useState(initialIndex);

    React.useEffect(() => {
        if (!visible) return;

        setCurrentIndex(initialIndex);

        const timer = setTimeout(() => {
            if (listRef.current && initialIndex >= 0 && initialIndex < images.length) {
                listRef.current.scrollToIndex({
                    index: initialIndex,
                    animated: false,
                });
            }
        }, 50);

        return () => clearTimeout(timer);
    }, [visible, initialIndex, images.length]);

    const onViewableItemsChanged = React.useRef(({ viewableItems }: any) => {
        const first = viewableItems?.[0];
        if (first?.index != null) {
            setCurrentIndex(first.index);
        }
    }).current;

    const viewabilityConfig = React.useRef({
        itemVisiblePercentThreshold: 70,
    }).current;

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent={false}
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.viewerRoot}>
                <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

                <SafeAreaView edges={["top", "left", "right"]}>
                    <View style={styles.viewerHeader}>
                        <Pressable style={styles.viewerIconBtn} onPress={onClose}>
                            <Ionicons name="close" size={24} color="#FFFFFF" />
                        </Pressable>

                        <Text style={styles.viewerCounter}>
                            {images.length ? `${currentIndex + 1}/${images.length}` : "0/0"}
                        </Text>

                        <View style={styles.viewerIconBtn} />
                    </View>
                </SafeAreaView>

                <FlatList
                    ref={listRef}
                    data={images}
                    keyExtractor={(item) => item.id}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    getItemLayout={(_, index) => ({
                        length: SCREEN_WIDTH,
                        offset: SCREEN_WIDTH * index,
                        index,
                    })}
                    renderItem={({ item }) => (
                        <View style={styles.viewerPage}>
                            <Image
                                source={{ uri: item.uri }}
                                style={styles.viewerImage}
                                resizeMode="contain"
                            />
                            {!!item.title && (
                                <Text style={styles.viewerCaption} numberOfLines={2}>
                                    {item.title}
                                </Text>
                            )}
                        </View>
                    )}
                    onViewableItemsChanged={onViewableItemsChanged}
                    viewabilityConfig={viewabilityConfig}
                />
            </View>
        </Modal>
    );
}

type AudioPreviewModalProps = {
    visible: boolean;
    source: string;
    title: string;
    onClose: () => void;
};

function AudioPreviewModal({
    visible,
    source,
    title,
    onClose,
}: AudioPreviewModalProps) {
    const audioRef = React.useRef<any>(null);
    const [paused, setPaused] = React.useState(false);
    const [duration, setDuration] = React.useState(0);
    const [currentTime, setCurrentTime] = React.useState(0);

    React.useEffect(() => {
        if (visible) {
            setPaused(false);
            setCurrentTime(0);
            return;
        }

        setPaused(true);
    }, [visible, source]);

    const progressRatio =
        duration > 0 ? Math.min(1, currentTime / duration) : 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.overlayRoot}>
                <Pressable style={styles.overlayScrim} onPress={onClose} />

                <View style={styles.audioSheet}>
                    <View style={styles.sheetHandle} />

                    <View style={styles.audioCover}>
                        <Ionicons name="musical-notes-outline" size={28} color="#0120D4" />
                    </View>

                    <Text style={styles.audioTitle} numberOfLines={2}>
                        {title}
                    </Text>
                    <Text style={styles.audioSubtitle}>
                        Xem trước âm thanh trong ứng dụng
                    </Text>

                    <Video
                        ref={audioRef}
                        source={{ uri: source }}
                        paused={paused}
                        controls={false}
                        playInBackground={false}
                        playWhenInactive={false}
                        ignoreSilentSwitch="ignore"
                        onLoad={(data: any) => {
                            setDuration(Number(data?.duration ?? 0));
                        }}
                        onProgress={(data: any) => {
                            setCurrentTime(Number(data?.currentTime ?? 0));
                        }}
                        onEnd={() => {
                            setPaused(true);
                        }}
                        style={styles.hiddenAudioPlayer}
                    />

                    <View style={styles.audioTransportRow}>
                        <Pressable
                            style={styles.transportBtn}
                            onPress={() => {
                                const next = Math.max(0, currentTime - 10);
                                audioRef.current?.seek?.(next);
                                setCurrentTime(next);
                            }}
                        >
                            <Ionicons name="play-back-outline" size={20} color="#334155" />
                            <Text style={styles.transportText}>10s</Text>
                        </Pressable>

                        <Pressable
                            style={styles.transportPrimaryBtn}
                            onPress={() => setPaused((prev) => !prev)}
                        >
                            <Ionicons
                                name={paused ? "play" : "pause"}
                                size={24}
                                color="#FFFFFF"
                            />
                        </Pressable>

                        <Pressable
                            style={styles.transportBtn}
                            onPress={() => {
                                const next = Math.min(duration || 0, currentTime + 10);
                                audioRef.current?.seek?.(next);
                                setCurrentTime(next);
                            }}
                        >
                            <Ionicons name="play-forward-outline" size={20} color="#334155" />
                            <Text style={styles.transportText}>10s</Text>
                        </Pressable>
                    </View>

                    <View style={styles.progressTrack}>
                        <LinearGradient
                            colors={gradients.primaryVertical.colors}
                            start={gradients.primaryVertical.start}
                            end={gradients.primaryVertical.end}
                            style={[styles.progressFill, { width: `${progressRatio * 100}%` }]}
                        />
                    </View>

                    <View style={styles.progressLabels}>
                        <Text style={styles.progressText}>
                            {formatDuration(currentTime)}
                        </Text>
                        <Text style={styles.progressText}>
                            {formatDuration(duration)}
                        </Text>
                    </View>

                    <Pressable style={styles.secondarySheetBtn} onPress={onClose}>
                        <Text style={styles.secondarySheetBtnText}>Đóng</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

export default function ChatRoomResourcesScreen({ route, navigation }: any) {
    const chatRoomId = Number(route?.params?.roomId ?? 0);
    const initialType = (route?.params?.initialType ?? "all") as ChatRoomResourceType;
    const screenTitle = String(route?.params?.title || "Kho dữ liệu");

    const {
        activeType,
        setActiveType,
        items,
        loading,
        refreshing,
        error,
        refresh,
    } = useChatRoomResources({
        chatRoomId,
        initialType,
    });

    const [viewerVisible, setViewerVisible] = React.useState(false);
    const [viewerIndex, setViewerIndex] = React.useState(0);
    const [actionItem, setActionItem] = React.useState<ChatRoomResourceItem | null>(null);
    const [audioPreview, setAudioPreview] = React.useState<{
        url: string;
        title: string;
    } | null>(null);

    const mediaItems = React.useMemo(() => {
        return items.filter((item) => getResourceKind(item) === "image");
    }, [items]);

    const viewerImages = React.useMemo(() => {
        return mediaItems
            .map((item) => {
                const uri = resolveThumbnailUrl(item);
                if (!uri) return null;

                return {
                    id: String(item.id),
                    uri,
                    title: item.caption || item.title || null,
                };
            })
            .filter(Boolean) as Array<{ id: string; uri: string; title?: string | null }>;
    }, [mediaItems]);

    const openImageViewer = React.useCallback(
        (item: ChatRoomResourceItem) => {
            const index = mediaItems.findIndex((x) => x.id === item.id);
            setViewerIndex(index >= 0 ? index : 0);
            setViewerVisible(true);
        },
        [mediaItems]
    );

    const resolveOpenableFileUrl = React.useCallback(async (item: ChatRoomResourceItem) => {
        let url = resolveRawFileUrl(item);

        if (!url) {
            const fileId = getNumberField(item, "fileId");
            if (fileId) {
                url = await fetchFilePreviewUrl(fileId);
            }
        }

        return url;
    }, []);

    const openLink = React.useCallback(async (item: ChatRoomResourceItem) => {
        try {
            const url = resolveRawLinkUrl(item);
            if (!url) return;

            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            }
        } catch {
            //
        }
    }, []);

    const openDocument = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            try {
                const url = await resolveOpenableFileUrl(item);
                if (!url) return;

                const supported = await Linking.canOpenURL(url);
                if (supported) {
                    await Linking.openURL(url);
                }
            } catch {
                //
            }
        },
        [resolveOpenableFileUrl]
    );

    const openAudioPreview = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            try {
                const url = await resolveOpenableFileUrl(item);
                if (!url) return;

                setAudioPreview({
                    url,
                    title: getDisplayTitle(item),
                });
            } catch {
                //
            }
        },
        [resolveOpenableFileUrl]
    );

    const openLocation = React.useCallback(async (item: ChatRoomResourceItem) => {
        try {
            if (item.lat == null || item.lng == null) return;

            const lat = item.lat;
            const lng = item.lng;
            const label = encodeURIComponent(item.label || "Vi tri");

            const googleMapsApp = `comgooglemaps://?q=${lat},${lng}`;
            const appleMaps = `http://maps.apple.com/?ll=${lat},${lng}&q=${label}`;
            const googleMapsWeb = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

            const canOpenGoogleApp = await Linking.canOpenURL(googleMapsApp);
            if (canOpenGoogleApp) {
                await Linking.openURL(googleMapsApp);
                return;
            }

            if (Platform.OS === "ios") {
                const canOpenAppleMaps = await Linking.canOpenURL(appleMaps);
                if (canOpenAppleMaps) {
                    await Linking.openURL(appleMaps);
                    return;
                }
            }

            await Linking.openURL(googleMapsWeb);
        } catch {
            //
        }
    }, []);

    const handlePrimaryAction = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            const kind = getResourceKind(item);

            if (kind === "image") {
                openImageViewer(item);
                return;
            }

            if (kind === "link") {
                await openLink(item);
                return;
            }

            if (kind === "location") {
                await openLocation(item);
                return;
            }

            if (kind === "audio") {
                await openAudioPreview(item);
                return;
            }

            await openDocument(item);
        },
        [openDocument, openImageViewer, openLink, openLocation, openAudioPreview]
    );

    const resolveShareTarget = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            const kind = getResourceKind(item);

            if (kind === "location" && item.lat != null && item.lng != null) {
                return `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`;
            }

            if (kind === "link") {
                return resolveRawLinkUrl(item);
            }

            return await resolveOpenableFileUrl(item);
        },
        [resolveOpenableFileUrl]
    );

    const handleCopy = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            try {
                const target = await resolveShareTarget(item);
                if (!target) return;

                Clipboard.setString(target);
                Alert.alert("Đã sao chép", "Liên kết đã được sao chép vào bộ nhớ tạm.");
            } catch {
                //
            }
        },
        [resolveShareTarget]
    );

    const handleShare = React.useCallback(
        async (item: ChatRoomResourceItem) => {
            try {
                const target = await resolveShareTarget(item);
                const title = getDisplayTitle(item);

                if (target) {
                    await Share.share({
                        title,
                        message: `${title}\n${target}`,
                        url: target,
                    });
                    return;
                }

                await Share.share({
                    title,
                    message: title,
                });
            } catch {
                //
            }
        },
        [resolveShareTarget]
    );

    const getPrimaryActionLabel = React.useCallback((item: ChatRoomResourceItem) => {
        const kind = getResourceKind(item);
        if (kind === "image") return "Xem ảnh";
        if (kind === "audio") return "Nghe thử";
        if (kind === "link") return "Mở liên kết";
        if (kind === "location") return "Mở bản đồ";
        return "Mở tệp";
    }, []);

    const renderMediaGridItem = ({
        item,
        index,
    }: {
        item: ChatRoomResourceItem;
        index: number;
    }) => {
        const uri = resolveThumbnailUrl(item);
        const isLastInRow = (index + 1) % 3 === 0;

        return (
            <Pressable
                style={[
                    styles.mediaGridItem,
                    !isLastInRow && styles.mediaGridItemGap,
                ]}
                onPress={() => handlePrimaryAction(item)}
                onLongPress={() => setActionItem(item)}
            >
                {uri ? (
                    <Image source={{ uri }} style={styles.mediaGridImage} />
                ) : (
                    <View style={styles.mediaFallback}>
                        <Ionicons name="image-outline" size={24} color="#94A3B8" />
                    </View>
                )}
            </Pressable>
        );
    };

    const renderImageListItem = (item: ChatRoomResourceItem) => {
        const uri = resolveThumbnailUrl(item);

        return (
            <Pressable
                style={styles.cardItem}
                onPress={() => handlePrimaryAction(item)}
                onLongPress={() => setActionItem(item)}
            >
                {uri ? (
                    <Image source={{ uri }} style={styles.cardThumb} />
                ) : (
                    <View style={styles.leadingIcon}>
                        <Ionicons name="image-outline" size={20} color="#0120D4" />
                    </View>
                )}

                <View style={styles.cardContent}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                            {item.caption || item.title || "Ảnh"}
                        </Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>Ảnh</Text>
                        </View>
                    </View>

                    <Text style={styles.itemMeta}>Nhấn để xem toàn màn hình</Text>
                </View>

                <Ionicons name="expand-outline" size={18} color="rgba(17,24,39,0.35)" />
            </Pressable>
        );
    };

    const renderFileItem = (item: ChatRoomResourceItem) => {
        const isAudio = getResourceKind(item) === "audio";
        const extension = String(item.extension ?? "").toUpperCase() || "FILE";

        return (
            <Pressable
                style={styles.cardItem}
                onPress={() => handlePrimaryAction(item)}
                onLongPress={() => setActionItem(item)}
            >
                <View style={styles.leadingIcon}>
                    <Ionicons
                        name={isAudio ? "musical-notes-outline" : "document-text-outline"}
                        size={20}
                        color={isAudio ? "#8D4DF3" : "#0120D4"}
                    />
                </View>

                <View style={styles.cardContent}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                            {getDisplayTitle(item)}
                        </Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{isAudio ? "Âm thanh" : "Tệp"}</Text>
                        </View>
                    </View>

                    <Text style={styles.itemMeta}>
                        {extension} • {formatBytes(item.size)}
                    </Text>

                    {!!item.caption && (
                        <Text style={styles.itemCaption} numberOfLines={2}>
                            {item.caption}
                        </Text>
                    )}
                </View>

                <Ionicons
                    name={isAudio ? "play-circle-outline" : "chevron-forward"}
                    size={20}
                    color="rgba(17,24,39,0.35)"
                />
            </Pressable>
        );
    };

    const renderLinkItem = (item: ChatRoomResourceItem) => {
        const thumb = resolveThumbnailUrl(item);

        return (
            <Pressable
                style={styles.cardItem}
                onPress={() => handlePrimaryAction(item)}
                onLongPress={() => setActionItem(item)}
            >
                {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.cardThumb} />
                ) : (
                    <View style={styles.leadingIcon}>
                        <Ionicons name="link-outline" size={20} color="#8D4DF3" />
                    </View>
                )}

                <View style={styles.cardContent}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.itemTitle} numberOfLines={2}>
                            {item.title || item.url || "Liên kết"}
                        </Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>Link</Text>
                        </View>
                    </View>

                    {!!item.domain && (
                        <Text style={styles.itemMeta} numberOfLines={1}>
                            {item.domain}
                        </Text>
                    )}

                    {!!item.description && (
                        <Text style={styles.itemCaption} numberOfLines={2}>
                            {item.description}
                        </Text>
                    )}
                </View>

                <Ionicons name="open-outline" size={18} color="rgba(17,24,39,0.35)" />
            </Pressable>
        );
    };

    const renderLocationItem = (item: ChatRoomResourceItem) => {
        return (
            <Pressable
                style={styles.cardItem}
                onPress={() => handlePrimaryAction(item)}
                onLongPress={() => setActionItem(item)}
            >
                <View style={styles.leadingIcon}>
                    <Ionicons name="location-outline" size={20} color="#EF4444" />
                </View>

                <View style={styles.cardContent}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                            {item.label || "Vị trí"}
                        </Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>Map</Text>
                        </View>
                    </View>

                    <Text style={styles.itemMeta}>
                        {item.lat}, {item.lng}
                    </Text>
                </View>

                <Ionicons name="navigate-outline" size={18} color="rgba(17,24,39,0.35)" />
            </Pressable>
        );
    };

    const renderMixedItem = ({ item }: { item: ChatRoomResourceItem }) => {
        const kind = getResourceKind(item);

        if (kind === "image") return renderImageListItem(item);
        if (kind === "link") return renderLinkItem(item);
        if (kind === "location") return renderLocationItem(item);
        return renderFileItem(item);
    };

    const isMediaTab = activeType === "media_image";

    return (
        <View style={styles.screen}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.headerGradient}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        useGradient={false}
                        title={screenTitle}
                        leftSlot={
                            <Pressable
                                onPress={() => navigation?.goBack?.()}
                                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                                accessibilityRole="button"
                                accessibilityLabel="Quay lại"
                            >
                                <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                            </Pressable>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.content}>
                <View style={styles.tabsCard}>
                    <View style={styles.tabsRow}>
                        {TABS.map((tab) => {
                            const active = tab.key === activeType;
                            return (
                                <Pressable
                                    key={tab.key}
                                    onPress={() => setActiveType(tab.key)}
                                    style={[styles.tabBtn, active && styles.tabBtnActive]}
                                >
                                    <Text
                                        style={[
                                            styles.tabText,
                                            active && styles.tabTextActive,
                                        ]}
                                    >
                                        {tab.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {loading ? (
                    <View style={styles.centerCard}>
                        <ActivityIndicator color="#0120D4" />
                    </View>
                ) : error ? (
                    <View style={styles.centerCard}>
                        <Text style={styles.errorText}>{error}</Text>
                        <Pressable onPress={refresh} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Tải lại</Text>
                        </Pressable>
                    </View>
                ) : (
                    <FlatList
                        data={items}
                        key={isMediaTab ? "grid" : "list"}
                        numColumns={isMediaTab ? 3 : 1}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={isMediaTab ? renderMediaGridItem : renderMixedItem}
                        contentContainerStyle={[
                            styles.listContent,
                            items.length === 0 && styles.listContentEmpty,
                        ]}
                        columnWrapperStyle={isMediaTab ? styles.gridRow : undefined}
                        refreshing={refreshing}
                        onRefresh={refresh}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            <View style={styles.centerCard}>
                                <Ionicons
                                    name="folder-open-outline"
                                    size={30}
                                    color="rgba(17,24,39,0.35)"
                                />
                                <Text style={styles.emptyText}>Chưa có dữ liệu</Text>
                            </View>
                        }
                    />
                )}
            </View>

            <ImageViewerModal
                visible={viewerVisible}
                images={viewerImages}
                initialIndex={viewerIndex}
                onClose={() => setViewerVisible(false)}
            />

            {!!audioPreview && (
                <AudioPreviewModal
                    visible={!!audioPreview}
                    source={audioPreview.url}
                    title={audioPreview.title}
                    onClose={() => setAudioPreview(null)}
                />
            )}

            <Modal
                visible={!!actionItem}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setActionItem(null)}
            >
                <View style={styles.overlayRoot}>
                    <Pressable
                        style={styles.overlayScrim}
                        onPress={() => setActionItem(null)}
                    />

                    <View style={styles.actionSheet}>
                        <View style={styles.sheetHandle} />

                        <Text style={styles.sheetTitle} numberOfLines={2}>
                            {actionItem ? getDisplayTitle(actionItem) : ""}
                        </Text>
                        <Text style={styles.sheetSubtitle}>
                            {actionItem ? getTypeBadge(actionItem) : ""}
                        </Text>

                        <Pressable
                            style={styles.sheetActionBtn}
                            onPress={async () => {
                                const item = actionItem;
                                setActionItem(null);
                                if (item) await handlePrimaryAction(item);
                            }}
                        >
                            <Ionicons name="sparkles-outline" size={20} color="#111827" />
                            <Text style={styles.sheetActionText}>
                                {actionItem ? getPrimaryActionLabel(actionItem) : "Mở"}
                            </Text>
                        </Pressable>

                        <Pressable
                            style={styles.sheetActionBtn}
                            onPress={async () => {
                                const item = actionItem;
                                setActionItem(null);
                                if (item) await handleShare(item);
                            }}
                        >
                            <Ionicons name="share-social-outline" size={20} color="#111827" />
                            <Text style={styles.sheetActionText}>Chia sẻ</Text>
                        </Pressable>

                        <Pressable
                            style={styles.sheetActionBtn}
                            onPress={async () => {
                                const item = actionItem;
                                setActionItem(null);
                                if (item) await handleCopy(item);
                            }}
                        >
                            <Ionicons name="copy-outline" size={20} color="#111827" />
                            <Text style={styles.sheetActionText}>Sao chép liên kết</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.sheetActionBtn, styles.sheetCancelBtn]}
                            onPress={() => setActionItem(null)}
                        >
                            <Ionicons name="close-outline" size={20} color="#111827" />
                            <Text style={styles.sheetActionText}>Hủy</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#F3F4F6",
    },

    headerGradient: {
        borderBottomLeftRadius: 18,
        borderBottomRightRadius: 18,
        overflow: "hidden",
    },
    headerMetaWrap: {
        paddingHorizontal: 16,
        paddingTop: 6,
    },
    headerMetaTitle: {
        fontSize: 20,
        fontWeight: "900",
        color: "#FFFFFF",
    },
    headerMetaSubtitle: {
        marginTop: 4,
        fontSize: 13,
        lineHeight: 18,
        color: "rgba(255,255,255,0.88)",
    },

    content: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 14,
    },

    backBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    tabsCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.06)",
        padding: 10,
        marginBottom: 12,
    },
    tabsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
    },
    tabBtn: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 999,
        backgroundColor: "#F1F5F9",
        marginRight: 8,
        marginBottom: 8,
    },
    tabBtnActive: {
        backgroundColor: "#EDE9FE",
        borderWidth: 1,
        borderColor: "rgba(141,77,243,0.16)",
    },
    tabText: {
        fontSize: 13,
        fontWeight: "800",
        color: "rgba(17,24,39,0.62)",
    },
    tabTextActive: {
        color: "#5B21B6",
    },

    listContent: {
        paddingBottom: 24,
    },
    listContentEmpty: {
        flexGrow: 1,
    },

    gridRow: {
        justifyContent: "flex-start",
    },
    mediaGridItem: {
        width: GRID_ITEM_SIZE,
        height: GRID_ITEM_SIZE,
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: "#E5E7EB",
        marginBottom: GRID_GAP,
    },
    mediaGridItemGap: {
        marginRight: GRID_GAP,
    },
    mediaGridImage: {
        width: "100%",
        height: "100%",
    },
    mediaFallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#E2E8F0",
    },

    cardItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.06)",
        marginBottom: 10,
    },
    cardThumb: {
        width: 56,
        height: 56,
        borderRadius: 14,
        marginRight: 12,
        backgroundColor: "#E5E7EB",
    },
    leadingIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#F8FAFC",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },
    cardContent: {
        flex: 1,
    },
    cardHeaderRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    badge: {
        marginLeft: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: "#F8FAFC",
    },
    badgeText: {
        fontSize: 11,
        fontWeight: "800",
        color: "rgba(17,24,39,0.58)",
    },
    itemTitle: {
        flex: 1,
        fontSize: 14,
        fontWeight: "800",
        color: "rgba(17,24,39,0.9)",
    },
    itemMeta: {
        marginTop: 4,
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
    },
    itemCaption: {
        marginTop: 4,
        fontSize: 12,
        color: "rgba(17,24,39,0.65)",
    },

    centerCard: {
        flex: 1,
        minHeight: 220,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.06)",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
    emptyText: {
        marginTop: 10,
        fontSize: 14,
        color: "rgba(17,24,39,0.55)",
    },
    errorText: {
        color: "#B91C1C",
        fontWeight: "700",
    },
    retryBtn: {
        marginTop: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: "#EDE9FE",
    },
    retryText: {
        color: "#5B21B6",
        fontWeight: "800",
    },

    overlayRoot: {
        flex: 1,
        justifyContent: "flex-end",
    },
    overlayScrim: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(2,6,23,0.45)",
    },

    actionSheet: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 18,
        paddingTop: 10,
        paddingBottom: Platform.OS === "ios" ? 30 : 20,
    },
    sheetHandle: {
        width: 42,
        height: 5,
        borderRadius: 999,
        backgroundColor: "#CBD5E1",
        alignSelf: "center",
        marginBottom: 14,
    },
    sheetTitle: {
        fontSize: 16,
        fontWeight: "900",
        color: "#0F172A",
        textAlign: "center",
    },
    sheetSubtitle: {
        marginTop: 4,
        marginBottom: 16,
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
    },
    sheetActionBtn: {
        minHeight: 52,
        borderRadius: 16,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F8FAFC",
        marginBottom: 10,
    },
    sheetCancelBtn: {
        marginTop: 4,
    },
    sheetActionText: {
        marginLeft: 12,
        fontSize: 15,
        fontWeight: "800",
        color: "#0F172A",
    },

    viewerRoot: {
        flex: 1,
        backgroundColor: "#000000",
    },
    viewerHeader: {
        height: 56,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    viewerIconBtn: {
        width: 36,
        height: 36,
        alignItems: "center",
        justifyContent: "center",
    },
    viewerCounter: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "800",
    },
    viewerPage: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT - 56,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 12,
        paddingBottom: 28,
    },
    viewerImage: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.72,
    },
    viewerCaption: {
        marginTop: 12,
        color: "#E5E7EB",
        fontSize: 13,
        textAlign: "center",
        paddingHorizontal: 16,
    },

    audioSheet: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: Platform.OS === "ios" ? 30 : 20,
        alignItems: "center",
    },
    audioCover: {
        width: 68,
        height: 68,
        borderRadius: 22,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 14,
    },
    audioTitle: {
        fontSize: 16,
        fontWeight: "900",
        color: "#0F172A",
        textAlign: "center",
    },
    audioSubtitle: {
        marginTop: 4,
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
    },
    hiddenAudioPlayer: {
        width: 1,
        height: 1,
        opacity: 0.01,
        marginTop: 2,
    },
    audioTransportRow: {
        marginTop: 18,
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
    },
    transportBtn: {
        width: 84,
        height: 54,
        borderRadius: 16,
        backgroundColor: "#F8FAFC",
        alignItems: "center",
        justifyContent: "center",
    },
    transportPrimaryBtn: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: "center",
        justifyContent: "center",
        marginHorizontal: 18,
        overflow: "hidden",
        backgroundColor: "#0120D4",
    },
    transportText: {
        marginTop: 2,
        fontSize: 11,
        fontWeight: "800",
        color: "#475569",
    },
    progressTrack: {
        width: "100%",
        height: 8,
        borderRadius: 999,
        backgroundColor: "#E2E8F0",
        marginTop: 18,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        borderRadius: 999,
    },
    progressLabels: {
        width: "100%",
        marginTop: 8,
        flexDirection: "row",
        justifyContent: "space-between",
    },
    progressText: {
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "700",
    },
    secondarySheetBtn: {
        marginTop: 20,
        width: "100%",
        minHeight: 50,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F8FAFC",
    },
    secondarySheetBtnText: {
        fontSize: 15,
        fontWeight: "900",
        color: "#0F172A",
    },

    pressed: Platform.select({
        ios: { opacity: 0.86 },
        android: { opacity: 0.95 },
        default: { opacity: 0.9 },
    }),
});