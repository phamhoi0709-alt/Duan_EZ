import React, { memo, useMemo } from "react";
import {
    View,
    Text,
    StyleSheet,
    Image,
    Pressable,
    Platform,
    GestureResponderEvent,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { mediaUrl } from "../../../shared/config/media";
import { Course } from "../types/home.types";




type Props = {
    course: Course;
    onPress?: (course: Course, e: GestureResponderEvent) => void;
};

function stripHtml(html?: string | null) {
    if (!html) return "";
    return html
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function formatVND(amount: number) {
    return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
}

function formatCompact(n?: number | null) {
    if (!n && n !== 0) return "";
    if (n < 1000) return String(n);
    if (n < 1_000_000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
    return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// --- component ---
function CourseCardBase({ course, onPress }: Props) {
    const press = useSharedValue(0);

    // Press animation: subtle scale down/up
    const pressAnim = useAnimatedStyle(() => {
        const s = 1 - 0.02 * press.value;
        return { transform: [{ scale: s }] };
    });

    const coverUri = useMemo(() => {
        const u = mediaUrl(course.coverFile);
        return u ?? undefined;
    }, [course.coverFile]);

    const rating = course.rateValue ?? 0;
    const reviews = course.totalReviews ?? 0;
    const students = course.totalStudents ?? 0;

    const hasOldPrice = (course.strikethroughPrice ?? 0) > 0;
    const price = course.price ?? 0;

    const desc = useMemo(() => stripHtml(course.description), [course.description]);

    return (
        <AnimatedPressable
            style={[styles.card, pressAnim]}
            onPress={(e) => onPress?.(course, e)}
            onPressIn={() => (press.value = withTiming(1, { duration: 110 }))}
            onPressOut={() => (press.value = withTiming(0, { duration: 140 }))}
            android_ripple={{ color: "rgba(0,0,0,0.06)" }}
            accessibilityRole="button"
            accessibilityLabel={`Khóa học: ${course.title}`}
        >
            <View style={styles.thumbWrap}>
                {coverUri ? (
                    <Image source={{ uri: coverUri }} style={styles.thumb} resizeMode="cover" />
                ) : (
                    <View style={[styles.thumb, styles.thumbPlaceholder]}>
                        <Text style={styles.thumbPlaceholderText}>No Image</Text>
                    </View>
                )}

                {/* Rating badge */}
                <View style={styles.ratingBadge}>
                    <Text style={styles.ratingText}>⭐ {rating.toFixed(1)}</Text>
                </View>
            </View>

            {/* Content */}
            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={2}>
                    {course.title}
                </Text>

                {!!course.userFullName && (
                    <Text style={styles.instructor} numberOfLines={1}>
                        {course.userFullName}
                    </Text>
                )}
                { }

                {/* Meta row: rating + reviews + students */}
                <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                        {rating.toFixed(1)} ({formatCompact(reviews)} đánh giá)
                    </Text>
                    <View style={styles.dot} />
                    <Text style={styles.metaText}>{formatCompact(students)} học viên</Text>
                </View>

                {/* Price row */}
                <View style={styles.priceRow}>
                    {hasOldPrice && (
                        <Text style={styles.oldPrice} numberOfLines={1}>
                            {formatVND(course.strikethroughPrice ?? 0)}
                        </Text>
                    )}

                    <Text style={styles.price} numberOfLines={1}>
                        {price <= 0 ? "Miễn phí" : formatVND(price)}
                    </Text>
                </View>
            </View>
        </AnimatedPressable>
    );
}

export const CourseCard = memo(CourseCardBase);

export function ExampleCourseCardUsage() {
    const mockCourse: Course = {
        id: 6,
        userFullName: "Vi Hải Hà",
        userId: 62 as any,
        totalStudents: 39,
        title: "Khóa học của thứ 2000008",
        description: "<p>Mô tả khóa học thứ 20</p>",
        coverFile: "2024-07-15/bbae993c-aba3-45d3-b013-694eabd45e9d.jpg",
        strikethroughPrice: 100000,
        price: 50000,
        rateValue: 4.8,
        totalReviews: 4,
    };

    return (
        <View style={{ padding: 16 }}>
            <CourseCard
                course={mockCourse}
                onPress={(c) => {
                }}
            />
        </View>
    );
}

// --- styles ---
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
    },
    thumbPlaceholderText: {
        color: "#6B7280",
        fontWeight: "700",
        fontSize: 12,
    },

    ratingBadge: {
        position: "absolute",
        right: 10,
        top: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "rgba(17,24,39,0.72)",
    },
    ratingText: {
        color: "#FFFFFF",
        fontSize: 12,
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

    instructor: {
        fontSize: 10,
        fontWeight: "700",
        color: "#4B5563",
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
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: "#D1D5DB",
    },

    desc: {
        fontSize: 11,
        fontWeight: "500",
        color: "#6B7280",
        lineHeight: 16,
    },

    priceRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 10,
        marginTop: "auto",
    },
    oldPrice: {
        fontSize: 11,
        fontWeight: "700",
        color: "#9CA3AF",
        textDecorationLine: "line-through",
    },
    price: {
        fontSize: 13,
        fontWeight: "900",
        color: "#111827",
    },
});
