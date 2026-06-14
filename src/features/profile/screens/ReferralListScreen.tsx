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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import {
    useReferralListScreen,
    formatMoney,
    formatDateTime,
} from "../hooks/useReferralListScreen";

type Props = {
    navigation: any;
};

function SocialButton({
    icon,
    bg,
    onPress,
}: {
    icon: string;
    bg: string;
    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.socialBtn,
                { backgroundColor: bg },
                pressed && styles.pressed,
            ]}
        >
            <Ionicons name={icon as any} size={16} color="#FFFFFF" />
        </Pressable>
    );
}

function OutlineButton({
    title,
    onPress,
    disabled,
}: {
    title: string;
    onPress?: () => void;
    disabled?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={({ pressed }) => [
                styles.outlineBtn,
                disabled && styles.disabledBtn,
                pressed && !disabled && styles.pressed,
            ]}
        >
            <Text style={styles.outlineBtnText}>{title}</Text>
        </Pressable>
    );
}

function Card({ children }: { children: React.ReactNode }) {
    return <View style={styles.card}>{children}</View>;
}

export default function ReferralListScreen({ navigation }: Props) {
    const {
        referralCode,
        referralLink,
        totalRevenue,
        totalCount,
        members,
        loading,
        loadingMore,
        handleRefresh,
        handleLoadMore,
        handleCopyLink,
        handleCopyCode,
        handleShareFacebook,
        handleShareTwitter,
        handleShareWhatsapp,
    } = useReferralListScreen();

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
                        title="Danh sách giới thiệu"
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
                    >
                        <LinearGradient
                            colors={["#8D4DF3", "#0120D4"]}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            style={styles.heroCard}
                        >
                            <View style={styles.heroTop}>
                                <View style={styles.heroLeft}>
                                    <Text style={styles.heroTitle}>
                                        Mời bạn bè, nhận ưu đãi
                                    </Text>
                                    <Text style={styles.heroSub}>
                                        Chia sẻ liên kết của bạn để nhận ưu đãi từ hệ thống
                                    </Text>
                                </View>

                                <View style={styles.giftWrap}>
                                    <Ionicons
                                        name="gift-outline"
                                        size={18}
                                        color="#FFFFFF"
                                    />
                                </View>
                            </View>

                            <View style={styles.linkBox}>
                                <Text numberOfLines={1} style={styles.linkText}>
                                    {referralLink || "Chưa có link giới thiệu"}
                                </Text>

                                <Pressable
                                    onPress={handleCopyLink}
                                    style={({ pressed }) => [
                                        styles.copyMiniBtn,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Text style={styles.copyMiniBtnText}>
                                        Sao chép
                                    </Text>
                                </Pressable>
                            </View>
                        </LinearGradient>

                        <Card>
                            <View style={styles.cardHeaderRow}>
                                <Text style={styles.cardTitle}>
                                    Mã giới thiệu của tôi
                                </Text>
                                <Text style={styles.codeText}>
                                    {referralCode || "-"}
                                </Text>
                            </View>

                            <View style={styles.cardDivider} />

                            <View style={styles.actionRow}>
                                <View style={styles.socialRow}>
                                    <SocialButton
                                        icon="logo-facebook"
                                        bg="#3B5998"
                                        onPress={handleShareFacebook}
                                    />
                                    <SocialButton
                                        icon="logo-twitter"
                                        bg="#55ACEE"
                                        onPress={handleShareTwitter}
                                    />
                                    <SocialButton
                                        icon="logo-whatsapp"
                                        bg="#60C66B"
                                        onPress={handleShareWhatsapp}
                                    />
                                </View>

                                <OutlineButton
                                    title="Copy link"
                                    onPress={handleCopyCode}
                                />
                            </View>
                        </Card>

                        <Card>
                            <View style={styles.blockHeader}>
                                <Text style={styles.cardTitle}>
                                    Người dùng đã giới thiệu
                                </Text>
                                <Text style={styles.summaryText}>
                                    Tổng doanh số nền tảng:{" "}
                                    <Text style={styles.summaryValue}>
                                        {formatMoney(totalRevenue)}
                                    </Text>
                                </Text>
                                <Text style={styles.summaryText}>
                                    Tổng cộng:{" "}
                                    <Text style={styles.summaryValue}>
                                        {totalCount} thành viên
                                    </Text>
                                </Text>
                            </View>

                            <View style={styles.cardDivider} />

                            {members.length === 0 ? (
                                <View style={styles.emptyMembersWrap}>
                                    <Text style={styles.emptyMembersText}>
                                        Chưa có người dùng nào được giới thiệu.
                                    </Text>
                                </View>
                            ) : (
                                members.map((item) => (
                                    <View
                                        key={item.userId}
                                        style={styles.referralItem}
                                    >
                                        <Text style={styles.referralName}>
                                            {item.userName || "-"}
                                        </Text>

                                        <Text style={styles.referralMeta}>
                                            Email: {item.userEmail || "-"}
                                        </Text>

                                        <Text style={styles.referralMeta}>
                                            Số điện thoại: {item.userPhone || "-"}
                                        </Text>

                                        <Text style={styles.referralMeta}>
                                            Ngày tham gia:{" "}
                                            {formatDateTime(item.createdTime)}
                                        </Text>
                                    </View>
                                ))
                            )}

                            <View style={styles.actionRow}>
                                <View style={styles.socialRow}>
                                    <SocialButton
                                        icon="logo-facebook"
                                        bg="#3B5998"
                                        onPress={handleShareFacebook}
                                    />
                                    <SocialButton
                                        icon="logo-twitter"
                                        bg="#55ACEE"
                                        onPress={handleShareTwitter}
                                    />
                                    <SocialButton
                                        icon="logo-whatsapp"
                                        bg="#60C66B"
                                        onPress={handleShareWhatsapp}
                                    />
                                </View>

                                <OutlineButton
                                    title={
                                        loadingMore
                                            ? "Đang tải..."
                                            : members.length < totalCount
                                                ? "Tải thêm"
                                                : "Làm mới"
                                    }
                                    onPress={
                                        members.length < totalCount
                                            ? handleLoadMore
                                            : handleRefresh
                                    }
                                    disabled={loadingMore}
                                />
                            </View>
                        </Card>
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

    heroCard: {
        borderRadius: 12,
        padding: 12,
        overflow: "hidden",
    },

    heroTop: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 12,
    },

    heroLeft: {
        flex: 1,
        paddingRight: 12,
    },

    heroTitle: {
        fontSize: 16,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    heroSub: {
        marginTop: 4,
        fontSize: 11,
        lineHeight: 16,
        color: "rgba(255,255,255,0.82)",
    },

    giftWrap: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "rgba(255,255,255,0.14)",
        alignItems: "center",
        justifyContent: "center",
    },

    linkBox: {
        minHeight: 42,
        borderRadius: 10,
        backgroundColor: "rgba(255,255,255,0.14)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.18)",
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
    },

    linkText: {
        flex: 1,
        fontSize: 11,
        color: "#FFFFFF",
        fontWeight: "500",
        marginRight: 8,
    },

    copyMiniBtn: {
        minWidth: 72,
        height: 28,
        borderRadius: 8,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 10,
    },

    copyMiniBtnText: {
        fontSize: 11,
        fontWeight: "800",
        color: "#4F46E5",
    },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        overflow: "hidden",
    },

    cardHeaderRow: {
        minHeight: 48,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    cardTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: "#374151",
    },

    codeText: {
        fontSize: 16,
        fontWeight: "800",
        color: "#355CFF",
    },

    blockHeader: {
        paddingHorizontal: 12,
        paddingTop: 12,
        paddingBottom: 10,
    },

    summaryText: {
        marginTop: 4,
        fontSize: 14,
        color: "#6B7280",
        fontWeight: "500",
    },

    summaryValue: {
        color: "#355CFF",
        fontWeight: "800",
    },

    emptyMembersWrap: {
        paddingHorizontal: 12,
        paddingVertical: 16,
    },

    emptyMembersText: {
        fontSize: 13,
        color: "#6B7280",
    },

    referralItem: {
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 8,
        borderTopWidth: 1,
        borderTopColor: "#EEF2FF",
    },

    referralName: {
        fontSize: 14,
        fontWeight: "700",
        color: "#374151",
        marginBottom: 4,
    },

    referralMeta: {
        fontSize: 13,
        color: "#6B7280",
        lineHeight: 18,
    },

    cardDivider: {
        height: 1,
        backgroundColor: "#E6EAF7",
    },

    actionRow: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },

    socialRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    socialBtn: {
        width: 30,
        height: 30,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
    },

    outlineBtn: {
        minWidth: 112,
        height: 38,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: "#A3A3A3",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16,
        backgroundColor: "#FFFFFF",
    },

    outlineBtnText: {
        fontSize: 14,
        fontWeight: "800",
        color: "#4B5563",
    },

    disabledBtn: {
        opacity: 0.6,
    },

    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.985 }],
    },
});