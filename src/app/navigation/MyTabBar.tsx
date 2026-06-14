import React, { memo, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { SafeAreaView } from "react-native-safe-area-context";

import { getFocusedRouteNameFromRoute } from "@react-navigation/native";

import Animated, {
    Easing,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";

import { color } from "../../shared/theme/colors";
import { useAppSelector } from "../../store/hooks";

const DUR = 230;
const EASE = Easing.out(Easing.cubic);

const ACTIVE = color.ACTIVE;
const INACTIVE = color.INACTIVE;

const AnimatedText = Animated.createAnimatedComponent(Text);

function getRoomsArray(data: any) {
    if (!data) return [];
    const arr = data.items ?? data.data ?? data.payload;
    return Array.isArray(arr) ? arr : [];
}

function selectTotalChatUnread(state: any) {
    const rooms = getRoomsArray(state.chatRoom);
    let sum = 0;
    for (const r of rooms) sum += Math.max(0, Number(r?.unreadCount ?? 0));
    return sum;
}

const NormalTabItem = memo(function NormalTabItem(props: {
    label: string;
    iconName: string;
    isFocused: boolean;
    onPress: () => void;
    onLongPress: () => void;
    accessibilityState: any;
    badgeCount?: number;
}) {
    const {
        label,
        iconName,
        isFocused,
        onPress,
        onLongPress,
        accessibilityState,
        badgeCount,
    } = props;

    const t = useSharedValue(isFocused ? 1 : 0);

    useEffect(() => {
        t.value = withTiming(isFocused ? 1 : 0, { duration: DUR, easing: EASE });
    }, [isFocused, t]);

    const iconAnim = useAnimatedStyle(() => ({
        transform: [{ scale: 1 + 0.15 * t.value }],
        opacity: 0.7 + 0.3 * t.value,
    }));

    const labelAnim = useAnimatedStyle(() => ({
        transform: [{ translateY: 6 * (1 - t.value) }],
        opacity: 0.7 + 0.3 * t.value,
    }));

    const highlightAnim = useAnimatedStyle(() => ({
        opacity: t.value,
        transform: [{ scale: 0.96 + 0.04 * t.value }],
    }));

    const showBadge = !!badgeCount && badgeCount > 0;
    const badgeText = badgeCount && badgeCount > 99 ? "99+" : String(badgeCount ?? 0);

    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={accessibilityState}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.9}
            style={styles.item}
        >
            <Animated.View style={[styles.itemHighlight, highlightAnim]} />

            <View style={styles.iconWrap}>
                <Animated.View style={iconAnim}>
                    <View style={styles.iconBox}>
                        <Ionicons
                            name={iconName as any}
                            size={22}
                            color={isFocused ? ACTIVE : INACTIVE}
                        />

                        {showBadge && (
                            <View style={styles.badge} pointerEvents="none">
                                <Text style={styles.badgeText}>{badgeText}</Text>
                            </View>
                        )}
                    </View>
                </Animated.View>
            </View>

            <AnimatedText
                style={[styles.label, { color: isFocused ? ACTIVE : INACTIVE }, labelAnim]}
            >
                {label}
            </AnimatedText>
        </TouchableOpacity>
    );
});

const CenterTabItem = memo(function CenterTabItem(props: {
    label: string;
    isFocused: boolean;
    onPress: () => void;
    onLongPress: () => void;
    accessibilityState: any;
}) {
    const { label, isFocused, onPress, onLongPress, accessibilityState } = props;
    const t = useSharedValue(isFocused ? 1 : 0);

    useEffect(() => {
        if (isFocused) {
            t.value = withSpring(1, { damping: 12, stiffness: 220, mass: 0.7 });
        } else {
            t.value = withTiming(0, { duration: DUR, easing: EASE });
        }
    }, [isFocused, t]);

    const btnAnim = useAnimatedStyle(() => {
        const backgroundColor = interpolateColor(t.value, [0, 1], ["#FFFFFF", ACTIVE]);
        const borderColor = interpolateColor(t.value, [0, 1], ["#E5E7EB", ACTIVE]);

        return {
            transform: [{ translateY: -2 * t.value }, { scale: 1 + 0.08 * t.value }],
            backgroundColor,
            borderColor,
            shadowOpacity: 0.12 + 0.1 * t.value,
            shadowRadius: 8 + 6 * t.value,
            elevation: 4 + 3 * t.value,
        };
    });

    const labelAnim = useAnimatedStyle(() => ({
        transform: [{ translateY: 6 * (1 - t.value) }],
        opacity: 0.7 + 0.3 * t.value,
    }));

    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={accessibilityState}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.9}
            style={styles.centerOuter}
        >
            <Animated.View style={[styles.centerBtn, btnAnim]}>
                <Ionicons name="grid-outline" size={22} color={isFocused ? "#FFFFFF" : ACTIVE} />
            </Animated.View>

            <AnimatedText
                style={[
                    styles.centerLabel,
                    { color: isFocused ? ACTIVE : INACTIVE },
                    labelAnim,
                ]}
            >
                {label}
            </AnimatedText>
        </TouchableOpacity>
    );
});

function MyTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const totalUnread = useAppSelector(selectTotalChatUnread);

    const chatRoute = state.routes.find((r) => r.name === "Chat");
    const chatFocused = chatRoute
        ? getFocusedRouteNameFromRoute(chatRoute) ?? "ChatList"
        : "ChatList";


    const bioRoute = state.routes.find((r) => r.name === "Bio");
    const bioFocused = bioRoute
        ? getFocusedRouteNameFromRoute(bioRoute) ?? "BioLinkList"
        : "BioLinkList";


    const shouldHide = chatFocused === "ChatPageScreens" || chatFocused === "ChatUserProfile" || chatFocused === "ChatSearchScreens" || chatFocused === "SearchMembersScreen" || chatFocused === "ChatRoomResourcesScreen" || chatFocused === "PrivateCompose" || bioFocused === "BioLinkAnalyticsScreen";
    if (shouldHide) return null;

    return (
        <SafeAreaView edges={["bottom"]} style={styles.safeArea}>
            <View style={styles.wrap}>
                {state.routes.map((route, index) => {
                    const isFocused = state.index === index;
                    const { options } = descriptors[route.key];

                    const label =
                        typeof options.tabBarLabel === "string"
                            ? options.tabBarLabel
                            : typeof options.title === "string"
                                ? options.title
                                : route.name;

                    const onPress = () => {
                        const event = navigation.emit({
                            type: "tabPress",
                            target: route.key,
                            canPreventDefault: true,
                        });

                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name as never);
                        }
                    };

                    const onLongPress = () => {
                        navigation.emit({ type: "tabLongPress", target: route.key });
                    };

                    if (route.name === "Home") {
                        return (
                            <CenterTabItem
                                key={route.key}
                                label={String(label)}
                                isFocused={isFocused}
                                onPress={onPress}
                                onLongPress={onLongPress}
                                accessibilityState={isFocused ? { selected: true } : {}}
                            />
                        );
                    }

                    const iconName =
                        route.name === "Chat"
                            ? "chatbubble-outline"
                            : route.name === "Bio"
                                ? "person-outline"
                                : route.name === "Orders"
                                    ? "cube-outline"
                                    : "stats-chart-outline";

                    return (
                        <NormalTabItem
                            key={route.key}
                            label={String(label)}
                            iconName={iconName}
                            isFocused={isFocused}
                            onPress={onPress}
                            onLongPress={onLongPress}
                            accessibilityState={isFocused ? { selected: true } : {}}
                            badgeCount={route.name === "Chat" ? totalUnread : 0}
                        />
                    );
                })}
            </View>
        </SafeAreaView>
    );
}

export default MyTabBar;

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: "#FFFFFF",
    },

    wrap: {
        flexDirection: "row",
        backgroundColor: "#FFFFFF",
        height: 60,
        paddingTop: 8,
        paddingBottom: 10,
        borderTopWidth: 1,
        borderTopColor: "#EEF2F7",
    },

    item: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },

    itemHighlight: {
        position: "absolute",
        width: 62,
        height: 44,
        borderRadius: 22,
        backgroundColor: "transparent",
    },

    iconWrap: {
        width: 23,
        height: 22,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },

    iconBox: {
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
    },

    badge: {
        position: "absolute",
        right: -10,
        top: -7,
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        paddingHorizontal: 5,
        backgroundColor: "#EF4444",
        alignItems: "center",
        justifyContent: "center",
    },
    badgeText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "800",
        includeFontPadding: false as any,
        textAlign: "center",
    },

    label: {
        fontSize: 11,
        marginTop: 4,
        fontWeight: "600",
        textAlign: "center",
    },

    centerOuter: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -18,
    },
    centerBtn: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
    },
    centerLabel: {
        marginTop: 6,
        fontSize: 11,
        fontWeight: "600",
        textAlign: "center",
    },
});
