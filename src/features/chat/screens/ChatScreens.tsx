import * as React from "react";
import { StyleSheet, View, FlatList, Text, StatusBar, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { ChatHeaderTabs } from "../../../shared/components/ui/Header/ChatHeaderTabs";
import { useChatListHeader } from "../hooks/useChatListHeader";
import { useChatScreen } from "../hooks/useChatScreen";
import ChatRoomItem from "../components/ChatRoomItem";
import { gradients } from "../../../shared/theme/gradients";
import { usePagingGuards } from "../hooks/usePagingGuards";
import { useChatSocket } from "../socket/ChatSocketProvider";
import ProfileSideSheetContainer from "../../profile/components/ProfileSideSheetContainer";

const ChatScreens = () => {
    const { title, subtitle, avatarUri } = useChatListHeader();
    const navigation = useNavigation<any>();
    const { currentUserId } = useChatSocket();
    const [profileVisible, setProfileVisible] = React.useState(false);

    const {
        tabs,
        activeTab,
        setActiveTab,
        rooms,
        refresh,
        loadMore,
        hasMore,
        loading,
        loadingMore,
        nextCursor,
    } = useChatScreen();

    const data = Array.isArray(rooms) ? rooms : [];

    const paging = usePagingGuards({
        hasMore,
        loadingMore,
        nextCursor,
        loadMore: () => {
            loadMore();
        },
        distanceToTopThreshold: 160,
        autoFillBuffer: 120,
        lockDelayMs: 450,
    });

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

    const openRoom = React.useCallback(
        (room: any) => {
            if (!room?.id) return;

            navigation.navigate("ChatPageScreens", {
                roomId: Number(room.id),
                seedRoom: {
                    id: Number(room.id),
                    name: room.name ?? "",
                    type: room.type ?? "",
                    status: Number(room.status ?? 0),
                    memberCount: Number(room.memberCount ?? 0),
                    unreadCount: Number(room.unreadCount ?? 0),
                    allowChat: Number(room.allowChat ?? 1),
                    avatarSlug: room.avatarSlug ?? null,
                    isMuted: !!room.isMuted,
                    userAdminId: Number(room.userIdAdmin ?? 0) || null,
                },
            });
        },
        [navigation]
    );

    const handleChangeTab = React.useCallback(
        async (tabKey: string) => {
            if (!tabKey || tabKey === activeTab) return;
            await setActiveTab(tabKey);
        },
        [activeTab, setActiveTab]
    );

    const handleOpenProfile = React.useCallback(() => {
        setProfileVisible(true);
    }, []);

    const handleCloseProfile = React.useCallback(() => {
        setProfileVisible(false);
    }, []);

    const EmptyState = React.useCallback(() => {
        if (loading) return null;

        return (
            <View style={styles.emptyWrap}>
                <View style={styles.emptyIcon}>
                    <Ionicons name="chatbubble-ellipses-outline" size={22} color="#6B7280" />
                </View>

                <View style={{ height: 8 }} />
                <Text style={styles.emptyTitle}>Chưa có đoạn chat</Text>
                <Text style={styles.emptyDesc}>
                    Khi có cuộc trò chuyện, chúng sẽ hiển thị ở đây.
                </Text>
            </View>
        );
    }, [loading]);

    const renderRoomItem = React.useCallback(
        ({ item }: { item: any }) => (
            <ChatRoomItem
                room={item}
                currentUserId={currentUserId}
                onPress={openRoom}
            />
        ),
        [currentUserId, openRoom]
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
                        title={title}
                        subtitle={subtitle}
                        avatarUri={avatarUri}
                        leftMode="avatar"
                        onPressLeft={handleOpenProfile}
                        useGradient={false}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                        }}
                        rightActions={[
                            {
                                icon: "search-outline",
                                onPress: () => navigation.navigate("ChatSearchScreens"),
                                accessibilityLabel: "Tìm kiếm",
                            },
                            {
                                icon: "add",
                                onPress: () => {
                                    navigation.navigate("CreateGroup");
                                },
                                accessibilityLabel: "Tạo nhóm",
                            },
                        ]}
                        bottomSlot={
                            <ChatHeaderTabs
                                items={tabs}
                                activeKey={activeTab}
                                onChange={handleChangeTab}
                            />
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.body}>
                <FlatList
                    key={`chat-list-${activeTab}`}
                    data={data}
                    extraData={activeTab}
                    keyExtractor={(item) => String((item as any).id)}
                    renderItem={renderRoomItem}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={EmptyState}
                    contentContainerStyle={[
                        styles.listContent,
                        data.length === 0 && styles.listEmptyContent,
                    ]}
                    onEndReachedThreshold={0.4}
                    onEndReached={paging.onEndReached}
                    onScroll={paging.onScrollMaybeLoadMore}
                    scrollEventThrottle={16}
                    onLayout={paging.onLayout}
                    onContentSizeChange={paging.onContentSizeChange}
                    initialNumToRender={12}
                    maxToRenderPerBatch={10}
                    updateCellsBatchingPeriod={24}
                    windowSize={7}
                    removeClippedSubviews={Platform.OS === "android"}
                    ListFooterComponent={
                        loadingMore ? (
                            <View style={styles.footerLoading}>
                                <Text style={styles.footerLoadingText}>Đang tải thêm…</Text>
                            </View>
                        ) : (
                            <View style={{ height: 8 }} />
                        )
                    }
                />
            </View>

            <ProfileSideSheetContainer
                visible={profileVisible}
                onClose={handleCloseProfile}
                fullName={title}
                subtitle={subtitle}
                avatarUri={avatarUri}
                onPressRoadmap={() => { }}
                onPressCurrentPlanDetail={() => { }}
                onPressAccountDetail={() => { }}
                onPressUpgrade={() => { }}
            />
        </View>
    );
};

export default ChatScreens;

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
        paddingTop: 4,
        paddingBottom: 16,
        backgroundColor: "#FFFFFF",
    },

    listEmptyContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 24,
        backgroundColor: "#FFFFFF",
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
});
