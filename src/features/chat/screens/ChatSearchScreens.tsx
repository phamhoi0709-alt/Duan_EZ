import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Platform,
    StatusBar,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";

import ChatRoomItem from "../components/ChatRoomItem";
import { useChatSearch } from "../hooks/useChatSearch";

function SearchBar(props: {
    value: string;
    onChangeText: (s: string) => void;
    onClear: () => void;
}) {
    return (
        <View style={styles.searchWrap}>
            <Ionicons
                name="search-outline"
                size={18}
                color="rgba(255,255,255,0.88)"
                style={{ marginRight: 8 }}
            />
            <TextInput
                value={props.value}
                onChangeText={props.onChangeText}
                placeholder="Nhập tên đoạn chat / người dùng..."
                placeholderTextColor="rgba(255,255,255,0.7)"
                style={styles.searchInput}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
            />
            {!!props.value && (
                <TouchableOpacity onPress={props.onClear} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color="rgba(255,255,255,0.85)" />
                </TouchableOpacity>
            )}
        </View>
    );
}

export default function ChatSearchScreens() {
    const navigation = useNavigation<any>();

    const {
        rooms,
        loading,
        loadingMore,
        error,
        keyword,
        setKeyword,
        type,
        toggleType,
        hasMore,
        loadMore,
        fetch,
    } = useChatSearch({ limit: 50, initialType: "all" });

    const onPressRoom = React.useCallback(
        (roomId: number) => navigation.navigate("ChatPageScreens", { roomId }),
        [navigation]
    );

    const EmptyState = React.useCallback(() => {
        if (loading) return null;

        return (
            <View style={styles.emptyWrap}>
                <View style={styles.emptyIcon}>
                    <Ionicons name="search-outline" size={22} color="#6B7280" />
                </View>

                <Text style={styles.emptyTitle}>
                    {error ? "Không tải được dữ liệu" : "Không có kết quả"}
                </Text>

                <Text style={styles.emptyDesc}>
                    {error
                        ? String(error)
                        : keyword?.trim()
                            ? "Không tìm thấy đoạn chat phù hợp."
                            : "Nhập từ khoá để tìm kiếm đoạn chat."}
                </Text>

                {!!error && (
                    <TouchableOpacity style={styles.retryBtn} onPress={() => fetch()}>
                        <Text style={styles.retryText}>Thử lại</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    }, [loading, error, keyword, fetch]);

    return (
        <View style={styles.container}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            {/* TOP */}
            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.gradientWrap}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        title="Tìm kiếm"
                        subtitle="Tìm kiếm đoạn chat"
                        avatarUri={null as any}
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        useGradient={false}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                        }}
                        rightActions={[
                            {
                                icon: type === "all" ? "layers-outline" : "person-outline",
                                accessibilityLabel: "Đổi loại",
                                onPress: toggleType,
                            },
                        ]}
                        bottomSlot={
                            <View style={{ paddingHorizontal: 12 }}>
                                <SearchBar value={keyword} onChangeText={setKeyword} onClear={() => setKeyword("")} />
                            </View>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            {/* BODY */}
            <View style={styles.body}>
                <FlatList
                    data={rooms}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                        <ChatRoomItem room={item} onPress={() => onPressRoom(item.id as any)} />
                    )}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.listContent,
                        rooms.length === 0 && styles.listEmptyContent,
                    ]}
                    ListEmptyComponent={EmptyState}
                    keyboardShouldPersistTaps="handled"
                    onEndReachedThreshold={0.4}
                    onEndReached={() => {
                        if (hasMore) loadMore();
                    }}
                />

                {(loading || loadingMore) && (
                    <View style={styles.loadingFloat}>
                        <ActivityIndicator />
                        <Text style={styles.loadingText}>
                            {loadingMore ? "Đang tải thêm..." : "Đang tìm..."}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: color.backgroud,
    },

    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    body: {
        flex: 1,
        backgroundColor: "#F3F4F6",
    },

    searchWrap: {
        height: 42,
        borderRadius: 14,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.14)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.22)",
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: "#FFFFFF",
        paddingVertical: Platform.OS === "android" ? 0 : 10,
    },
    clearBtn: { paddingLeft: 8 },

    listContent: {
        paddingBottom: 16,
        backgroundColor: "#F3F4F6",
    },
    listEmptyContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 24,
    },

    emptyWrap: { alignItems: "center" },
    emptyIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "rgba(17,24,39,0.06)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
    },
    emptyTitle: { fontSize: 16, fontWeight: "800", color: "#111827" },
    emptyDesc: {
        marginTop: 6,
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
        lineHeight: 18,
    },
    retryBtn: {
        marginTop: 12,
        paddingHorizontal: 14,
        height: 40,
        borderRadius: 12,
        backgroundColor: "#111827",
        alignItems: "center",
        justifyContent: "center",
    },
    retryText: { color: "#FFFFFF", fontWeight: "800" },

    loadingFloat: {
        position: "absolute",
        left: 12,
        right: 12,
        bottom: 12,
        backgroundColor: "rgba(255,255,255,0.95)",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    loadingText: { fontSize: 12, color: "#6B7280", fontWeight: "700" },
});