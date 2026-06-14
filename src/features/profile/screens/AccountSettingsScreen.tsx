import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    ActivityIndicator,
    Image,
    StatusBar,
    Platform,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";

import { color } from "../../../shared/theme/colors";
import { gradients } from "../../../shared/theme/gradients";
import { useAccountSettingsScreen } from "../hooks/useAccountSettingsScreen";
import type { AccountSettingsTabKey } from "../types/accountSettings.types";
import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { mediaUrl } from "../../../shared/config/media";

type Props = {
    navigation: any;
};

function HeaderTabs({
    activeTab,
    onChange,
}: {
    activeTab: AccountSettingsTabKey;
    onChange: (tab: AccountSettingsTabKey) => void;
}) {
    const items: { key: AccountSettingsTabKey; label: string }[] = [
        // { key: "profile", label: "Hồ sơ cá nhân" },
        // { key: "notification", label: "Thông báo" },
        // { key: "payment", label: "Thanh toán" },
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

function SectionCard({
    title,
    onPressEdit,
    children,
}: {
    title: string;
    onPressEdit?: () => void;
    children: React.ReactNode;
}) {
    return (
        <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{title}</Text>

                <Pressable onPress={onPressEdit} style={styles.editBtn}>
                    <Ionicons
                        name="create-outline"
                        size={18}
                        color="#4B5563"
                    />
                </Pressable>
            </View>

            <View style={styles.sectionDivider} />
            <View style={styles.sectionBody}>{children}</View>
        </View>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value || "-"}</Text>
        </View>
    );
}

function EmptyTab({
    icon,
    title,
    description,
}: {
    icon: string;
    title: string;
    description: string;
}) {
    return (
        <View style={styles.emptyWrap}>
            <View style={styles.emptyIconWrap}>
                <Ionicons name={icon as any} size={24} color="#6B7280" />
            </View>
            <Text style={styles.emptyTitle}>{title}</Text>
            <Text style={styles.emptyDesc}>{description}</Text>
        </View>
    );
}

export default function AccountSettingsScreen({ navigation }: Props) {
    const { loading, activeTab, setActiveTab, profile, profileRows } =
        useAccountSettingsScreen();

    const renderProfileTab = () => {
        return (
            <>
                <View style={styles.heroCard}>
                    <View style={styles.heroAvatar}>
                        {profile?.avatarSlug ? (
                            <Image
                                source={{
                                    uri:
                                        mediaUrl(profile.avatarSlug) ||
                                        undefined,
                                }}
                                style={styles.avatarImage}
                            />
                        ) : (
                            <Ionicons
                                name="person-outline"
                                size={32}
                                color="#6B7280"
                            />
                        )}
                    </View>

                    <View style={styles.heroMeta}>
                        <Text style={styles.heroName}>
                            {profile?.fullName || "-"}
                        </Text>

                        <Text style={styles.joinedLabel}>Gói hiện tại</Text>
                        <Text style={styles.joinedValue}>
                            {profile?.planType || "-"}
                        </Text>

                        <Text style={styles.heroSubText}>
                            Domain: {profile?.accountDomain || "-"}
                        </Text>

                        <Pressable style={styles.changeAvatarBtn}>
                            <Ionicons
                                name="create-outline"
                                size={14}
                                color="#4B5563"
                            />
                            <Text style={styles.changeAvatarText}>
                                Thay ảnh đại diện
                            </Text>
                        </Pressable>
                    </View>
                </View>

                <SectionCard title="Hồ sơ tài khoản">
                    {profileRows.account.map((item) => (
                        <InfoRow
                            key={item.label}
                            label={item.label}
                            value={item.value}
                        />
                    ))}
                </SectionCard>

                <SectionCard
                    title="Thông tin cá nhân"
                    onPressEdit={undefined}
                >
                    {profileRows.personal.map((item) => (
                        <InfoRow
                            key={item.label}
                            label={item.label}
                            value={item.value}
                        />
                    ))}
                </SectionCard>

                <SectionCard
                    title="Địa chỉ"
                    onPressEdit={undefined}
                >
                    {profileRows.address.map((item) => (
                        <InfoRow
                            key={item.label}
                            label={item.label}
                            value={item.value}
                        />
                    ))}
                </SectionCard>
            </>
        );
    };

    const renderNotificationTab = () => {
        return (
            <EmptyTab
                icon="notifications-outline"
                title="Cài đặt thông báo"
                description="Phần này bạn có thể nối sau với cấu hình bật/tắt thông báo app, email hoặc push."
            />
        );
    };

    const renderPaymentTab = () => {
        return (
            <EmptyTab
                icon="card-outline"
                title="Cài đặt thanh toán"
                description="Phần này bạn có thể nối sau với lịch sử thanh toán, gói hiện tại hoặc phương thức thanh toán."
            />
        );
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
                style={styles.gradientWrap}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        title="Cài đặt tài khoản"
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

            <SafeAreaView edges={["bottom"]} style={styles.safeArea}>
                {loading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator size="large" color="#4F46E5" />
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.content}
                    >
                        {activeTab === "profile" && renderProfileTab()}
                        {activeTab === "notification" && renderNotificationTab()}
                        {activeTab === "payment" && renderPaymentTab()}
                    </ScrollView>
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: color?.backgroud || "#F5F6FA",
    },

    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    safeArea: {
        flex: 1,
    },

    tabsWrap: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 14,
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

    heroCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
    },

    heroAvatar: {
        width: 86,
        height: 86,
        borderRadius: 43,
        backgroundColor: "#F1F3F8",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        overflow: "hidden",
    },

    avatarImage: {
        width: 86,
        height: 86,
        borderRadius: 43,
    },

    heroMeta: {
        flex: 1,
    },

    heroName: {
        fontSize: 16,
        fontWeight: "800",
        color: "#374151",
        marginBottom: 8,
    },

    joinedLabel: {
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "600",
    },

    joinedValue: {
        marginTop: 4,
        fontSize: 15,
        color: "#374151",
        fontWeight: "800",
    },

    heroSubText: {
        marginTop: 6,
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "500",
    },

    changeAvatarBtn: {
        marginTop: 12,
        minHeight: 36,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#A3A3A3",
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        alignSelf: "flex-start",
    },

    changeAvatarText: {
        fontSize: 13,
        fontWeight: "700",
        color: "#4B5563",
    },

    sectionCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D9DDF3",
        overflow: "hidden",
    },

    sectionHeader: {
        minHeight: 44,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    sectionTitle: {
        fontSize: 15,
        fontWeight: "800",
        color: "#374151",
    },

    editBtn: {
        width: 28,
        height: 28,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
    },

    sectionDivider: {
        height: 1,
        backgroundColor: "#E6EAF7",
    },

    sectionBody: {
        paddingHorizontal: 12,
        paddingVertical: 8,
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
});