import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    Pressable,
    TextInput,
    ActivityIndicator,
    FlatList,
    Image,
    Platform,
    StatusBar,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { mediaUrl } from "../../../shared/config/media";
import { useCreateGroup } from "../hooks/useCreateGroup";

type Props = {
    navigation?: any;
};

type UserRowProps = {
    id: number;
    name: string;
    avatarUri?: string | null;
    checked: boolean;
    onPress: () => void;
};

function UserRow({ name, avatarUri, checked, onPress }: UserRowProps) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.userRow, pressed && styles.pressed]}
        >
            <View style={styles.userRowLeft}>
                <View style={styles.avatar}>
                    {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
                    ) : (
                        <Ionicons name="person-outline" size={18} color="rgba(17,24,39,0.55)" />
                    )}
                </View>
                <Text style={styles.userName} numberOfLines={1}>
                    {name}
                </Text>
            </View>

            <Ionicons
                name={checked ? "checkbox" : "square-outline"}
                size={22}
                color={checked ? "#4F46E5" : "rgba(17,24,39,0.35)"}
            />
        </Pressable>
    );
}

export default function CreateGroupScreen({ navigation }: Props) {
    const vm = useCreateGroup();
    const insets = useSafeAreaInsets();

    const confirmDisabled = vm.loading || vm.pending || vm.selectedUserIds.length === 0;
    const isPrivateChat = vm.selectedUserIds.length === 1;

    const handleConfirm = async () => {
        if (isPrivateChat) {
            const createdRoom = await vm.startCreatePrivateChat(vm.selectedUserIds[0]);
            if (createdRoom) {
                navigation?.navigate?.("ChatPageScreens", {
                    roomId: createdRoom.id,
                    seedRoom: {
                        id: createdRoom.id,
                        name: createdRoom.name,
                        type: createdRoom.type,
                        status: createdRoom.status,
                        memberCount: createdRoom.memberCount,
                        unreadCount: 0,
                        allowChat: 1,
                        avatarSlug: createdRoom.avatarSlug,
                        isMuted: false,
                        userAdminId: createdRoom.userAdminId,
                    },
                });
            }
        } else {
            const createdRoom = await vm.startCreateGroup();
            if (createdRoom) {
                navigation?.navigate?.("ChatPageScreens", {
                    roomId: createdRoom.id,
                    seedRoom: {
                        id: createdRoom.id,
                        name: createdRoom.name,
                        type: createdRoom.type,
                        status: createdRoom.status,
                        memberCount: createdRoom.memberCount,
                        unreadCount: 0,
                        allowChat: 1,
                        avatarSlug: createdRoom.avatarSlug,
                        isMuted: false,
                        userAdminId: createdRoom.userAdminId,
                    },
                });
            }
        }
    };

    return (
        <View style={styles.screen}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.headerGradient}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        useGradient={false}
                        title="Tạo nhóm"
                        leftSlot={
                            <Pressable
                                onPress={() => navigation?.goBack?.()}
                                style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.9 }]}
                                accessibilityRole="button"
                                accessibilityLabel="Quay lại"
                            >
                                <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                            </Pressable>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.content}>
                <View style={styles.searchWrap}>
                    <Ionicons
                        name="search"
                        size={16}
                        color="rgba(17,24,39,0.45)"
                        style={{ marginRight: 8 }}
                    />
                    <TextInput
                        value={vm.keyword}
                        onChangeText={vm.setKeyword}
                        placeholder="Tìm người để thêm vào nhóm"
                        placeholderTextColor="rgba(17,24,39,0.35)"
                        style={styles.searchInput}
                        returnKeyType="search"
                    />
                </View>

                <View style={styles.listWrap}>
                    {vm.loading ? (
                        <View style={styles.loadingWrap}>
                            <ActivityIndicator color="#4F46E5" />
                            <Text style={styles.loadingText}>Đang tải danh sách người dùng...</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={vm.userOptions}
                            keyExtractor={(item) => String(item.id)}
                            renderItem={({ item }) => (
                                <UserRow
                                    id={Number(item.id)}
                                    name={String(item.fullName ?? "")}
                                    avatarUri={item.slug ? mediaUrl(item.slug) : null}
                                    checked={vm.selectedUserIds.includes(Number(item.id))}
                                    onPress={() => vm.toggleSelectUser(Number(item.id))}
                                />
                            )}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            onEndReachedThreshold={0.3}
                            onEndReached={() => {
                                vm.loadMore();
                            }}
                            contentContainerStyle={[
                                styles.listContent,
                                !vm.userOptions.length && styles.listContentEmpty,
                            ]}
                            ListEmptyComponent={
                                <View style={styles.emptyWrap}>
                                    <Text style={styles.emptyText}>Không có người dùng phù hợp</Text>
                                </View>
                            }
                            ListFooterComponent={
                                vm.loadingMore ? (
                                    <View style={styles.loadMoreWrap}>
                                        <ActivityIndicator size="small" color="#4F46E5" />
                                        <Text style={styles.loadMoreText}>Đang tải thêm...</Text>
                                    </View>
                                ) : (
                                    <View style={{ height: 8 }} />
                                )
                            }
                        />
                    )}
                </View>
            </View>

            <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <Pressable
                    onPress={() => navigation?.goBack?.()}
                    style={({ pressed }) => [
                        styles.ghostBtn,
                        pressed && { opacity: 0.8 },
                    ]}
                >
                    <Text style={styles.ghostBtnText}>Huỷ</Text>
                </Pressable>

                <Pressable
                    onPress={confirmDisabled ? undefined : handleConfirm}
                    style={({ pressed }) => [
                        styles.primaryBtn,
                        confirmDisabled && styles.primaryBtnDisabled,
                        pressed && !confirmDisabled && { opacity: 0.88 },
                    ]}
                >
                    {vm.pending ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Text
                            style={[
                                styles.primaryBtnText,
                                confirmDisabled && styles.primaryBtnTextDisabled,
                            ]}
                        >
                            {isPrivateChat
                                ? `Nhắn riêng (${vm.selectedUserIds.length})`
                                : `Tạo nhóm (${vm.selectedUserIds.length})`}
                        </Text>
                    )}
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#F3F4F6",
    },

    headerGradient: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    backBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    content: {
        flex: 1,
        paddingHorizontal: 16,
        paddingTop: 16,
    },

    searchWrap: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        marginBottom: 12,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: "#111827",
        paddingVertical: 0,
    },

    listWrap: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        overflow: "hidden",
    },

    listContent: {
        paddingBottom: 4,
    },
    listContentEmpty: {
        flexGrow: 1,
        justifyContent: "center",
    },

    loadingWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        paddingVertical: 60,
    },
    loadingText: {
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    emptyWrap: {
        paddingVertical: 40,
        alignItems: "center",
        justifyContent: "center",
    },
    emptyText: {
        fontSize: 14,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    loadMoreWrap: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 12,
    },
    loadMoreText: {
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    userRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "rgba(17,24,39,0.08)",
    },
    userRowLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        minWidth: 0,
        gap: 10,
    },
    avatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "#EDE9FE",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    avatarImg: {
        width: "100%",
        height: "100%",
    },
    userName: {
        flex: 1,
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
    },

    pressed: Platform.select({
        ios: { opacity: 0.86 },
        android: { opacity: 0.95 },
        default: { opacity: 0.9 },
    }),

    bottomBar: {
        flexDirection: "row",
        gap: 10,
        paddingHorizontal: 16,
        paddingTop: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "rgba(17,24,39,0.08)",
        backgroundColor: "#FFFFFF",
    },
    ghostBtn: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    ghostBtnText: {
        color: "#334155",
        fontWeight: "800",
        fontSize: 14,
    },
    primaryBtn: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
    },
    primaryBtnDisabled: {
        backgroundColor: "#C7D2FE",
    },
    primaryBtnText: {
        color: "#FFFFFF",
        fontWeight: "800",
        fontSize: 14,
    },
    primaryBtnTextDisabled: {
        color: "#EEF2FF",
    },
});
