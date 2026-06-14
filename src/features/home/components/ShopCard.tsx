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
import { ShopProduct } from "../types/home.types";

type Props = {
    product: ShopProduct;
    onPress?: (product: ShopProduct) => void;
};

function formatMoneyVND(value?: number | null) {
    if (value == null || value === 0) return "Miễn phí";
    try {
        return new Intl.NumberFormat("vi-VN").format(value) + "₫";
    } catch {
        return `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}₫`;
    }
}

function stripHtml(html?: string | null) {
    if (!html) return "";
    return html
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

const ShopCardBase: React.FC<Props> = ({ product, onPress }) => {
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
        onPress?.(product);
    }, [product, onPress]);

    const imageUri = useMemo(() => {
        const slug = product.slug;
        return slug ? mediaUrl(slug) : null;
    }, [product.slug]);

    const description = useMemo(() => stripHtml(product.description), [product.description]);

    const hasDiscount = product.salePrice > 0 && product.salePrice < product.price;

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
                    {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.thumb} resizeMode="cover" />
                    ) : (
                        <View style={[styles.thumb, styles.thumbPlaceholder]}>
                            <Text style={styles.thumbPlaceholderText}>SHOP</Text>
                        </View>
                    )}

                    {product.quantity > 0 ? (
                        <View style={[styles.stockBadge, styles.inStockBadge]}>
                            <Text style={styles.stockText}>Còn hàng</Text>
                        </View>
                    ) : (
                        <View style={[styles.stockBadge, styles.outOfStockBadge]}>
                            <Text style={styles.stockText}>Hết hàng</Text>
                        </View>
                    )}

                    {product.type && (
                        <View style={styles.typeBadge}>
                            <Text style={styles.typeText}>{product.type.name}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.body}>
                    <Text numberOfLines={2} ellipsizeMode="tail" style={styles.title}>
                        {product.name}
                    </Text>

                    <View style={styles.metaRow}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.metaText}>
                            Còn lại: {product.quantity}
                        </Text>
                        <View style={styles.dot} />
                        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.metaText}>
                            Đã bán: {product.soldQuantity}
                        </Text>
                    </View>

                    <View style={styles.priceRow}>
                        {hasDiscount ? (
                            <>
                                <Text style={styles.salePrice}>
                                    {formatMoneyVND(product.salePrice)}
                                </Text>
                                <Text style={styles.originalPrice}>
                                    {formatMoneyVND(product.price)}
                                </Text>
                            </>
                        ) : (
                            <Text style={styles.price}>
                                {formatMoneyVND(product.price)}
                            </Text>
                        )}
                    </View>
                </View>
            </Pressable>
        </Animated.View>
    );
};

export const ShopCard = memo(ShopCardBase);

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
        backgroundColor: "#F3F4F6",
    },
    thumbPlaceholderText: {
        color: "#6B7280",
        fontWeight: "900",
        fontSize: 12,
        letterSpacing: 0.6,
    },

    stockBadge: {
        position: "absolute",
        right: 10,
        top: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
    },
    inStockBadge: {
        backgroundColor: "rgba(34, 197, 94, 0.9)",
    },
    outOfStockBadge: {
        backgroundColor: "rgba(239, 68, 68, 0.9)",
    },
    stockText: {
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

    priceRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 10,
        marginTop: "auto",
    },
    price: {
        fontSize: 13,
        fontWeight: "900",
        color: "#111827",
    },
    salePrice: {
        fontSize: 13,
        fontWeight: "900",
        color: "#EF4444",
    },
    originalPrice: {
        fontSize: 11,
        fontWeight: "700",
        color: "#9CA3AF",
        textDecorationLine: "line-through",
    },
});
