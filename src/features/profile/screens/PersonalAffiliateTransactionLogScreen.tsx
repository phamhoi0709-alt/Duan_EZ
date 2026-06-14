import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    StatusBar,
    Platform,
    Pressable,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import {
    usePersonalAffiliateTransactionLog,
    formatMoney,
    formatDateTime,
    getPaymentStatusText,
} from "../hooks/usePersonalAffiliateTransactionLog";

type Props = {
    navigation: any;
};

function InfoRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value}</Text>
        </View>
    );
}

function TransactionCard({
    item,
}: {
    item: {
        transactionLogId: number;
        studentName?: string | null;
        studentEmail?: string | null;
        studentPhone?: string | null;
        amount?: number | null;
        paymentStatus?: number | null;
        paymentTime?: string | null;
        bankAccountName?: string | null;
        bankAccountNumber?: string | null;
        bankName?: string | null;
        identification?: string | null;
        taxCode?: string | null;
    };
}) {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardTitle}>
                        {item.studentName || "Khách hàng"}
                    </Text>
                    <Text style={styles.cardSubId}>
                        Mã giao dịch: #{item.transactionLogId}
                    </Text>
                </View>

                <View style={styles.statusChip}>
                    <Text style={styles.statusChipText}>
                        {getPaymentStatusText(item.paymentStatus)}
                    </Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.cardBody}>
                <InfoRow
                    label="Số tiền"
                    value={formatMoney(item.amount)}
                />
                <InfoRow
                    label="Thời gian thanh toán"
                    value={formatDateTime(item.paymentTime)}
                />
                <InfoRow
                    label="Email học viên"
                    value={item.studentEmail || "-"}
                />
                <InfoRow
                    label="Số điện thoại"
                    value={item.studentPhone || "-"}
                />
                <InfoRow
                    label="Chủ tài khoản"
                    value={item.bankAccountName || "-"}
                />
                <InfoRow
                    label="Số tài khoản"
                    value={item.bankAccountNumber || "-"}
                />
                <InfoRow
                    label="Ngân hàng"
                    value={item.bankName || "-"}
                />
                <InfoRow
                    label="CCCD/CMND"
                    value={item.identification || "-"}
                />
                <InfoRow
                    label="Mã số thuế"
                    value={item.taxCode || "-"}
                />
            </View>
        </View>
    );
}

export default function PersonalAffiliateTransactionLogScreen({
    navigation,
}: Props) {
    const {
        items,
        totalCount,
        loading,
        refreshing,
        loadingMore,
        handleRefresh,
        handleLoadMore,
    } = usePersonalAffiliateTransactionLog();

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
                        title="Lịch sử giao dịch affiliate"
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        useGradient={false}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                            paddingBottom: 10,
                        }}
                    />
                </SafeAreaView>
            </LinearGradient>

            <SafeAreaView edges={["bottom"]} style={styles.bodySafe}>
                {loading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator size="large" color="#4F46E5" />
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.content}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                            />
                        }
                    >
                        <View style={styles.summaryCard}>
                            <View style={styles.summaryIcon}>
                                <Ionicons
                                    name="wallet-outline"
                                    size={20}
                                    color="#4F46E5"
                                />
                            </View>

                            <View style={styles.summaryMeta}>
                                <Text style={styles.summaryTitle}>
                                    Affiliate cá nhân
                                </Text>
                                <Text style={styles.summaryDesc}>
                                    Tổng số giao dịch: {totalCount}
                                </Text>
                            </View>
                        </View>

                        {items.length === 0 ? (
                            <View style={styles.emptyWrap}>
                                <View style={styles.emptyIconWrap}>
                                    <Ionicons
                                        name="receipt-outline"
                                        size={24}
                                        color="#6B7280"
                                    />
                                </View>
                                <Text style={styles.emptyTitle}>
                                    Chưa có giao dịch affiliate
                                </Text>
                                <Text style={styles.emptyDesc}>
                                    Khi có giao dịch phát sinh, danh sách sẽ hiển thị tại đây.
                                </Text>
                            </View>
                        ) : (
                            <>
                                {items.map((item) => (
                                    <TransactionCard
                                        key={item.transactionLogId}
                                        item={item}
                                    />
                                ))}

                                <Pressable
                                    onPress={handleLoadMore}
                                    disabled={loadingMore || items.length >= totalCount}
                                    style={({ pressed }) => [
                                        styles.loadMoreBtn,
                                        (loadingMore || items.length >= totalCount) &&
                                        styles.loadMoreBtnDisabled,
                                        pressed &&
                                        !loadingMore &&
                                        items.length < totalCount &&
                                        styles.pressed,
                                    ]}
                                >
                                    <Text style={styles.loadMoreText}>
                                        {loadingMore
                                            ? "Đang tải..."
                                            : items.length >= totalCount
                                                ? "Đã tải hết"
                                                : "Tải thêm"}
                                    </Text>
                                </Pressable>
                            </>
                        )}
                    </ScrollView>
                )}
            </SafeAreaView>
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

    bodySafe: {
        flex: 1,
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

    summaryCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
    },

    summaryIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    summaryMeta: {
        flex: 1,
    },

    summaryTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#374151",
    },

    summaryDesc: {
        marginTop: 4,
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "500",
    },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        overflow: "hidden",
    },

    cardHeader: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },

    cardHeaderLeft: {
        flex: 1,
    },

    cardTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#374151",
    },

    cardSubId: {
        marginTop: 4,
        fontSize: 12,
        color: "#6B7280",
        fontWeight: "500",
    },

    statusChip: {
        minHeight: 28,
        borderRadius: 999,
        paddingHorizontal: 12,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
    },

    statusChipText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#4F46E5",
    },

    divider: {
        height: 1,
        backgroundColor: "#E6EAF7",
    },

    cardBody: {
        paddingHorizontal: 12,
        paddingVertical: 10,
    },

    infoRow: {
        minHeight: 34,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    infoLabel: {
        flex: 1,
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "500",
        paddingRight: 10,
    },

    infoValue: {
        flex: 1,
        fontSize: 13,
        color: "#374151",
        fontWeight: "700",
        textAlign: "right",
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