import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import {
    Animated,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { Appointment } from "../types/home.types";

type Props = {
    appointment: Appointment;
    onPress?: (appointment: Appointment) => void;
};

const statusColors: Record<string, { bg: string; text: string }> = {
    PENDING: { bg: "#FEF3C7", text: "#D97706" },
    CONFIRMED: { bg: "#D1FAE5", text: "#059669" },
    CANCELLED: { bg: "#FEE2E2", text: "#DC2626" },
    COMPLETED: { bg: "#DBEAFE", text: "#2563EB" },
};

const statusLabels: Record<string, string> = {
    PENDING: "Chờ xác nhận",
    CONFIRMED: "Đã xác nhận",
    CANCELLED: "Đã hủy",
    COMPLETED: "Hoàn thành",
};

function formatDate(dateStr?: string | null) {
    if (!dateStr) return "";
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    } catch {
        return dateStr;
    }
}

function formatPrice(price?: number) {
    if (!price || price === 0) return "Miễn phí";
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
    }).format(price);
}

function stripHtml(html?: string | null) {
    if (!html) return "";
    return html.replace(/<[^>]*>/g, '').substring(0, 80);
}

const AppointmentCardBase: React.FC<Props> = ({ appointment, onPress }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const [imageError, setImageError] = useState(false);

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
        onPress?.(appointment);
    }, [appointment, onPress]);

    const displayImage = appointment.coverImage && !imageError;
    const displayPrice = useMemo(() => formatPrice(appointment.price), [appointment.price]);
    const displayNotes = useMemo(() => stripHtml(appointment.notes), [appointment.notes]);

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <Pressable
                onPress={handlePress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                android_ripple={{ color: "rgba(17,24,39,0.06)" }}
                style={styles.card}
            >
                {displayImage ? (
                    <Image
                        source={{ uri: appointment.coverImage! }}
                        style={styles.image}
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <View style={[styles.image, styles.imagePlaceholder]}>
                        <Text style={styles.placeholderText}>📅</Text>
                    </View>
                )}

                <View style={styles.content}>
                    <Text numberOfLines={2} ellipsizeMode="tail" style={styles.title}>
                        {appointment.title || "Lịch hẹn"}
                    </Text>

                    {appointment.customerName && (
                        <Text style={styles.instructorText} numberOfLines={1}>
                            👤 {appointment.customerName}
                        </Text>
                    )}

                    {displayNotes && (
                        <Text numberOfLines={2} style={styles.description}>
                            {displayNotes}
                        </Text>
                    )}

                    <View style={styles.footer}>
                        <Text style={styles.price}>{displayPrice}</Text>
                    </View>
                </View>
            </Pressable>
        </Animated.View>
    );
};

export const AppointmentCard = memo(AppointmentCardBase);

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

    image: {
        width: "100%",
        height: 100,
        backgroundColor: "#F3F4F6",
    },

    imagePlaceholder: {
        alignItems: "center",
        justifyContent: "center",
    },

    placeholderText: {
        fontSize: 36,
    },

    content: {
        flex: 1,
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 6,
    },

    title: {
        fontSize: 12,
        fontWeight: "900",
        color: "#111827",
        marginBottom: 6,
        letterSpacing: 0.1,
    },

    instructorText: {
        fontSize: 10,
        fontWeight: "700",
        color: "#4B5563",
    },

    description: {
        fontSize: 11,
        color: "#6B7280",
        marginBottom: 8,
        lineHeight: 15,
        flex: 1,
    },

    footer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: "auto",
    },

    price: {
        fontSize: 13,
        fontWeight: "900",
        color: "#059669",
    },
});
