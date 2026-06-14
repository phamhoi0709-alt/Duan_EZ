import React from "react";
import {
    View,
    FlatList,
    StyleSheet,
    RefreshControl,
    TouchableOpacity,
    Text,
    Linking,
    Platform,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useAppSelector, useAppDispatch } from "../../../store/hooks";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { getCommunity } from "../../home/store/community.slice";
import { CommunityCard } from "../../home/components/CommunityCard";
import { getSessionContext } from "../../../shared/services/storage/sessionContext";

const CommunityListScreen = () => {
    const navigation = useNavigation<any>();
    const dispatch = useAppDispatch();

    const { communities, communityLoading } = useAppSelector((s) => ({
        communities: s.community.data?.list ?? [],
        communityLoading: s.community.loading,
    }));

    const handleRefresh = React.useCallback(async () => {
        const { accountId } = await getSessionContext();
        if (accountId > 0) {
            dispatch(getCommunity({ accountId, page: 1, pageSize: 50 }));
        }
    }, [dispatch]);

    React.useEffect(() => {
        void handleRefresh();
    }, [handleRefresh]);

    const renderCommunity = React.useCallback(
        ({ item }: { item: any }) => (
            <View style={styles.cardWrap}>
                <CommunityCard community={item} />
            </View>
        ),
        []
    );

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={gradients.primaryVertical.colors}
                style={styles.header}
            >
                <SafeAreaView>
                    <AppHeader
                        title="Cộng đồng hệ thống"
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        rightActions={[
                            {
                                icon: "search-outline",
                                onPress: () => { },
                                accessibilityLabel: "Tìm kiếm",
                            }
                        ]}
                    />
                </SafeAreaView>
            </LinearGradient>

            <TouchableOpacity
                style={styles.createBtn}
                onPress={() => Linking.openURL("https://account.ezsharing.vn/community/communities")}
            >
                <Text style={styles.createText}>Quản lý cộng đồng</Text>
            </TouchableOpacity>

            <FlatList
                data={communities}
                numColumns={2}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.list}
                columnWrapperStyle={styles.row}
                renderItem={renderCommunity}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={24}
                windowSize={7}
                removeClippedSubviews={Platform.OS === "android"}
                refreshControl={
                    <RefreshControl refreshing={communityLoading} onRefresh={handleRefresh} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Chưa có cộng đồng nào</Text>
                    </View>
                }
            />
        </View>
    );
};

export default CommunityListScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: color.backgroud },

    header: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
    },

    list: {
        padding: 12,
    },

    row: {
        justifyContent: "space-between",
    },

    cardWrap: {
        width: "48%",
        marginBottom: 12,
    },

    createBtn: {
        margin: 12,
        padding: 14,
        borderRadius: 12,
        backgroundColor: "#4f46e5",
        alignItems: "center",
    },

    createText: {
        color: "#fff",
        fontWeight: "700",
    },

    emptyContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
    },

    emptyText: {
        color: "#6B7280",
        fontSize: 14,
    },
});
