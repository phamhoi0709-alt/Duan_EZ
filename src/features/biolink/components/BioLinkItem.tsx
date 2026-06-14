import * as React from "react";
import {
    StyleSheet,
    Text,
    View,
    Pressable,
    Platform,
    ViewStyle,
    GestureResponderEvent,
} from "react-native";
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";

import { BioLink } from "../types/biolink.types";
import { buildBioLinkPublicUrl } from "../utils/bioLinkUrl";

type Props = {
    item: BioLink;
    baseDomain?: string | null;
    onPress?: (item: BioLink, e?: GestureResponderEvent) => void;
    onLongPress?: (item: BioLink, e?: GestureResponderEvent) => void;
    onSharePress?: (item: BioLink) => void;
    style?: ViewStyle;
    rightSlot?: React.ReactNode;
    showChevron?: boolean;
};

function formatCreatedTime(s?: string | null) {
    if (!s) return "";
    const [datePart, timePart] = String(s).split(" ");
    if (!datePart) return String(s);

    const [yyyy, mm, dd] = datePart.split("-");
    const hhmm = (timePart ?? "").slice(0, 5);

    if (yyyy && mm && dd && hhmm) return `${dd}/${mm}/${yyyy} • ${hhmm}`;
    if (yyyy && mm && dd) return `${dd}/${mm}/${yyyy}`;
    return String(s);
}

function formatViews(n: number) {
    const v = Number.isFinite(n) ? n : 0;
    if (v < 1000) return `${v}`;
    if (v < 1_000_000) return `${Math.round(v / 100) / 10}k`;
    return `${Math.round(v / 100000) / 10}m`;
}

function statusLabel(status: number, active: boolean) {
    if (active) return { text: "Live", tone: "live" as const };

    switch (status) {
        case 0:
            return { text: "Bản nháp", tone: "muted" as const };
        case 2:
            return { text: "Chờ duyệt", tone: "warn" as const };
        case 3:
            return { text: "Đã ẩn", tone: "muted" as const };
        default:
            return { text: "Tạm dừng", tone: "muted" as const };
    }
}

function getTitleFallback(title?: string, slug?: string) {
    const source = String(title || slug || "B").trim();
    return source.slice(0, 1).toUpperCase();
}

function toneStyles(tone: "live" | "warn" | "muted") {
    switch (tone) {
        case "live":
            return {
                pill: styles.pillLive,
                dot: styles.dotLive,
                text: styles.pillTextLive,
            };
        case "warn":
            return {
                pill: styles.pillWarn,
                dot: styles.dotWarn,
                text: styles.pillTextWarn,
            };
        default:
            return {
                pill: styles.pillMuted,
                dot: styles.dotMuted,
                text: styles.pillTextMuted,
            };
    }
}

export default function BioLinkItem({
    item,
    baseDomain,
    onPress,
    onLongPress,
    onSharePress,
    style,
    rightSlot,
    showChevron = true,
}: Props) {
    const createdText = formatCreatedTime(item.createdTime);
    const viewsText = `${formatViews(item.viewCount)} lượt xem`;
    const publish = statusLabel(item.status, item.active);
    const publicUrl = buildBioLinkPublicUrl(baseDomain, item.slug);
    const tone = toneStyles(publish.tone);
    return (
        <Pressable
            onPress={(e) => onPress?.(item, e)}
            onLongPress={(e) => onLongPress?.(item, e)}
            android_ripple={
                Platform.OS === "android"
                    ? { color: "rgba(99,102,241,0.08)" }
                    : undefined
            }
            style={({ pressed }) => [
                styles.card,
                style,
                pressed && Platform.OS !== "android" ? styles.pressed : null,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Bio link ${item.title}. ${publish.text}. ${viewsText}`}
        >
            <View style={styles.glowOrb} />

            <LinearGradient
                colors={["#8D4DF3", "#0120D4"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.leadingWrap}
            >
                {Number(item.hideLogo) === 1 ? (
                    <Text style={styles.leadingFallbackText}>
                        {getTitleFallback(item.title, item.slug)}
                    </Text>
                ) : (
                    <Ionicons name="link-outline" size={22} color="#FFFFFF" />
                )}
            </LinearGradient>

            <View style={styles.content}>
                <View style={styles.topRow}>
                    <Text numberOfLines={1} style={styles.title}>
                        {item.title}
                    </Text>

                    <View style={[styles.statusPill, tone.pill]}>
                        <View style={[styles.statusDot, tone.dot]} />
                        <Text style={[styles.statusText, tone.text]}>{publish.text}</Text>
                    </View>
                </View>

                <View style={styles.urlRow}>
                    <Ionicons
                        name="globe-outline"
                        size={14}
                        color="rgba(1,32,212,0.68)"
                    />
                    <Text numberOfLines={1} style={styles.urlText}>
                        {publicUrl}
                    </Text>
                </View>

                <View style={styles.bottomRow}>
                    <View style={styles.metaChip}>
                        <Ionicons
                            name="eye-outline"
                            size={13}
                            color="rgba(17,24,39,0.58)"
                        />
                        <Text style={styles.metaChipText}>{viewsText}</Text>
                    </View>


                </View>
            </View>

            <View style={styles.trailing}>
                {rightSlot ? (
                    rightSlot
                ) : showChevron ? (
                    <Pressable
                        style={styles.chevronWrap}
                        onPress={() => onSharePress?.(item)}
                    >
                            <FontAwesome name="share-square-o" color="#0120D4" size={24} />
                    </Pressable>
                ) : (
                    <Ionicons
                        name="ellipsis-vertical"
                        size={18}
                        color="rgba(17,24,39,0.45)"
                    />
                )}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        position: "relative",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        paddingVertical: 14,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.10)",
        overflow: "hidden",
        ...Platform.select({
            ios: {
                shadowColor: "#0F172A",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.08,
                shadowRadius: 18,
            },
            android: {
                elevation: 3,
            },
            default: {},
        }),
    },

    pressed: {
        opacity: 0.96,
        transform: [{ scale: 0.992 }],
    },

    glowOrb: {
        position: "absolute",
        top: -22,
        right: -10,
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: "rgba(141,77,243,0.08)",
    },

    leadingWrap: {
        width: 54,
        height: 54,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        shadowColor: "#4F46E5",
        shadowOpacity: 0.22,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },

    leadingFallbackText: {
        color: "#FFFFFF",
        fontSize: 20,
        fontWeight: "800",
    },

    content: {
        flex: 1,
        minWidth: 0,
    },

    topRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    title: {
        flex: 1,
        fontSize: 15,
        fontWeight: "800",
        color: "#0F172A",
    },

    statusPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },

    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 999,
    },

    statusText: {
        fontSize: 11,
        fontWeight: "800",
    },

    pillLive: {
        backgroundColor: "rgba(34,197,94,0.12)",
    },
    dotLive: {
        backgroundColor: "#22C55E",
    },
    pillTextLive: {
        color: "#15803D",
    },

    pillWarn: {
        backgroundColor: "rgba(245,158,11,0.12)",
    },
    dotWarn: {
        backgroundColor: "#F59E0B",
    },
    pillTextWarn: {
        color: "#B45309",
    },

    pillMuted: {
        backgroundColor: "rgba(100,116,139,0.10)",
    },
    dotMuted: {
        backgroundColor: "#64748B",
    },
    pillTextMuted: {
        color: "#475569",
    },

    urlRow: {
        marginTop: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },

    urlText: {
        flex: 1,
        fontSize: 12,
        lineHeight: 16,
        color: "rgba(1,32,212,0.84)",
        fontWeight: "600",
    },

    bottomRow: {
        marginTop: 10,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },

    metaChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "#F8FAFC",
        borderWidth: 1,
        borderColor: "rgba(15,23,42,0.06)",
    },

    metaChipText: {
        fontSize: 11,
        fontWeight: "700",
        color: "rgba(17,24,39,0.70)",
    },

    trailing: {
        marginLeft: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    chevronWrap: {
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(17,24,39,0.04)",
    },
});