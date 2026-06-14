// AffiliateCard.tsx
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
import { Affiliate } from "../types/home.types";

type Props = {
    affiliate: Affiliate;
    onPress?: (affiliate: Affiliate) => void;
};


export function htmlToPlainText(html?: string | null) {
    if (!html) return "";

    return html
        // bỏ script/style
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")

        // li -> xuống dòng có bullet
        .replace(/<li[^>]*>/gi, "• ")
        .replace(/<\/li>/gi, "\n")

        // br/p/div -> xuống dòng
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<\/div>/gi, "\n")

        // bỏ hết tag còn lại
        .replace(/<\/?[^>]+>/g, "")

        // decode entities cơ bản
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")

        // dọn whitespace
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s*\n+/g, "\n") // gộp nhiều dòng trống
        .trim();
}

function formatDateRange(start?: string | null, end?: string | null) {
    const fmt = (d?: string | null) => {
        if (!d) return "";
        const [y, m, day] = d.split("-");
        if (!y || !m || !day) return d;
        return `${day}/${m}/${y}`;
    };
    const s = fmt(start);
    const e = fmt(end);
    if (s && e) return `${s} - ${e}`;
    return s || e || "";
}

function formatMoneyVND(value?: number | null) {
    if (value == null) return "";
    try {
        return new Intl.NumberFormat("vi-VN").format(value) + "₫";
    } catch {
        return `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}₫`;
    }
}

function getCommissionLabel(type?: string, value?: number | null) {
    if (type === "PERCENT") return `Hoa hồng ${Math.round(value ?? 0)}%`;
    if (type === "FIXED") return `Hoa hồng ${formatMoneyVND(value ?? 0)}`;
    if (value == null) return "Hoa hồng";
    return `Hoa hồng ${value}`;
}

function getTypeLabel(productType?: string, campaignType?: string) {
    const t = (productType || campaignType || "").toUpperCase();
    if (t.includes("COURSE")) return "KHÓA HỌC";
    if (t.includes("PRODUCT")) return "SẢN PHẨM";
    return t || "CHIẾN DỊCH";
}
function isMeaningfulText(s: string) {
    return s.replace(/\s+/g, "").length > 0;
}
const AffiliateCardBase: React.FC<Props> = ({ affiliate, onPress }) => {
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
        onPress?.(affiliate);
    }, [affiliate, onPress]);

    const imageUri = useMemo(() => {
        const slug = affiliate.imageSlug || affiliate.contentImageSlug;
        return slug ? mediaUrl(slug) : null;
    }, [affiliate.imageSlug, affiliate.contentImageSlug]);

    const typeLabel = useMemo(
        () => getTypeLabel(affiliate.productType, affiliate.campaignType),
        [affiliate.productType, affiliate.campaignType]
    );

    const commission = useMemo(
        () => getCommissionLabel(affiliate.commissionType, affiliate.commissionValue),
        [affiliate.commissionType, affiliate.commissionValue]
    );

    const dateRange = useMemo(
        () => formatDateRange(affiliate.startDate, affiliate.endDate),
        [affiliate.startDate, affiliate.endDate]
    );

    const shortText = useMemo(() => {
        const primary = htmlToPlainText(affiliate.description);
        const fallback = htmlToPlainText(affiliate.contentDescription);

        if (isMeaningfulText(primary)) return primary;
        if (isMeaningfulText(fallback)) return fallback;

        return "";
    }, [affiliate.description, affiliate.contentDescription]);
    const active = !!affiliate.active;

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <Pressable
                onPress={handlePress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                android_ripple={{ color: "rgba(17,24,39,0.06)" }}
                style={styles.card}
            >
                {/* Thumb */}
                <View style={styles.thumbWrap}>
                    {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.thumb} resizeMode="cover" />
                    ) : (
                        <View style={[styles.thumb, styles.thumbPlaceholder]}>
                            <Text style={styles.thumbPlaceholderText}>AFFILIATE</Text>
                        </View>
                    )}

                    {/* Badge giống ratingBadge */}
                    <View style={styles.ratingBadge}>
                        <Text style={styles.ratingText}>{active ? "Đang chạy" : "Tạm dừng"}</Text>
                    </View>

                    {/* Type chip (góc trái) */}
                    <View style={styles.typeBadge}>
                        <Text style={styles.typeText}>{typeLabel}</Text>
                    </View>
                </View>

                {/* Body */}
                <View style={styles.body}>
                    <Text numberOfLines={2} ellipsizeMode="tail" style={styles.title}>
                        {affiliate.name}
                    </Text>

                    {/* meta row 1: subscriber + status */}
                    <View style={styles.metaRow}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.metaText}>
                            👥 {affiliate.subscriberCount ?? 0} đăng ký
                        </Text>
                        <View style={styles.dot} />
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.metaText}>
                            Trạng thái: {affiliate.status ?? "-"}
                        </Text>
                    </View>

                    {/* meta row 2: date range (reserve 1 line space) */}
                    <Text numberOfLines={1} ellipsizeMode="tail" style={styles.metaText}>
                        📅 {dateRange || " "}
                    </Text>

                    {/* desc */}
                    {/* <Text numberOfLines={2} ellipsizeMode="tail" style={styles.desc}>
                        {shortText || " "}
                    </Text> */}

                    {/* commission row giống priceRow */}
                    <View style={styles.priceRow}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.price}>
                            {commission}
                        </Text>
                    </View>
                </View>
            </Pressable>
        </Animated.View>
    );
};

export const AffiliateCard = memo(AffiliateCardBase);

const styles = StyleSheet.create({
    card: {
        borderRadius: 12,
        backgroundColor: "#FFFFFF",
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#EEF2F7",
        height: 250, // ✅ fixed height giống style bạn đưa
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
        backgroundColor: "#F3F4F6",
    },
    thumbPlaceholderText: {
        color: "#6B7280",
        fontWeight: "900",
        fontSize: 12,
        letterSpacing: 0.6,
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

    typeBadge: {
        position: "absolute",
        left: 10,
        top: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "rgba(255,255,255,0.88)",
        borderWidth: 1,
        borderColor: "rgba(238,242,247,1)",
    },
    typeText: {
        color: "#111827",
        fontSize: 11,
        fontWeight: "900",
        letterSpacing: 0.4,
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

    // giống priceRow: đẩy xuống đáy
    priceRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 10,
        marginTop: "auto",
    },

    // dùng style "price" làm hoa hồng (bold)
    price: {
        fontSize: 13,
        fontWeight: "900",
        color: "#111827",
    },
});
