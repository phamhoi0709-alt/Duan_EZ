import * as React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    RefreshControl,
    StatusBar,
    Platform,
    Text,
    Animated,
    Easing,
    Pressable,
    ActivityIndicator,
    Linking,
    Alert,
    TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import Clipboard from "@react-native-clipboard/clipboard";
import {
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetModalProvider,
    BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { useDispatch, useSelector } from "react-redux";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { useHomeHeader } from "../../home/hooks/useHomeHeader";
import { color } from "../../../shared/theme/colors";
import { gradients } from "../../../shared/theme/gradients";
import SectionHeader from "../../home/components/SectionHeader";
import ProfileSideSheetContainer from "../../profile/components/ProfileSideSheetContainer";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";

import BioLinkItem from "../components/BioLinkItem";
import NfcIcon from "../components/NfcIcon";
import { buildBioLinkPublicUrl } from "../utils/bioLinkUrl";
import {
    getBioLinksPaginated,
    allowFetchBioLinksAgain,
} from "../store/biolinkSlice";
import type { BioLink } from "../types/biolink.types";
import { AppDispatch, RootState } from "../../../store";
import { EZLINK_URL } from "../api/bioLinkApi";
import { SharePlatformScreen } from "./SharePlatformScreen";
import { ShareFollowerScreen } from "./ShareFollowerScreen";
import { ShareQRScreen } from "./ShareQRScreen";

const PAGE_SIZE = 10;

type EmptyStateProps = {
    onCreatePress?: () => void;
};

function resolveBaseDomainFromSession(appDomain: any) {
    const raw =
        appDomain?.domain ||
        appDomain?.appDomain ||
        appDomain?.host ||
        appDomain?.website ||
        "ezsharing.vn";

    const safe = String(raw).trim().replace(/\/+$/, "");
    if (/^https?:\/\//i.test(safe)) return safe;
    return `https://${safe}`;
}

function formatDateForInput(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

const BioLinkEmptyState = React.memo(({ onCreatePress }: EmptyStateProps) => {
    const floatAnim = React.useRef(new Animated.Value(0)).current;
    const pulseAnim = React.useRef(new Animated.Value(0)).current;
    const ringAnim = React.useRef(new Animated.Value(0)).current;

    const dot1 = React.useRef(new Animated.Value(0.35)).current;
    const dot2 = React.useRef(new Animated.Value(0.35)).current;
    const dot3 = React.useRef(new Animated.Value(0.35)).current;

    React.useEffect(() => {
        const floatingLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(floatAnim, {
                    toValue: 1,
                    duration: 1400,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                Animated.timing(floatAnim, {
                    toValue: 0,
                    duration: 1400,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        );

        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1200,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 0,
                    duration: 1200,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                }),
            ])
        );

        const ringLoop = Animated.loop(
            Animated.timing(ringAnim, {
                toValue: 1,
                duration: 2200,
                easing: Easing.out(Easing.ease),
                useNativeDriver: true,
            })
        );

        const makeDotLoop = (value: Animated.Value, delay: number) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(delay),
                    Animated.timing(value, {
                        toValue: 1,
                        duration: 380,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                    }),
                    Animated.timing(value, {
                        toValue: 0.35,
                        duration: 380,
                        easing: Easing.in(Easing.quad),
                        useNativeDriver: true,
                    }),
                    Animated.delay(240),
                ])
            );

        const dotLoop1 = makeDotLoop(dot1, 0);
        const dotLoop2 = makeDotLoop(dot2, 180);
        const dotLoop3 = makeDotLoop(dot3, 360);

        floatingLoop.start();
        pulseLoop.start();
        ringLoop.start();
        dotLoop1.start();
        dotLoop2.start();
        dotLoop3.start();

        return () => {
            floatingLoop.stop();
            pulseLoop.stop();
            ringLoop.stop();
            dotLoop1.stop();
            dotLoop2.stop();
            dotLoop3.stop();
        };
    }, [dot1, dot2, dot3, floatAnim, pulseAnim, ringAnim]);

    const translateY = floatAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -10],
    });

    const iconScale = pulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.06],
    });

    const ringScale = ringAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.7],
    });

    const ringOpacity = ringAnim.interpolate({
        inputRange: [0, 0.75, 1],
        outputRange: [0.22, 0.08, 0],
    });

    const dotTranslateY = (value: Animated.Value) =>
        value.interpolate({
            inputRange: [0.35, 1],
            outputRange: [0, -4],
        });

    return (
        <View style={styles.emptyWrap}>
            <View style={styles.emptyCard}>
                <View style={styles.emptyAnimationBox}>
                    <Animated.View
                        style={[
                            styles.ring,
                            {
                                opacity: ringOpacity,
                                transform: [{ scale: ringScale }],
                            },
                        ]}
                    />

                    <Animated.View
                        style={[
                            styles.iconBallWrap,
                            {
                                transform: [{ translateY }, { scale: iconScale }],
                            },
                        ]}
                    >
                        <LinearGradient
                            colors={gradients.primaryVertical.colors}
                            start={gradients.primaryVertical.start}
                            end={gradients.primaryVertical.end}
                            style={styles.iconBall}
                        >
                            <Ionicons name="link-outline" size={34} color="#FFFFFF" />
                        </LinearGradient>
                    </Animated.View>

                    <View style={[styles.sideMiniBall, styles.sideMiniBallLeft]}>
                        <Ionicons name="globe-outline" size={14} color="#6B7280" />
                    </View>

                    <View style={[styles.sideMiniBall, styles.sideMiniBallRight]}>
                        <Ionicons name="sparkles-outline" size={14} color="#6B7280" />
                    </View>
                </View>

                <Text style={styles.emptyTitle}>Chưa có bio link nào</Text>

                <Text style={styles.emptyDescription}>
                    Tạo bio link đầu tiên để gom website, mạng xã hội và thông tin
                    liên hệ của bạn vào một nơi gọn gàng hơn.
                </Text>

                <View style={styles.dotsRow}>
                    <Animated.View
                        style={[
                            styles.dot,
                            {
                                opacity: dot1,
                                transform: [{ translateY: dotTranslateY(dot1) }],
                            },
                        ]}
                    />
                    <Animated.View
                        style={[
                            styles.dot,
                            {
                                opacity: dot2,
                                transform: [{ translateY: dotTranslateY(dot2) }],
                            },
                        ]}
                    />
                    <Animated.View
                        style={[
                            styles.dot,
                            {
                                opacity: dot3,
                                transform: [{ translateY: dotTranslateY(dot3) }],
                            },
                        ]}
                    />
                </View>

                <Pressable
                    onPress={onCreatePress}
                    style={({ pressed }) => [
                        styles.createBtn,
                        pressed && styles.createBtnPressed,
                    ]}
                >
                    <LinearGradient
                        colors={gradients.primaryVertical.colors}
                        start={gradients.primaryVertical.start}
                        end={gradients.primaryVertical.end}
                        style={styles.createBtnGradient}
                    >
                        <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                        <Text style={styles.createBtnText}>Tạo bio link đầu tiên</Text>
                    </LinearGradient>
                </Pressable>

                <Text style={styles.emptyHint}>
                    Bạn có thể thêm Facebook, TikTok, website, portfolio hoặc thông
                    tin liên hệ.
                </Text>
            </View>
        </View>
    );
});

const ListFooter = React.memo(
    ({
        loadingMore,
        hasMore,
        isEmpty,
    }: {
        loadingMore: boolean;
        hasMore: boolean;
        isEmpty: boolean;
    }) => {
        if (isEmpty) return null;

        if (loadingMore) {
            return (
                <View style={styles.footerLoading}>
                    <ActivityIndicator size="small" color="#4F46E5" />
                    <Text style={styles.footerText}>Đang tải thêm bio link...</Text>
                </View>
            );
        }

        if (!hasMore) {
            return (
                <View style={styles.footerDone}>
                    <Text style={styles.footerDoneText}>Bạn đã xem hết bio link</Text>
                </View>
            );
        }

        return <View style={{ height: 20 }} />;
    }
);

type ActionRowProps = {
    icon?: string;
    customIcon?: React.ReactNode;
    title: string;
    desc: string;
    onPress?: () => void;
};

function ActionRow({ icon, customIcon, title, desc, onPress }: ActionRowProps) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.actionRow, pressed && styles.actionRowPressed]}
        >
            <View style={styles.actionIconWrap}>
                {customIcon || <Ionicons name={icon as any} size={20} color="#1D4ED8" />}
            </View>
            <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{title}</Text>
                <Text style={styles.actionDesc}>{desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6B7280" />
        </Pressable>
    );
}

export default function BioLinkScreen({ navigation }: any) {
    const dispatch = useDispatch<AppDispatch>();
    const { title, subtitle, avatarUri } = useHomeHeader();

    const {
        data,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        stopFetching,
    } = useSelector((state: RootState) => state.bioLink);

    const [profileVisible, setProfileVisible] = React.useState(false);
    const [baseDomain, setBaseDomain] = React.useState("https://ezsharing.vn");
    const [selectedItem, setSelectedItem] = React.useState<BioLink | null>(null);

    const [sharePlatformVisible, setSharePlatformVisible] = React.useState(false);
    const [shareFollowerVisible, setShareFollowerVisible] = React.useState(false);
    const [shareQRVisible, setShareQRVisible] = React.useState(false);

    const didInitRef = React.useRef(false);
    const sheetRef = React.useRef<BottomSheetModal>(null);

    const list = Array.isArray(data?.list) ? data.list : [];
    const totalCount = Number(data?.totalCount || 0);

    const sheetSnapPoints = React.useMemo(() => ["72%"], []);

    React.useEffect(() => {
        const loadBaseDomain = async () => {
            try {
                const session = await getAuthSession();
                setBaseDomain(resolveBaseDomainFromSession(session?.appDomain));
            } catch {
                setBaseDomain("https://ezsharing.vn");
            }
        };

        void loadBaseDomain();
    }, []);

    const fetchPage = React.useCallback(
        async (page: number, force = false) => {
            if (stopFetching && !force) return;

            try {
                await dispatch(
                    getBioLinksPaginated({
                        page,
                        pageSize: PAGE_SIZE,
                        orderBy: "created_time",
                        orderDir: "DESC",
                    })
                ).unwrap();
            } catch (e) {
                console.log("Fetch bio links error:", e);
            }
        },
        [dispatch, stopFetching]
    );

    React.useEffect(() => {
        if (didInitRef.current) return;
        if (stopFetching) return;

        didInitRef.current = true;
        void fetchPage(1);
    }, [fetchPage, stopFetching]);

    const refresh = React.useCallback(() => {
        dispatch(allowFetchBioLinksAgain());
        void fetchPage(1, true);
    }, [dispatch, fetchPage]);

    const loadMore = React.useCallback(() => {
        if (stopFetching) return;
        if (initialLoading || refreshing || loadingMore || !hasMore) return;
        if (!list.length) return;

        const nextPage = Number(data?.page || 1) + 1;
        void fetchPage(nextPage);
    }, [
        stopFetching,
        initialLoading,
        refreshing,
        loadingMore,
        hasMore,
        list.length,
        data?.page,
        fetchPage,
    ]);

    const openBioLinkWeb = React.useCallback(async () => {
        try {
            await Linking.openURL(EZLINK_URL);
        } catch (e: any) {
            Alert.alert("Không thể mở", e?.message || "Đã xảy ra lỗi.");
        }
    }, []);

    const handleOpenPlatform = React.useCallback(() => {
        setSharePlatformVisible(true);
    }, []);

    const handleClosePlatform = React.useCallback(() => {
        setSharePlatformVisible(false);
    }, []);

    const handleOpenFollower = React.useCallback(() => {
        setShareFollowerVisible(true);
    }, []);

    const handleCloseFollower = React.useCallback(() => {
        setShareFollowerVisible(false);
    }, []);

    const currentPublicUrl = React.useMemo(() => {
        if (!selectedItem) return "";
        return buildBioLinkPublicUrl(baseDomain, selectedItem.slug);
    }, [selectedItem, baseDomain]);

    const handleOpenShareQR = React.useCallback(() => {
        if (!currentPublicUrl) return;
        setShareQRVisible(true);
    }, [currentPublicUrl]);

    const handleCloseShareQR = React.useCallback(() => {
        setShareQRVisible(false);
    }, []);

    const handleOpenProfile = React.useCallback(() => {
        setProfileVisible(true);
    }, []);

    const handleCloseProfile = React.useCallback(() => {
        setProfileVisible(false);
    }, []);

    const handleOpenSheet = React.useCallback((item: BioLink) => {
        setSelectedItem(item);
        requestAnimationFrame(() => {
            sheetRef.current?.present();
        });
    }, []);

    const handleCloseSheet = React.useCallback(() => {
        sheetRef.current?.dismiss();
    }, []);

    const handleVisitPublicUrl = React.useCallback(async () => {
        if (!currentPublicUrl) return;
        try {
            await Linking.openURL(currentPublicUrl);
        } catch (e: any) {
            Alert.alert("Không thể mở", e?.message || "Đã xảy ra lỗi.");
        }
    }, [currentPublicUrl]);

    const handleCopyLink = React.useCallback(() => {
        if (!currentPublicUrl) return;
        Clipboard.setString(currentPublicUrl);
        Alert.alert("Đã sao chép", "Link public đã được copy.");
    }, [currentPublicUrl]);

    const handlePrintNfc = React.useCallback(() => {
        // handleCloseSheet();
        Linking.openURL("https://account.ezsharing.vn/ezlink/print-nfc");
    }, []);

    const handleOpenAnalytics = React.useCallback(() => {
        if (!selectedItem) return;

        handleCloseSheet();

        navigation?.navigate?.("BioLinkAnalyticsScreen", {
            item: selectedItem,
            baseDomain,
            initialStartDate: formatDateForInput(
                new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            ),
            initialEndDate: formatDateForInput(new Date()),
        });
    }, [selectedItem, handleCloseSheet, navigation, baseDomain]);

    const openEditBioWeb = React.useCallback(async () => {
        if (!selectedItem) return;
        try {
            const editUrl = `${EZLINK_URL}/bio/${selectedItem.id}/home`;
            await Linking.openURL(editUrl);
        } catch (e: any) {
            Alert.alert("Không thể mở", e?.message || "Đã xảy ra lỗi.");
        }
    }, [selectedItem]);

    const onPressItem = React.useCallback((item: BioLink) => {
        handleOpenSheet(item);
    }, [handleOpenSheet]);

    const onLongPressItem = React.useCallback((item: BioLink) => {
        handleOpenSheet(item);
    }, [handleOpenSheet]);

    const renderBackdrop = React.useCallback(
        (props: any) => (
            <BottomSheetBackdrop
                {...props}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                opacity={0.35}
            />
        ),
        []
    );

    const isEmpty = list.length === 0;

    return (
        <BottomSheetModalProvider>
            <>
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
                                useGradient={false}
                                title={title}
                                subtitle={subtitle}
                                leftMode="avatar"
                                avatarUri={avatarUri}
                                onPressLeft={handleOpenProfile}
                                rightActions={[
                                    {
                                        icon: "search-outline",
                                        onPress: () => { },
                                        accessibilityLabel: "Tìm kiếm",
                                    },
                                    {
                                        icon: "add-outline",
                                        onPress: openBioLinkWeb,
                                        accessibilityLabel: "Tạo bio link",
                                    },
                                ]}
                            />
                        </SafeAreaView>
                    </LinearGradient>

                    <View style={styles.body}>
                        <View style={styles.headerBlock}>
                            <SectionHeader title={`Bio Links (${totalCount})`} />
                        </View>

                        <FlatList
                            data={list}
                            keyExtractor={(it) => String(it.id)}
                            contentContainerStyle={[
                                styles.listContent,
                                isEmpty && styles.listEmptyContent,
                            ]}
                            showsVerticalScrollIndicator={false}
                            renderItem={({ item }) => (
                                <BioLinkItem
                                    item={item}
                                    onPress={() => {
                                        navigation?.navigate?.("BioLinkAnalyticsScreen", {
                                            item: item,
                                            baseDomain,
                                            initialStartDate: formatDateForInput(
                                                new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                                            ),
                                            initialEndDate: formatDateForInput(new Date()),
                                        });
                                    }}
                                    onLongPress={() => onLongPressItem(item)}
                                    onSharePress={() => {
                                        setSelectedItem(item);
                                        sheetRef.current?.present();
                                    }}
                                    baseDomain={baseDomain}
                                    style={{ marginBottom: 12 }}
                                />
                            )}
                            ListEmptyComponent={
                                initialLoading ? (
                                    <View style={styles.firstLoadingWrap}>
                                        <ActivityIndicator size="large" color="#4F46E5" />
                                        <Text style={styles.firstLoadingText}>
                                            Đang tải bio links...
                                        </Text>
                                    </View>
                                ) : (
                                    <BioLinkEmptyState onCreatePress={openBioLinkWeb} />
                                )
                            }
                            ListFooterComponent={
                                <ListFooter
                                    loadingMore={loadingMore}
                                    hasMore={hasMore}
                                    isEmpty={isEmpty}
                                />
                            }
                            refreshControl={
                                <RefreshControl
                                    refreshing={refreshing}
                                    onRefresh={refresh}
                                    tintColor="#4F46E5"
                                />
                            }
                            onEndReached={loadMore}
                            onEndReachedThreshold={0.35}
                            removeClippedSubviews
                            initialNumToRender={8}
                            maxToRenderPerBatch={10}
                            windowSize={10}
                        />
                    </View>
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
                    onPressUpgrade={openBioLinkWeb}
                />

                <BottomSheetModal
                    ref={sheetRef}
                    snapPoints={sheetSnapPoints}
                    backdropComponent={renderBackdrop}
                    enablePanDownToClose
                    handleIndicatorStyle={styles.sheetIndicator}
                    backgroundStyle={styles.sheetBackground}
                >
                    <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
                        <View style={styles.sheetHero}>
                            <LinearGradient
                                colors={["#8D4DF3", "#0120D4"]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.sheetHeroIcon}
                            >
                                <Ionicons name="link-outline" size={24} color="#FFFFFF" />
                            </LinearGradient>

                            <View style={styles.sheetHeroTextWrap}>
                                <Text style={styles.sheetHeroTitle}>
                                    {selectedItem?.title || "Web mini"}
                                </Text>
                                <Text style={styles.sheetHeroSub}>
                                    Trang của bạn đã sẵn sàng để chia sẻ và theo dõi truy cập
                                </Text>
                            </View>
                        </View>

                        <ActionRow
                            icon="add-circle-outline"
                            title="Thêm link Bio của bạn lên các nền tảng"
                            desc="Trên Instagram, TikTok, Youtube, ..."
                            onPress={handleOpenPlatform}
                        />
                        <ActionRow
                            icon="share-social-outline"
                            title="Chia sẻ với những người theo dõi bạn"
                            desc="Trong một bài đăng, Tweet hoặc một tin nhắn"
                            onPress={handleOpenFollower}
                        />
                        <ActionRow
                            icon="qr-code-outline"
                            title="Chia sẻ mã QR"
                            desc="Một mã QR duy nhất để chia sẻ ở bất cứ đâu"
                            onPress={handleOpenShareQR}
                        />
                        <ActionRow
                            icon="create-outline"
                            title="Sửa bio"
                            desc="Chỉnh sửa nội dung trang bio trên web"
                            onPress={openEditBioWeb}
                        />
                            

                        <ActionRow
                            customIcon={<NfcIcon size={20} color="#1D4ED8" />}
                            title="In thẻ NFC"
                            desc="Truyền dữ liệu giữa các thiết bị NFC mà không cần chạm."
                            onPress={handlePrintNfc}
                        />

                        <View style={styles.urlPreviewBox}>
                            <Text numberOfLines={1} style={styles.urlPreviewText}>
                                {currentPublicUrl || "https://ezsharing.vn/link/your-slug"}
                            </Text>
                        </View>

                        <View style={styles.sheetButtonsRow}>
                            <Pressable
                                onPress={handleCopyLink}
                                style={({ pressed }) => [
                                    styles.copyBtn,
                                    pressed && styles.sheetBtnPressed,
                                ]}
                            >
                                <Text style={styles.copyBtnText}>Copy link</Text>
                            </Pressable>

                            <Pressable
                                onPress={handleVisitPublicUrl}
                                style={({ pressed }) => [
                                    styles.visitBtnWrap,
                                    pressed && styles.sheetBtnPressed,
                                ]}
                            >
                                <LinearGradient
                                    colors={["#8D4DF3", "#0120D4"]}
                                    start={{ x: 0, y: 0.5 }}
                                    end={{ x: 1, y: 0.5 }}
                                    style={styles.visitBtn}
                                >
                                    <Text style={styles.visitBtnText}>Truy cập</Text>
                                </LinearGradient>
                            </Pressable>
                        </View>
                    </BottomSheetScrollView>
                </BottomSheetModal>
            </>

            {/* Share Platform Screen */}
            <SharePlatformScreen
                visible={sharePlatformVisible}
                onClose={handleClosePlatform}
                currentUrl={currentPublicUrl}
            />

            {/* Share Follower Screen */}
            <ShareFollowerScreen
                visible={shareFollowerVisible}
                onClose={handleCloseFollower}
                currentUrl={currentPublicUrl}
                bioLinkTitle={selectedItem?.title || ""}
            />

            {/* Share QR Screen */}
            <ShareQRScreen
                visible={shareQRVisible}
                onClose={handleCloseShareQR}
                currentUrl={currentPublicUrl}
                bioLinkTitle={selectedItem?.title}
            />
        </BottomSheetModalProvider>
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
        backgroundColor: color.backgroud,
    },

    headerBlock: {
        paddingHorizontal: 12,
        paddingTop: 12,
        paddingBottom: 6,
    },

    listContent: {
        paddingHorizontal: 12,
        paddingBottom: 28,
    },

    listEmptyContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingBottom: 40,
    },

    firstLoadingWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
    },

    firstLoadingText: {
        marginTop: 12,
        fontSize: 14,
        fontWeight: "600",
        color: "#6B7280",
    },

    footerLoading: {
        paddingTop: 8,
        paddingBottom: 18,
        alignItems: "center",
        justifyContent: "center",
    },

    footerText: {
        marginTop: 8,
        fontSize: 13,
        color: "#6B7280",
        fontWeight: "600",
    },

    footerDone: {
        paddingTop: 8,
        paddingBottom: 18,
        alignItems: "center",
    },

    footerDoneText: {
        fontSize: 12,
        color: "#9CA3AF",
        fontWeight: "600",
    },

    emptyWrap: {
        flex: 1,
        justifyContent: "center",
        paddingVertical: 12,
    },

    emptyCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        paddingHorizontal: 20,
        paddingVertical: 28,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(99, 102, 241, 0.08)",
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
    },

    emptyAnimationBox: {
        width: 150,
        height: 150,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },

    ring: {
        position: "absolute",
        width: 110,
        height: 110,
        borderRadius: 999,
        backgroundColor: "rgba(99, 102, 241, 0.12)",
    },

    iconBallWrap: {
        zIndex: 3,
    },

    iconBall: {
        width: 88,
        height: 88,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#4F46E5",
        shadowOpacity: 0.28,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
    },

    sideMiniBall: {
        position: "absolute",
        width: 34,
        height: 34,
        borderRadius: 999,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#EEF2FF",
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },

    sideMiniBallLeft: {
        left: 18,
        top: 48,
    },

    sideMiniBallRight: {
        right: 18,
        bottom: 38,
    },

    emptyTitle: {
        marginTop: 10,
        fontSize: 22,
        fontWeight: "800",
        color: "#111827",
        textAlign: "center",
    },

    emptyDescription: {
        marginTop: 10,
        fontSize: 14,
        lineHeight: 22,
        color: "#6B7280",
        textAlign: "center",
        paddingHorizontal: 8,
    },

    dotsRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 18,
        marginBottom: 18,
    },

    dot: {
        width: 8,
        height: 8,
        borderRadius: 999,
        backgroundColor: "#6366F1",
        marginHorizontal: 5,
    },

    createBtn: {
        borderRadius: 16,
        overflow: "hidden",
        marginTop: 4,
    },

    createBtnPressed: {
        opacity: 0.92,
        transform: [{ scale: 0.98 }],
    },

    createBtnGradient: {
        minHeight: 48,
        paddingHorizontal: 18,
        borderRadius: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },

    createBtnText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },

    emptyHint: {
        marginTop: 14,
        fontSize: 12,
        lineHeight: 18,
        color: "#9CA3AF",
        textAlign: "center",
        paddingHorizontal: 12,
    },

    sheetBackground: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
    },

    sheetIndicator: {
        backgroundColor: "#D1D5DB",
        width: 48,
    },

    sheetContent: {
        paddingHorizontal: 16,
        paddingBottom: 26,
    },

    sheetHero: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 18,
    },

    sheetHeroIcon: {
        width: 54,
        height: 54,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    sheetHeroTextWrap: {
        flex: 1,
    },

    sheetHeroTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },

    sheetHeroSub: {
        marginTop: 4,
        fontSize: 13,
        lineHeight: 18,
        color: "#6B7280",
    },

    actionRow: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F4F6FB",
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "rgba(99,102,241,0.08)",
    },

    actionRowPressed: {
        opacity: 0.92,
        transform: [{ scale: 0.99 }],
    },

    actionIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: "#E6EBFF",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    actionContent: {
        flex: 1,
    },

    actionTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: "#1F2937",
    },

    actionDesc: {
        marginTop: 2,
        fontSize: 12,
        color: "#6B7280",
    },

    urlPreviewBox: {
        minHeight: 44,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        backgroundColor: "#F9FAFB",
        justifyContent: "center",
        paddingHorizontal: 12,
        marginTop: 8,
    },

    urlPreviewText: {
        fontSize: 13,
        color: "#4B5563",
        fontWeight: "500",
    },

    sheetButtonsRow: {
        flexDirection: "row",
        marginTop: 16,
        gap: 12,
    },

    copyBtn: {
        flex: 1,
        minHeight: 46,
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: "#A1A1AA",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    copyBtnText: {
        fontSize: 15,
        fontWeight: "800",
        color: "#374151",
    },

    visitBtnWrap: {
        flex: 1,
        borderRadius: 24,
        overflow: "hidden",
    },

    visitBtn: {
        minHeight: 46,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
    },

    visitBtnText: {
        fontSize: 15,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    sheetBtnPressed: {
        opacity: 0.94,
        transform: [{ scale: 0.99 }],
    },

    // QR Modal styles
    qrOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    qrCard: {
        backgroundColor: "#ffffff",
        borderRadius: 20,
        padding: 24,
        width: "100%",
        maxWidth: 340,
        alignItems: "center",
    },
    qrCloseBtn: {
        position: "absolute",
        top: 14,
        right: 14,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    qrTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
        marginTop: 8,
        marginBottom: 4,
    },
    qrSubtitle: {
        fontSize: 13,
        color: "#6B7280",
        marginBottom: 20,
        textAlign: "center",
    },
    qrSvgWrap: {
        backgroundColor: "#ffffff",
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginBottom: 16,
    },
    qrUrlText: {
        fontSize: 13,
        color: "#374151",
        textAlign: "center",
        marginBottom: 20,
        paddingHorizontal: 8,
    },
    qrShareBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#4F46E5",
        borderRadius: 24,
        paddingVertical: 13,
        paddingHorizontal: 28,
        gap: 8,
        width: "100%",
    },
    qrShareBtnText: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "700",
    },

    // Platform Modal
    platformOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    platformBackdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    platformCard: {
        backgroundColor: "#ffffff",
        borderRadius: 20,
        padding: 24,
        width: "100%",
        maxWidth: 380,
    },
    platformHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 20,
    },
    platformTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },
    platformCloseBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    platformGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
    },
    platformItem: {
        width: "30%",
        alignItems: "center",
        marginBottom: 20,
    },
    platformIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },
    platformName: {
        fontSize: 12,
        fontWeight: "600",
        color: "#374151",
        textAlign: "center",
    },

    // Share Modal - Full version (HTML match)
    shareOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.45)",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
    },
    shareBackdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    shareModal: {
        backgroundColor: "#fff",
        borderRadius: 16,
        width: "100%",
        maxWidth: 480,
        maxHeight: "95%",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 24 },
        shadowOpacity: 0.25,
        shadowRadius: 60,
        elevation: 24,
    },
    shareHeader: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    shareHeaderLeft: {
        flexDirection: "row",
        alignItems: "center",
    },
    shareFbIcon: {
        width: 36,
        height: 36,
        borderRadius: 50,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },
    shareHeaderTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: "#1a1a1a",
        lineHeight: 22,
    },
    shareCloseBtn: {
        backgroundColor: "#f0f2f5",
        borderRadius: 50,
        width: 32,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
    },
    shareSubtitleText: {
        fontSize: 13.5,
        color: "#606770",
        lineHeight: 21,
        paddingHorizontal: 20,
        paddingVertical: 12,
    },

    // Preview Banner
    sharePreviewBanner: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "flex-end",
        paddingHorizontal: 16,
    },
    sharePhoneShell: {
        backgroundColor: "#0a0a0a",
        borderRadius: 14,
        paddingVertical: 5,
        paddingHorizontal: 3,
        width: 92,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 28,
    },
    sharePhoneShellOffset: {
        backgroundColor: "#0a0a0a",
        borderRadius: 14,
        paddingVertical: 5,
        paddingHorizontal: 3,
        width: 92,
        marginLeft: -4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 28,
    },
    sharePhoneNotch: {
        width: 28,
        height: 5,
        backgroundColor: "#0a0a0a",
        borderRadius: 3,
        marginBottom: 3,
    },
    sharePhoneScreen: {
        backgroundColor: "#fff",
        borderRadius: 10,
        overflow: "hidden",
    },

    // FB Nav
    shareFbNav: {
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderBottomWidth: 1,
        borderBottomColor: "#e4e6eb",
    },
    shareFbLogo: {
        fontSize: 11,
        fontWeight: "900",
        color: "#1877F2",
        fontFamily: "Georgia",
    },
    shareFbComposer: {
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderBottomWidth: 1,
        borderBottomColor: "#e4e6eb",
    },
    shareFbComposerText: {
        fontSize: 6,
        color: "#8e8e93",
    },
    shareFbPostHeader: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 6,
        paddingVertical: 4,
    },
    shareFbAvatar: {
        width: 18,
        height: 18,
        borderRadius: 50,
        backgroundColor: "#f093fb",
        marginRight: 4,
    },
    shareFbMeta: {
        flex: 1,
    },
    shareFbName: {
        height: 6,
        width: 50,
        backgroundColor: "#dfe6e9",
        borderRadius: 2,
        marginBottom: 2,
    },
    shareFbTime: {
        height: 4,
        width: 30,
        backgroundColor: "#e4e6eb",
        borderRadius: 2,
    },
    shareFbPostText: {
        paddingHorizontal: 6,
        paddingBottom: 4,
    },
    shareFbPostTextContent: {
        fontSize: 6.5,
        color: "#050505",
        lineHeight: 10,
    },
    shareFbPostImg: {
        height: 50,
        backgroundColor: "#ffecd2",
        alignItems: "center",
        justifyContent: "center",
    },
    shareFbPostEmoji: {
        fontSize: 22,
    },
    shareFbReactions: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderTopWidth: 1,
        borderTopColor: "#e4e6eb",
    },
    shareFbReactionsText: {
        fontSize: 5.5,
        color: "#8e8e93",
    },
    shareFbChat: {
        backgroundColor: "#1877F2",
        borderRadius: 8,
        padding: 4,
        margin: 4,
        marginBottom: 0,
    },
    shareFbChatText: {
        fontSize: 6,
        color: "#fff",
        lineHeight: 9,
    },
    shareFbChatRight: {
        backgroundColor: "#e4e6eb",
        borderRadius: 8,
        padding: 4,
        marginHorizontal: 4,
        marginTop: 2,
        alignSelf: "flex-end",
        maxWidth: "80%",
    },
    shareFbChatRightText: {
        fontSize: 6,
        color: "#050505",
        lineHeight: 9,
    },
    shareFbHighlight: {
        backgroundColor: "#e7f3ff",
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderBottomWidth: 1,
        borderBottomColor: "#d0e4ff",
    },
    shareFbHighlightText: {
        fontSize: 5.5,
        color: "#1877F2",
        fontWeight: "600",
    },
    shareFbComment: {
        flexDirection: "row",
        alignItems: "flex-start",
        paddingHorizontal: 6,
        paddingVertical: 3,
    },
    shareFbCommentAvatar: {
        width: 12,
        height: 12,
        borderRadius: 50,
        backgroundColor: "#f093fb",
        marginRight: 3,
    },
    shareFbCommentBubble: {
        backgroundColor: "#f0f2f5",
        borderRadius: 8,
        padding: 3,
    },
    shareFbCommentText: {
        fontSize: 5.5,
        color: "#050505",
    },

    // Steps
    shareSteps: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    shareStep: {
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: 10,
    },
    shareStepBadge: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: "#31a24c",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        marginTop: 1,
    },
    shareStepNumber: {
        fontSize: 13,
        fontWeight: "700",
        color: "#fff",
    },
    shareStepText: {
        flex: 1,
        fontSize: 13.5,
        color: "#1c1e21",
        lineHeight: 21,
        paddingTop: 3,
    },
    shareStepBold: {
        fontWeight: "700",
    },

    // URL Box
    shareUrlBox: {
        backgroundColor: "#f0f2f5",
        borderWidth: 1.5,
        borderColor: "#dde1e8",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        marginHorizontal: 16,
        marginBottom: 16,
    },
    shareUrlText: {
        flex: 1,
        fontSize: 13,
        fontWeight: "600",
        color: "#1a1a1a",
        marginRight: 8,
    },

    // CTA Button
    shareCtaBtn: {
        backgroundColor: "#1a1a1a",
        borderRadius: 10,
        paddingVertical: 14,
        alignItems: "center",
        marginHorizontal: 16,
        marginBottom: 18,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 14,
    },
    shareCtaBtnText: {
        fontSize: 15,
        fontWeight: "700",
        color: "#fff",
    },
});