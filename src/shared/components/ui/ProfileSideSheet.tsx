import * as React from "react";
import {
    Modal,
    View,
    Text,
    StyleSheet,
    Pressable,
    Dimensions,
    Image,
    ScrollView,
    TouchableWithoutFeedback,
    ActivityIndicator,
    StatusBar,
} from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { mediaUrl } from "../../config/media";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SHEET_WIDTH = Math.min(SCREEN_WIDTH * 0.86, 360);

export type ProfileShortcutItem = {
    key: string;
    label: string;
    icon: string;
    onPress?: () => void;
};

export type ProfileSheetPlanInfo = {
    planType?: string | null;
    planCycle?: number | null;
    startTime?: string | null;
    endTime?: string | null;
    autoRenew?: number | boolean | null;
};

export type ProfileSheetAccountInfo = {
    totalBioLink?: number | null;
    totalCourse?: number | null;
    totalStudent?: number | null;
    totalAffiliateCampaign?: number | null;
    totalEmailCampaign?: number | null;
    totalAutoMail?: number | null;
    emailRemain?: number | null;
};

type Props = {
    visible: boolean;
    onClose: () => void;

    fullName?: string;
    subtitle?: string;
    avatarUri?: string | null;

    loadingOverview?: boolean;
    loggingOut?: boolean;

    currentPlanInfo?: ProfileSheetPlanInfo | null;
    accountDetailInfo?: ProfileSheetAccountInfo | null;

    shortcutItems?: ProfileShortcutItem[];

    onPressRoadmap?: () => void;
    onPressCurrentPlanDetail?: () => void;
    onPressAccountDetail?: () => void;
    onPressInvite?: () => void;
    onPressUpgrade?: () => void;
    onPressLogout?: () => void;
};

function ShortcutButton({
    icon,
    label,
    onPress,
}: {
    icon: string;
    label: string;
    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.shortcutItem, pressed && styles.pressed]}
        >
            <View style={styles.shortcutIconWrap}>
                <Ionicons name={icon as any} size={18} color="#4B5563" />
            </View>
            <Text style={styles.shortcutText} numberOfLines={2}>
                {label}
            </Text>
        </Pressable>
    );
}

function InfoRow({
    label,
    value,
    valueStyle,
    rightNode,
}: {
    label: string;
    value?: string;
    valueStyle?: any;
    rightNode?: React.ReactNode;
}) {
    return (
        <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>{label}</Text>
            {rightNode ? (
                rightNode
            ) : (
                <Text numberOfLines={1} style={[styles.infoValue, valueStyle]}>
                    {value || "-"}
                </Text>
            )}
        </View>
    );
}

function SectionCard({
    title,
    children,
    rightArrow,
    onPress,
}: {
    title: string;
    children?: React.ReactNode;
    rightArrow?: boolean;
    onPress?: () => void;
}) {
    const Wrapper = onPress ? Pressable : View;

    return (
        <Wrapper
            onPress={onPress}
            style={({ pressed }: any) => [
                styles.sectionCard,
                pressed && onPress ? styles.pressed : null,
            ]}
        >
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{title}</Text>
                {rightArrow ? (
                    <Ionicons name="chevron-forward" size={18} color="#6B7280" />
                ) : null}
            </View>
            {children}
        </Wrapper>
    );
}

export default function ProfileSideSheet({
    visible,
    onClose,
    fullName = "Nguyễn Văn A",
    subtitle = "Ezsharing",
    avatarUri,
    loadingOverview = false,
    loggingOut = false,
    currentPlanInfo,
    accountDetailInfo,
    shortcutItems,
    onPressRoadmap,
    onPressCurrentPlanDetail,
    onPressAccountDetail,
    onPressInvite,
    onPressUpgrade,
    onPressLogout,
}: Props) {
    const insets = useSafeAreaInsets();

    const shortcuts: ProfileShortcutItem[] =
        shortcutItems ??
        [
            { key: "setting", label: "Cài đặt tài khoản", icon: "settings-outline" },
            { key: "personal", label: "Affiliate cá nhân", icon: "person-outline" },
            { key: "partner", label: "Affiliate đối tác", icon: "people-outline" },
            { key: "orders", label: "Đơn hàng của tôi", icon: "bag-outline" },
        ];

    const planCycleText =
        currentPlanInfo?.planCycle != null ? `${currentPlanInfo.planCycle} tháng` : "-";

    const accountRows = [
        `${accountDetailInfo?.totalBioLink ?? 0} bio link`,
        `${accountDetailInfo?.totalCourse ?? 0} khóa học`,
        `${accountDetailInfo?.totalStudent ?? 0} học viên`,
        `${accountDetailInfo?.totalAffiliateCampaign ?? 0} chiến dịch affiliate`,
        `${accountDetailInfo?.totalEmailCampaign ?? 0} chiến dịch email`,
        `${accountDetailInfo?.totalAutoMail ?? 0} mail tự động`,
        `${accountDetailInfo?.emailRemain ?? 0} email còn lại`,
    ];

    return (
        <Modal
            transparent
            visible={visible}
            animationType="none"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle="light-content"
            />

            <View style={styles.modalRoot}>
                <TouchableWithoutFeedback onPress={onClose}>
                    <View style={styles.overlay} />
                </TouchableWithoutFeedback>

                <View style={[styles.sheetWrap, { width: SHEET_WIDTH }]}>
                    <SafeAreaView edges={["left", "bottom"]} style={styles.safeArea}>
                        <ScrollView
                            bounces={false}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.scrollContent}
                        >
                            <View style={styles.heroWrap}>
                                <LinearGradient
                                    colors={["#8D4DF3", "#0120D4"]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={[
                                        styles.heroGradient,
                                        { paddingTop: Math.max(insets.top, 12) },
                                    ]}
                                >
                                    <View style={styles.heroTopBar}>
                                        <View style={styles.heroTitleWrap} />
                                        {/* <Pressable
                                            onPress={onClose}
                                            style={({ pressed }) => [
                                                styles.heroCloseBtn,
                                                pressed && styles.pressed,
                                            ]}
                                        >
                                            <Ionicons
                                                name="close-outline"
                                                size={18}
                                                color="#374151"
                                            />
                                        </Pressable> */}
                                    </View>
                                </LinearGradient>

                                <View style={styles.profileCard}>
                                    <View style={styles.avatarOuter}>
                                        {avatarUri ? (
                                            <Image
                                                source={{ uri: mediaUrl(avatarUri) || undefined }}
                                                style={styles.avatarImg}
                                            />
                                        ) : (
                                            <Ionicons
                                                name="person-outline"
                                                size={34}
                                                color="#4B5563"
                                            />
                                        )}
                                    </View>

                                    <Text style={styles.fullName}>{fullName}</Text>
                                    <Text style={styles.subTitle}>{subtitle}</Text>

                                    <View style={styles.shortcutsRow}>
                                        {shortcuts.map((item) => (
                                            <ShortcutButton
                                                key={item.key}
                                                icon={item.icon}
                                                label={item.label}
                                                onPress={item.onPress}
                                            />
                                        ))}
                                    </View>

                                    <Pressable
                                        onPress={onPressInvite}
                                        style={({ pressed }) => [
                                            styles.inviteBtnWrap,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <LinearGradient
                                            colors={["#8D4DF3", "#0120D4"]}
                                            start={{ x: 0, y: 0.5 }}
                                            end={{ x: 1, y: 0.5 }}
                                            style={styles.inviteBtn}
                                        >
                                            <Ionicons
                                                name="gift-outline"
                                                size={16}
                                                color="#FFFFFF"
                                            />
                                            <Text style={styles.inviteBtnText}>
                                                Mời bạn bè, nhận ưu đãi
                                            </Text>
                                        </LinearGradient>
                                    </Pressable>
                                </View>
                            </View>

                            <SectionCard
                                title="Lộ trình"
                                rightArrow
                                onPress={onPressRoadmap}
                            />

                            <SectionCard
                                title="Chi tiết gói hiện tại"
                            >
                                <View style={styles.sectionBody}>
                                    {loadingOverview ? (
                                        <View style={styles.loadingBlock}>
                                            <ActivityIndicator />
                                        </View>
                                    ) : (
                                        <>
                                            <InfoRow
                                                label="Gói hiện tại:"
                                                rightNode={
                                                    currentPlanInfo?.planType ? (
                                                        <LinearGradient
                                                            colors={["#8D4DF3", "#0120D4"]}
                                                            start={{ x: 0, y: 0.5 }}
                                                            end={{ x: 1, y: 0.5 }}
                                                            style={styles.planBadge}
                                                        >
                                                            <Text style={styles.planBadgeText}>
                                                                {currentPlanInfo.planType}
                                                            </Text>
                                                        </LinearGradient>
                                                    ) : (
                                                        <Text style={styles.infoValue}>-</Text>
                                                    )
                                                }
                                            />
                                            <InfoRow label="Chu kỳ:" value={planCycleText} />
                                            <InfoRow
                                                label="Ngày bắt đầu:"
                                                value={currentPlanInfo?.startTime || "-"}
                                            />
                                            <InfoRow
                                                label="Ngày hết hạn:"
                                                value={currentPlanInfo?.endTime || "-"}
                                            />
                                        </>
                                    )}
                                </View>
                            </SectionCard>

                            <SectionCard
                                title="Chi tiết tài khoản"
                            >
                                <View style={styles.sectionBody}>
                                    {loadingOverview ? (
                                        <View style={styles.loadingBlock}>
                                            <ActivityIndicator />
                                        </View>
                                    ) : (
                                        <View style={styles.accountGrid}>
                                            {accountRows.map((item, index) => (
                                                <Text key={`${item}-${index}`} style={styles.accountText}>
                                                    {item}
                                                </Text>
                                            ))}
                                        </View>
                                    )}
                                </View>
                            </SectionCard>

                            <Pressable
                                onPress={onPressUpgrade}
                                style={({ pressed }) => [
                                    styles.primaryOutlineBtn,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text style={styles.primaryOutlineBtnText}>
                                    Quản lý nâng cấp gói
                                </Text>
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color="#4F46E5"
                                />
                            </Pressable>

                            <Pressable
                                onPress={onPressLogout}
                                disabled={loggingOut}
                                style={({ pressed }) => [
                                    styles.logoutBtn,
                                    pressed && !loggingOut && styles.pressed,
                                    loggingOut && styles.logoutBtnDisabled,
                                ]}
                            >
                                {loggingOut ? (
                                    <ActivityIndicator size="small" color="#EF4444" />
                                ) : (
                                    <Text style={styles.logoutText}>Đăng xuất</Text>
                                )}
                            </Pressable>
                        </ScrollView>
                    </SafeAreaView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalRoot: {
        flex: 1,
        justifyContent: "flex-start",
    },

    overlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "#000000",
        opacity: 0.36,
    },

    sheetWrap: {
        height: "100%",
        backgroundColor: "#F5F6FA",
        shadowColor: "#000",
        shadowOpacity: 0.18,
        shadowRadius: 20,
        shadowOffset: { width: 8, height: 0 },
        elevation: 20,
    },

    safeArea: {
        flex: 1,
        backgroundColor: "#F5F6FA",
    },

    scrollContent: {
        paddingBottom: 18,
    },

    heroWrap: {
        marginBottom: 12,
    },

    heroGradient: {
        minHeight: 86,
        paddingHorizontal: 14,
        paddingBottom: 12,
        justifyContent: "flex-start",
    },

    heroTopBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    heroTitleWrap: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },

    heroCloseBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    profileCard: {
        marginHorizontal: 10,
        marginTop: -30,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 12,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 5,
    },

    avatarOuter: {
        width: 82,
        height: 82,
        borderRadius: 41,
        backgroundColor: "#F1F3F8",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
        overflow: "hidden",
    },

    avatarImg: {
        width: "100%",
        height: "100%",
    },

    fullName: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },

    subTitle: {
        marginTop: 2,
        fontSize: 13,
        color: "#9CA3AF",
        fontWeight: "600",
    },

    shortcutsRow: {
        width: "100%",
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 16,
        marginBottom: 14,
    },

    shortcutItem: {
        width: "23%",
        alignItems: "center",
    },

    shortcutIconWrap: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 6,
    },

    shortcutText: {
        fontSize: 11,
        lineHeight: 14,
        textAlign: "center",
        color: "#6B7280",
        fontWeight: "600",
    },

    inviteBtnWrap: {
        width: "100%",
        borderRadius: 12,
        overflow: "hidden",
    },

    inviteBtn: {
        minHeight: 40,
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },

    inviteBtnText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "800",
    },

    sectionCard: {
        marginHorizontal: 10,
        marginBottom: 10,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#E5E7EB",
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
        fontSize: 14,
        fontWeight: "700",
        color: "#374151",
    },

    sectionBody: {
        paddingHorizontal: 12,
        paddingBottom: 12,
        paddingTop: 2,
    },

    loadingBlock: {
        minHeight: 80,
        alignItems: "center",
        justifyContent: "center",
    },

    infoRow: {
        minHeight: 28,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    infoLabel: {
        fontSize: 12,
        color: "#6B7280",
        flex: 1,
    },

    infoValue: {
        fontSize: 12,
        color: "#374151",
        fontWeight: "600",
        marginLeft: 10,
        maxWidth: "55%",
        textAlign: "right",
    },

    planBadge: {
        minWidth: 52,
        height: 24,
        borderRadius: 999,
        paddingHorizontal: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    planBadgeText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800",
    },

    accountGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 8,
    },

    accountText: {
        width: "48%",
        fontSize: 12,
        color: "#4B5563",
        fontWeight: "500",
    },

    primaryOutlineBtn: {
        marginHorizontal: 10,
        marginTop: 2,
        marginBottom: 12,
        minHeight: 46,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: "#8D4DF3",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    primaryOutlineBtnText: {
        color: "#4F46E5",
        fontSize: 14,
        fontWeight: "800",
    },

    logoutBtn: {
        marginHorizontal: 10,
        minHeight: 44,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: "#F97316",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    logoutBtnDisabled: {
        opacity: 0.7,
    },

    logoutText: {
        color: "#EF4444",
        fontSize: 14,
        fontWeight: "800",
    },

    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.985 }],
    },
});
