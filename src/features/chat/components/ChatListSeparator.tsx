import * as React from "react";
import { View, Text, StyleSheet, Animated } from "react-native";

function SepFade({ children }: { children: React.ReactNode }) {
    const opacity = React.useRef(new Animated.Value(0)).current;
    const translateY = React.useRef(new Animated.Value(4)).current;

    React.useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: 160,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration: 160,
                useNativeDriver: true,
            }),
        ]).start();
    }, [opacity, translateY]);

    return (
        <Animated.View
            style={{
                opacity,
                transform: [{ translateY }],
            }}
        >
            {children}
        </Animated.View>
    );
}

export function TimeSeparator({ label }: { label: string }) {
    const text = String(label ?? "").trim();
    if (!text) return null;

    return (
        <SepFade>
            <View style={styles.timeSepOuter}>
                <View style={styles.timeSepPill}>
                    <Text style={styles.timeSepText}>{text}</Text>
                </View>
            </View>
        </SepFade>
    );
}

export function UnreadSeparator({ label }: { label: string }) {
    const text = String(label ?? "").trim() || "Tin nhắn chưa đọc";

    return (
        <SepFade>
            <View style={styles.unreadSepWrap}>
                <View style={styles.unreadSepLine} />
                <View style={styles.unreadSepPill}>
                    <Text style={styles.unreadSepText}>{text}</Text>
                </View>
                <View style={styles.unreadSepLine} />
            </View>
        </SepFade>
    );
}

const styles = StyleSheet.create({
    timeSepOuter: {
        alignItems: "center",
        marginVertical: 10,
        paddingHorizontal: 16,
    },

    timeSepPill: {
        maxWidth: "82%",
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: "rgba(15,23,42,0.05)",
    },

    timeSepText: {
        color: "rgba(15,23,42,0.56)",
        fontSize: 12,
        fontWeight: "600",
        textAlign: "center",
    },

    unreadSepWrap: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        marginVertical: 12,
    },

    unreadSepLine: {
        flex: 1,
        height: 1,
        backgroundColor: "rgba(239,68,68,0.22)",
    },

    unreadSepPill: {
        marginHorizontal: 10,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: "rgba(239,68,68,0.08)",
    },

    unreadSepText: {
        color: "rgba(220,38,38,0.92)",
        fontWeight: "700",
        fontSize: 12,
        textAlign: "center",
    },
});