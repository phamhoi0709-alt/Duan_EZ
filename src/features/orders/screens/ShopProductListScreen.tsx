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
import { getShopProducts } from "../../home/store/shopProducts.slice";
import { ShopCard } from "../../home/components/ShopCard";
import { getSessionContext } from "../../../shared/services/storage/sessionContext";

const ShopProductListScreen = () => {
    const navigation = useNavigation<any>();
    const dispatch = useAppDispatch();

    const { shopProducts, shopProductsLoading } = useAppSelector((s) => ({
        shopProducts: s.shopProducts.data?.list ?? [],
        shopProductsLoading: s.shopProducts.loading,
    }));

    const handleRefresh = React.useCallback(async () => {
        const { userId } = await getSessionContext();
        if (userId > 0) {
            dispatch(getShopProducts({ page: 1, pageSize: 50, userId }));
        }
    }, [dispatch]);

    React.useEffect(() => {
        void handleRefresh();
    }, [handleRefresh]);

    const renderProduct = React.useCallback(
        ({ item }: { item: any }) => (
            <View style={styles.cardWrap}>
                <ShopCard product={item} />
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
                        title="Cửa hàng trực tuyến"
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
                onPress={() => Linking.openURL("https://account.ezsharing.vn/shop/products")}
            >
                <Text style={styles.createText}>Quản lý sản phẩm</Text>
            </TouchableOpacity>

            <FlatList
                data={shopProducts}
                numColumns={2}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.list}
                columnWrapperStyle={styles.row}
                renderItem={renderProduct}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={24}
                windowSize={7}
                removeClippedSubviews={Platform.OS === "android"}
                refreshControl={
                    <RefreshControl refreshing={shopProductsLoading} onRefresh={handleRefresh} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Chưa có sản phẩm nào</Text>
                    </View>
                }
            />
        </View>
    );
};

export default ShopProductListScreen;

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
