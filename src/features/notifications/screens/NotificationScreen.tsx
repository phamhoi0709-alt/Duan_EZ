import * as React from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StatusBar,
    StyleSheet,
    Text,
    View,
    Platform,
    ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { useNotificationScreen } from "../hooks/useNotificationScreen";
import { NotificationItem } from "../components/NotificationItem";
import type {
    NotificationFilterType,
    NotificationItemModel,
} from "../types/notification.types";
import { NOTIFICATION_FILTERS } from "../utils/notification.utils";

const NotificationScreen = () => {
    const navigation = useNavigation<any>();

    const {
        notifications,
        unreadCount,
        loading,
        refreshing,
        loadingMore,
        error,
        hasMore,
        refresh,
        loadMore,
        onPressNotification,
    } = useNotificationScreen();

    const [activeFilter, setActiveFilter] =
        React.useState<NotificationFilterType>("ALL");

    const filteredNotifications = React.useMemo(() => {
        if (activeFilter === "ALL") return notifications;
        return notifications.filter((item) => item.type === activeFilter);
    }, [activeFilter, notifications]);

    const didFirstFocusRef = React.useRef(false);
    const refreshingLockRef = React.useRef(false);
    const lastRefreshAtRef = React.useRef(0);

    useFocusEffect(
        React.useCallback(() => {
            if (!didFirstFocusRef.current) {
                didFirstFocusRef.current = true;
                return;
            }

            const now = Date.now();
            if (now - lastRefreshAtRef.current < 800) return;
            lastRefreshAtRef.current = now;
            if (refreshingLockRef.current) return;

            let cancelled = false;
            let raf1 = 0;
            let raf2 = 0;

            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(async () => {
                    if (cancelled) return;

                    try {
                        refreshingLockRef.current = true;
                        await refresh();
                    } finally {
                        refreshingLockRef.current = false;
                    }
                });
            });

            return () => {
                cancelled = true;
                if (raf1) cancelAnimationFrame(raf1);
                if (raf2) cancelAnimationFrame(raf2);
            };
        }, [refresh])
    );

    const handleChangeFilter = React.useCallback(
        (value: NotificationFilterType) => {
            setActiveFilter(value);
        },
        []
    );

    const HeaderTabs = React.useMemo(() => {
        return (
            <View style={styles.headerTabsWrap}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsContent}
                >
                    {NOTIFICATION_FILTERS.map((item) => {
                        const active = activeFilter === item.value;

                        return (
                            <Pressable
                                key={item.value}
                                onPress={() => handleChangeFilter(item.value)}
                                style={styles.tabItem}
                            >
                                <Text
                                    style={[
                                        styles.tabText,
                                        active && styles.tabTextActive,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.label}
                                </Text>

                                <View
                                    style={[
                                        styles.tabIndicator,
                                        active && styles.tabIndicatorActive,
                                    ]}
                                />
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {error ? (
                    <View style={styles.errorBoxHeader}>
                        <Text style={styles.errorTextHeader}>{error}</Text>
                    </View>
                ) : null}
            </View>
        );
    }, [activeFilter, error, handleChangeFilter]);

    const EmptyState = React.useCallback(() => {
        if (loading) return null;

        return (
            <View style={styles.emptyWrap}>
                <View style={styles.emptyIcon}>
                    <Ionicons
                        name="notifications-off-outline"
                        size={22}
                        color="#6B7280"
                    />
                </View>

                <View style={{ height: 8 }} />
                <Text style={styles.emptyTitle}>Chưa có thông báo</Text>
                <Text style={styles.emptyDesc}>
                    Khi có hoạt động mới, thông báo sẽ hiển thị ở đây.
                </Text>
            </View>
        );
    }, [loading]);

    const Footer = React.useCallback(() => {
        if (!loadingMore) return <View style={{ height: 8 }} />;

        return (
            <View style={styles.footerLoading}>
                <Text style={styles.footerLoadingText}>Đang tải thêm…</Text>
            </View>
        );
    }, [loadingMore]);

    const renderItem = React.useCallback(
        ({ item }: { item: NotificationItemModel }) => {
            return (
                <NotificationItem
                    item={item}
                    onPress={onPressNotification}
                />
            );
        },
        [onPressNotification]
    );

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
                        title="Thông báo"
                        subtitle={
                            unreadCount > 0
                                ? `${unreadCount} thông báo chưa đọc`
                                : "Bạn đã đọc hết thông báo"
                        }
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        useGradient={false}
                        bottomSlot={HeaderTabs}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                            paddingBottom: 6,
                        }}
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.body}>
                <FlatList
                    data={filteredNotifications}
                    extraData={activeFilter}
                    keyExtractor={(item) => String(item.notificationId)}
                    renderItem={renderItem}
                    ListEmptyComponent={EmptyState}
                    ListFooterComponent={Footer}
                    contentContainerStyle={[
                        styles.listContent,
                        filteredNotifications.length === 0 &&
                        styles.listEmptyContent,
                    ]}
                    showsVerticalScrollIndicator={false}
                    onEndReachedThreshold={0.3}
                    onEndReached={() => {
                        if (hasMore) loadMore();
                    }}
                    initialNumToRender={12}
                    maxToRenderPerBatch={10}
                    updateCellsBatchingPeriod={24}
                    windowSize={7}
                    removeClippedSubviews={Platform.OS === "android"}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={refresh}
                        />
                    }
                />
            </View>

            {loading && !refreshing ? (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" />
                </View>
            ) : null}
        </View>
    );
};

export default NotificationScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },

    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    body: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },

    listContent: {
        paddingTop: 10,
        paddingHorizontal: 12,
        paddingBottom: 16,
        backgroundColor: "#FFFFFF",
    },

    listEmptyContent: {
        flexGrow: 1,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 24,
        justifyContent: "center",
    },

    headerTabsWrap: {
        marginTop: 8,
        marginHorizontal: -16,
    },

    tabsContent: {
        paddingHorizontal: 16,
        paddingRight: 28,
    },

    tabItem: {
        marginRight: 20,
        paddingBottom: 8,
        flexShrink: 0,
    },

    tabText: {
        fontSize: 14,
        fontWeight: "600",
        color: "rgba(255,255,255,0.72)",
    },

    tabTextActive: {
        color: "#FFFFFF",
    },

    tabIndicator: {
        marginTop: 8,
        height: 2,
        borderRadius: 999,
        backgroundColor: "transparent",
    },

    tabIndicatorActive: {
        backgroundColor: "#FFFFFF",
    },

    errorBoxHeader: {
        marginTop: 8,
        marginHorizontal: 16,
        backgroundColor: "rgba(255,255,255,0.14)",
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.18)",
    },

    errorTextHeader: {
        fontSize: 13,
        color: "#FFFFFF",
        fontWeight: "500",
    },

    emptyWrap: {
        alignItems: "center",
    },

    emptyIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "rgba(17,24,39,0.06)",
        alignItems: "center",
        justifyContent: "center",
    },

    emptyTitle: {
        marginTop: 10,
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
    },

    emptyDesc: {
        marginTop: 6,
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
        lineHeight: 18,
    },

    footerLoading: {
        paddingVertical: 12,
        alignItems: "center",
    },

    footerLoadingText: {
        color: "rgba(17,24,39,0.55)",
        fontSize: 12,
    },

    loadingOverlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(255,255,255,0.35)",
        alignItems: "center",
        justifyContent: "center",
    },
});
