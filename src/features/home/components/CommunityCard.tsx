import React, { memo, useCallback, useMemo, useRef } from "react";
import {
    Animated,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { mediaUrl } from "../../../shared/config/media";
import { Community } from "../types/home.types";

type Props = {
    community: Community;
    onPress?: (community: Community) => void;
};

function formatCompact(n?: number | null) {
    if (!n && n !== 0) return "0";
    if (n < 1000) return String(n);
    if (n < 1_000_000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
    return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
}

const CommunityCardBase: React.FC<Props> = ({ community, onPress }) => {
    const scale = useRef(new Animated.Value(1)).current;

    const onPressIn = useCallback(() => {
        Animated.spring(scale, {
            toValue: 0.98,
            useNativeDriver: true,
            speed: 30,
            bounciness: 0,
        }).start();
    }, [scale]);

    const onPressOut = useCallback(() => {
        Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 30,
            bounciness: 0,
        }).start();
    }, [scale]);

    const handlePress = useCallback(() => {
        onPress?.(community);
    }, [community, onPress]);

    const coverUri = useMemo(() => {
        const cover = community.coverImage;
        return cover ? mediaUrl(cover) : null;
    }, [community.coverImage]);

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <Pressable
                onPress={handlePress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                android_ripple={{ color: "rgba(17,24,39,0.06)" }}
                style={styles.card}
            >
                <View style={styles.thumbWrap}>
                    {coverUri ? (
                        <Image source={{ uri: coverUri }} style={styles.thumb} resizeMode="cover" />
                    ) : (
                        <View style={[styles.thumb, styles.thumbPlaceholder]}>
                            <Text style={styles.thumbPlaceholderText}>CỘNG ĐỒNG</Text>
                        </View>
                    )}

                    <View style={styles.joinBadge}>
                        <Text style={styles.joinText}>
                            {community.isJoined ? "Đã tham gia" : "Tham gia"}
                        </Text>
                    </View>
                </View>

                <View style={styles.body}>
                    <Text numberOfLines={2} ellipsizeMode="tail" style={styles.title}>
                        {community.name}
                    </Text>

                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>
                            👥 {formatCompact(community.memberCount)} thành viên
                        </Text>
                    </View>

                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>
                            📝 {formatCompact(community.postCount)} bài viết
                        </Text>
                    </View>
                </View>
            </Pressable>
        </Animated.View>
    );
};

export const CommunityCard = memo(CommunityCardBase);

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        backgroundColor: "#FFFFFF",
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#EEF2F7",
        height: 250,
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOpacity: 0.08,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 8 },
            },
            android: {
                elevation: 3,
            },
        }),
    },

    thumbWrap: {
        position: "relative",
        width: "100%",
        height: 100,
        backgroundColor: "#F3F4F6",
    },
    thumb: {
        width: "100%",
        height: "100%",
    },
    thumbPlaceholder: {
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#E0E7FF",
    },
    thumbPlaceholderText: {
        color: "#6366F1",
        fontWeight: "900",
        fontSize: 12,
        letterSpacing: 0.6,
    },

    joinBadge: {
        position: "absolute",
        right: 10,
        top: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "rgba(99, 102, 241, 0.9)",
    },
    joinText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800",
    },

    body: {
        flex: 1,
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 6,
    },

    title: {
        fontSize: 12,
        fontWeight: "900",
        color: "#111827",
        letterSpacing: 0.1,
    },

    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    metaText: {
        fontSize: 11,
        fontWeight: "600",
        color: "#6B7280",
    },
});
