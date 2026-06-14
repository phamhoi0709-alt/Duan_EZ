import React from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ViewStyle,
    TextStyle,
    Image,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { gradients } from "../../../theme/gradients";
import { mediaUrl } from "../../../config/media";

type IconAction = {
    icon: string;
    onPress?: () => void;
    badgeCount?: number;
    accessibilityLabel?: string;
};

type Props = {
    title: string;
    subtitle?: string;

    // Left
    leftMode?: "avatar" | "back" | "none";
    onPressLeft?: () => void;
    avatarUri?: string | null;

    avatarFallbackIcon?: string;
    avatarTextFallback?: string;

    leftSlot?: React.ReactNode;

    // Right actions
    rightActions?: IconAction[];

    // Layout / style
    containerStyle?: ViewStyle;
    contentStyle?: ViewStyle;
    titleStyle?: TextStyle;
    subtitleStyle?: TextStyle;
    gradientStyle?: ViewStyle;

    useGradient?: boolean;
    bottomSlot?: React.ReactNode;
};

export default function AppHeader({
    title,
    subtitle,
    leftMode = "avatar",
    avatarUri,
    onPressLeft,
    avatarFallbackIcon = "person-outline",
    avatarTextFallback,
    leftSlot,
    rightActions = [],
    containerStyle,
    contentStyle,
    titleStyle,
    subtitleStyle,
    gradientStyle,
    useGradient = true,
    bottomSlot,
}: Props) {
    const Wrapper: React.ComponentType<any> = useGradient ? LinearGradient : View;

    const wrapperProps = useGradient
        ? {
            colors: gradients.primaryVertical.colors,
            start: gradients.primaryVertical.start,
            end: gradients.primaryVertical.end,
        }
        : {};

    const uri = mediaUrl(avatarUri) ?? undefined;
    return (
        <Wrapper {...wrapperProps} style={[styles.container, gradientStyle, containerStyle]}>
            <View style={[styles.row, contentStyle]}>
                {/* LEFT */}
                <View style={styles.left}>
                    {leftSlot ? (
                        leftSlot
                    ) : leftMode === "none" ? null : leftMode === "back" ? (
                        <CircleButton
                            icon="arrow-back"
                            onPress={onPressLeft}
                            accessibilityLabel="Quay lại"
                            variant="ghost"
                        />
                    ) : (
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={onPressLeft}
                            accessibilityRole="button"
                            accessibilityLabel="Mở hồ sơ"
                            style={styles.avatarWrap}
                        >
                            <View style={styles.avatar}>
                                {uri ? (
                                    <Image source={{ uri }} style={styles.avatarImg} />
                                ) : avatarTextFallback ? (
                                    <Text style={styles.avatarText}>{avatarTextFallback}</Text>
                                ) : (
                                    <Ionicons name={avatarFallbackIcon as any} size={18} color="#6B7280" />
                                )}
                            </View>
                        </TouchableOpacity>
                    )}
                </View>

                {/* CENTER */}
                <View style={styles.center}>
                    <Text numberOfLines={1} style={[styles.title, titleStyle]}>
                        {title}
                    </Text>
                    {!!subtitle && (
                        <Text numberOfLines={1} style={[styles.subtitle, subtitleStyle]}>
                            {subtitle}
                        </Text>
                    )}
                </View>

                {/* RIGHT */}
                <View style={styles.right}>
                    {rightActions.map((a, idx) => (
                        <CircleButton
                            key={`${a.icon}-${idx}`}
                            icon={a.icon}
                            onPress={a.onPress}
                            badgeCount={a.badgeCount}
                            accessibilityLabel={a.accessibilityLabel}
                            variant="solid"
                        />
                    ))}
                </View>
            </View>

            {!!bottomSlot && <View style={styles.bottomSlot}>{bottomSlot}</View>}
        </Wrapper>
    );
}

function CircleButton({
    icon,
    onPress,
    badgeCount,
    accessibilityLabel,
    variant = "solid",
}: {
    icon: string;
    onPress?: () => void;
    badgeCount?: number;
    accessibilityLabel?: string;
    variant?: "solid" | "ghost";
}) {
    const bg = variant === "solid" ? styles.circleBtnSolid : styles.circleBtnGhost;
    const iconColor = variant === "solid" ? "#111827" : "#FFFFFF";

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            style={[styles.circleBtn, bg]}
        >
            <Ionicons name={icon as any} size={18} color={iconColor} />
            {!!badgeCount && badgeCount > 0 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                        {badgeCount > 99 ? "99+" : String(badgeCount)}
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingTop: 18,
        paddingHorizontal: 16,
        paddingBottom: 8,
        borderBottomLeftRadius: 12,
        borderBottomRightRadius: 12,
        overflow: "hidden",
    },

    row: {
        flexDirection: "row",
        alignItems: "center",
    },

    left: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-start",
    },


    avatarWrap: {
        width: 44,
        height: 44,
        justifyContent: "center",
        alignItems: "flex-start",
    },

    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    avatarImg: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },

    avatarText: {
        fontSize: 14,
        fontWeight: "800",
        color: "#111827"
    },

    center: {
        flex: 1,
        paddingLeft: 10,
    },

    title: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "800",
    },

    subtitle: {
        color: "rgba(255,255,255,0.85)",
        fontSize: 12,
        marginTop: 2,
        fontWeight: "500",
    },

    right: {
        flexDirection: "row",
        gap: 10,
        alignItems: "center",
        justifyContent: "flex-end",
    },

    circleBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
    },
    circleBtnSolid: {
        backgroundColor: "#FFFFFF",
    },
    circleBtnGhost: {
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    badge: {
        position: "absolute",
        right: -2,
        top: -2,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        paddingHorizontal: 4,
        backgroundColor: "#EF4444",
        alignItems: "center",
        justifyContent: "center",
    },
    badgeText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "800",
    },
    bottomSlot: {
        paddingTop: 6,
        paddingBottom: 8,
    },
});
