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
import { getPublicAffiliate } from "../../home/store/affiliate.slice";
import { AffiliateCard } from "../../home/components/AffiliateCard";
import { getSessionContext } from "../../../shared/services/storage/sessionContext";

const AffiliateListScreen = () => {
    const navigation = useNavigation<any>();
    const dispatch = useAppDispatch();

    const { affiliates, affiliateLoading } = useAppSelector((s) => ({
        affiliates: s.affiliate.data?.list ?? [],
        affiliateLoading: s.affiliate.loading,
    }));

    const handleRefresh = React.useCallback(async () => {
        const { userId } = await getSessionContext();
        if (userId <= 0) return;

        dispatch(
            getPublicAffiliate({
                page: 1,
                pageSize: 50,
                orderBy: "created_time",
                orderDir: "desc",
                filterCriterias: [
                    { criteria: "campaign.user_id", value: userId, type: 2, method: 2 },
                    { criteria: "campaign.status", value: 1, type: 2, method: 2 },
                ],
            })
        );
    }, [dispatch]);

    React.useEffect(() => {
        void handleRefresh();
    }, [handleRefresh]);

    const renderAffiliate = React.useCallback(
        ({ item }: { item: any }) => (
            <View style={styles.cardWrap}>
                <AffiliateCard affiliate={item} />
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
                        title="Chiến dịch Affiliate"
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
                onPress={() => Linking.openURL("https://account.ezsharing.vn/affiliate/campaigns")}
            >
                <Text style={styles.createText}>Quản lý chiến dịch</Text>
            </TouchableOpacity>

            <FlatList
                data={affiliates}
                numColumns={2}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.list}
                columnWrapperStyle={styles.row}
                renderItem={renderAffiliate}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={24}
                windowSize={7}
                removeClippedSubviews={Platform.OS === "android"}
                refreshControl={
                    <RefreshControl refreshing={affiliateLoading} onRefresh={handleRefresh} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Chưa có chiến dịch nào</Text>
                    </View>
                }
            />
        </View>
    );
};

export default AffiliateListScreen;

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
