import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    StatusBar,
    Platform,
    Pressable,
    FlatList,
    ActivityIndicator,
    RefreshControl,
    Image,
    Linking,
    Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { mediaUrl } from "../../../shared/config/media";
import {
    formatDateTime,
    formatMoney,
    useMyOrdersScreen,
} from "../hooks/useMyOrdersScreen";
import type {
    AppointmentOrderItem,
    CourseOrderItem,
    OrderTabKey,
    ProductOrderItem,
} from "../types/myOrders.types";

type Props = {
    navigation: any;
};

function HeaderTabs({
    activeTab,
    onChange,
}: {
    activeTab: OrderTabKey;
    onChange: (tab: OrderTabKey) => void;
}) {
    const items: { key: OrderTabKey; label: string }[] = [
        { key: "course", label: "Khóa học" },
        { key: "appointment", label: "Đặt lịch" },
        { key: "product", label: "Sản phẩm" },
    ];

    return (
        <View style={styles.tabsWrap}>
            {items.map((item) => {
                const active = item.key === activeTab;

                return (
                    <Pressable
                        key={item.key}
                        onPress={() => onChange(item.key)}
                        style={styles.tabBtn}
                    >
                        <Text
                            style={[
                                styles.tabText,
                                active && styles.tabTextActive,
                            ]}
                        >
                            {item.label}
                        </Text>
                        <View
                            style={[
                                styles.tabLine,
                                active && styles.tabLineActive,
                            ]}
                        />
                    </Pressable>
                );
            })}
        </View>
    );
}

function CoverImage({
    uri,
    icon = "image-outline",
}: {
    uri?: string | null;
    icon?: string;
}) {
    const src = mediaUrl(uri || undefined);

    return (
        <View style={styles.coverWrap}>
            {src ? (
                <Image source={{ uri: src }} style={styles.coverImage} />
            ) : (
                <Ionicons name={icon as any} size={24} color="#9CA3AF" />
            )}
        </View>
    );
}

function CourseOrderCard({ item }: { item: CourseOrderItem }) {
    const openCourse = React.useCallback(async () => {
        if (!item.courseId) {
            Alert.alert("Thông báo", "Không tìm thấy khóa học cho đơn hàng này.");
            return;
        }

        const url = `https://account.ezsharing.vn/academy/course?courseId=${item.courseId}`;
        await Linking.openURL(url);
    }, [item.courseId]);

    return (
        <Pressable
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            onPress={openCourse}
        >
            <View style={styles.cardRow}>
                <CoverImage uri={item.courseCoverFile} icon="school-outline" />

                <View style={styles.cardMeta}>
                    <Text style={styles.cardTitle}>{item.courseTitle || "-"}</Text>
                    <Text style={styles.cardSub}>Tác giả: {item.authorName || "-"}</Text>
                    <Text style={styles.cardSub}>
                        Người mua: {item.user?.fullName || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Thời gian: {formatDateTime(item.orderTime)}
                    </Text>
                    <Text style={styles.cardPrice}>
                        {formatMoney(item.coursePrice)}
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}

function AppointmentOrderCard({ item }: { item: AppointmentOrderItem }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardRow}>
                <CoverImage uri={item.appointmentImage} icon="calendar-outline" />

                <View style={styles.cardMeta}>
                    <Text style={styles.cardTitle}>
                        {item.appointmentTitle || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Tác giả: {item.authorName || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Thời gian: {formatDateTime(item.createdTime)}
                    </Text>
                    <Text style={styles.cardSub}>Giá gốc: {formatMoney(item.price)}</Text>
                    <Text style={styles.cardPrice}>
                        Thanh toán: {formatMoney(item.totalPrice)}
                    </Text>
                </View>

            </View>
        </View>
    );
}

function ProductOrderCard({ item }: { item: ProductOrderItem }) {
    const firstItem = item.items?.[0];
    const attributes =
        firstItem?.attributes?.map((a) => `${a.name}: ${a.value}`).join(" • ") || "-";

    return (
        <View style={styles.card}>
            <View style={styles.cardRow}>
                <CoverImage uri={firstItem?.slug} icon="cube-outline" />

                <View style={styles.cardMeta}>
                    <Text style={styles.cardTitle}>
                        {firstItem?.productName || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Khách hàng: {item.customerName || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Thanh toán: {item.paymentMethod || "-"}
                    </Text>
                    <Text style={styles.cardSub}>
                        Thuộc tính: {attributes}
                    </Text>
                    <Text style={styles.cardSub}>
                        Thời gian: {formatDateTime(item.createdTime)}
                    </Text>
                    <Text style={styles.cardPrice}>
                        Tổng: {formatMoney(item.total)}
                    </Text>
                </View>

            </View>
        </View>
    );
}

function EmptyState({ activeTab }: { activeTab: OrderTabKey }) {
    const text =
        activeTab === "course"
            ? "Chưa có đơn khóa học"
            : activeTab === "appointment"
                ? "Chưa có đơn đặt lịch"
                : "Chưa có đơn sản phẩm";

    return (
        <View style={styles.emptyWrap}>
            <View style={styles.emptyIconWrap}>
                <Ionicons name="receipt-outline" size={24} color="#6B7280" />
            </View>
            <Text style={styles.emptyTitle}>{text}</Text>
            <Text style={styles.emptyDesc}>
                Khi có đơn hàng phát sinh, danh sách sẽ hiển thị ở đây.
            </Text>
        </View>
    );
}

export default function MyOrdersScreen({ navigation }: Props) {
    const {
        activeTab,
        setActiveTab,
        currentState,
        refresh,
        loadMore,
    } = useMyOrdersScreen();

    const renderItem = React.useCallback(({ item }: any) => {
        if (activeTab === "course") {
            return <CourseOrderCard item={item as CourseOrderItem} />;
        }

        if (activeTab === "appointment") {
            return <AppointmentOrderCard item={item as AppointmentOrderItem} />;
        }

        return <ProductOrderCard item={item as ProductOrderItem} />;
    }, [activeTab]);

    return (
        <View style={styles.container}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.gradientWrap}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        title="Đơn hàng"
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        useGradient={false}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                            paddingBottom: 6,
                        }}
                        bottomSlot={
                            <HeaderTabs
                                activeTab={activeTab}
                                onChange={setActiveTab}
                            />
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.body}>
                {currentState.loading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator size="large" color="#4F46E5" />
                    </View>
                ) : (
                    <FlatList
                        data={currentState.items}
                        keyExtractor={(item: any) => String(item.orderId ?? item.id)}
                        renderItem={renderItem}
                        ListEmptyComponent={<EmptyState activeTab={activeTab} />}
                        ListFooterComponent={
                            currentState.loadingMore ? (
                                <View style={styles.footerLoading}>
                                    <ActivityIndicator size="small" color="#4F46E5" />
                                </View>
                            ) : (
                                <View style={{ height: 8 }} />
                            )
                        }
                        contentContainerStyle={[
                            styles.content,
                            currentState.items.length === 0 && styles.emptyContent,
                        ]}
                        showsVerticalScrollIndicator={false}
                        onEndReachedThreshold={0.25}
                        onEndReached={() => {
                            loadMore();
                        }}
                        initialNumToRender={8}
                        maxToRenderPerBatch={8}
                        updateCellsBatchingPeriod={24}
                        windowSize={7}
                        removeClippedSubviews={Platform.OS === "android"}
                        refreshControl={
                            <RefreshControl
                                refreshing={currentState.refreshing}
                                onRefresh={refresh}
                            />
                        }
                    />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: color?.backgroud || "#F5F6FA",
    },

    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    body: {
        flex: 1,
        backgroundColor: "#F5F6FA",
    },

    tabsWrap: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 18,
        paddingTop: 2,
    },

    tabBtn: {
        paddingBottom: 2,
    },

    tabText: {
        fontSize: 13,
        fontWeight: "500",
        color: "rgba(255,255,255,0.75)",
    },

    tabTextActive: {
        color: "#FFFFFF",
        fontWeight: "700",
    },

    tabLine: {
        marginTop: 6,
        height: 2,
        borderRadius: 999,
        backgroundColor: "transparent",
    },
    footerLoading: {
        paddingVertical: 14,
        alignItems: "center",
        justifyContent: "center",
    },

    tabLineActive: {
        backgroundColor: "#FFFFFF",
    },

    loadingWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },

    content: {
        padding: 12,
        paddingBottom: 28,
        gap: 12,
    },

    emptyContent: {
        flexGrow: 1,
        justifyContent: "center",
    },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        padding: 12,
        marginBottom: 12,
    },

    cardRow: {
        flexDirection: "row",
        alignItems: "flex-start",
    },

    coverWrap: {
        width: 76,
        height: 76,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        marginRight: 12,
    },

    coverImage: {
        width: "100%",
        height: "100%",
    },

    cardMeta: {
        flex: 1,
        paddingRight: 10,
    },

    cardTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#374151",
    },

    cardSub: {
        marginTop: 4,
        fontSize: 12,
        color: "#6B7280",
        fontWeight: "500",
        lineHeight: 18,
    },

    cardPrice: {
        marginTop: 6,
        fontSize: 14,
        color: "#111827",
        fontWeight: "800",
    },

    emptyWrap: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        paddingVertical: 36,
        paddingHorizontal: 16,
        alignItems: "center",
    },

    emptyIconWrap: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 12,
    },

    emptyTitle: {
        fontSize: 16,
        fontWeight: "800",
        color: "#374151",
    },

    emptyDesc: {
        marginTop: 8,
        textAlign: "center",
        color: "#6B7280",
        fontSize: 13,
        lineHeight: 20,
    },

    loadMoreBtn: {
        minHeight: 42,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: "#A3A3A3",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
    },

    loadMoreBtnDisabled: {
        opacity: 0.6,
    },

    loadMoreText: {
        fontSize: 14,
        fontWeight: "800",
        color: "#4B5563",
    },

    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.985 }],
    },
});
