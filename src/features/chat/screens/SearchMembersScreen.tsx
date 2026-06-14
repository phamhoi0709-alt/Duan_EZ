import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    FlatList,
    TextInput,
    Image,
    Pressable,
    ActivityIndicator,
    StatusBar,
    Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from "@gorhom/bottom-sheet";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import type { ChatRoomParticipant } from "../types/member.types";
import { useSearchMembersScreen } from "../hooks/useSearchMembers";

export default function SearchMembersScreen() {
    const navigation = useNavigation();
    const vm = useSearchMembersScreen();
    const [refreshing, setRefreshing] = React.useState(false);

    const bottomSheetRef = React.useRef<BottomSheet>(null);
    const snapPoints = React.useMemo(() => ["58%", "82%"], []);

    React.useEffect(() => {
        if (vm.isSheetOpen) {
            bottomSheetRef.current?.snapToIndex(0);
        } else {
            bottomSheetRef.current?.close();
        }
    }, [vm.isSheetOpen]);

    const handleRefresh = React.useCallback(async () => {
        setRefreshing(true);
        try {
            await vm.refresh();
        } finally {
            setRefreshing(false);
        }
    }, [vm]);

    const handleLoadMore = React.useCallback(() => {
        if (vm.loading || vm.loadingMore) return;
        if (!vm.hasMore) return;
        if (vm.members.length === 0) return;
        vm.loadMore();
    }, [vm]);

    const renderBackdrop = React.useCallback(
        (props: any) => (
            <BottomSheetBackdrop
                {...props}
                appearsOnIndex={0}
                disappearsOnIndex={-1}
                pressBehavior="close"
            />
        ),
        []
    );

    const handleSheetChange = React.useCallback(
        (index: number) => {
            if (index === -1 && vm.isSheetOpen) {
                vm.closeSheet();
            }
        },
        [vm]
    );

    const userAdminId = (vm as any).userAdminId as number | undefined;

    const renderMemberItem = React.useCallback(
        ({ item, index }: { item: ChatRoomParticipant; index: number }) => (
            <MemberListItem
                member={item}
                isLast={index === vm.members.length - 1}
                onPress={() => {
                    vm.onPressItem(item);
                }}
                getAvatarUrl={vm.getAvatarUrl}
                getInitials={vm.getInitials}
                userAdminId={userAdminId}
            />
        ),
        [vm, userAdminId]
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons
                name="people-outline"
                size={48}
                color="rgba(17,24,39,0.25)"
                style={styles.emptyIcon}
            />
            <Text style={styles.emptyText}>
                {vm.keyword ? "Không tìm thấy thành viên" : "Danh sách trống"}
            </Text>
        </View>
    );

    const renderFooter = () => {
        if (!vm.loadingMore || vm.members.length === 0) return null;
        return (
            <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#4F46E5" />
            </View>
        );
    };

    const sheetAvatar =
        vm.selectedUserInfo?.slug || vm.selectedMember?.avatarSlug || null;
    const sheetName =
        vm.selectedUserInfo?.fullName || vm.selectedMember?.fullName || "Người dùng";
    const sheetInitials = vm.getInitials(sheetName);
    const sheetAvatarUrl = vm.getAvatarUrl(sheetAvatar);

    const isAdmin = !!(vm as any).isAdmin;
    const canRemoveMember =
        isAdmin &&
        !!vm.selectedMember &&
        typeof (vm as any).onPressRemoveMember === "function";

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
                        title={vm.roomName}
                        leftSlot={
                            <Pressable
                                onPress={() => navigation.goBack()}
                                style={({ pressed }) => [
                                    styles.backBtn,
                                    pressed && { opacity: 0.9 },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel="Quay lại"
                            >
                                <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                            </Pressable>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.searchContainer}>
                <View style={styles.searchInputWrapper}>
                    <Ionicons
                        name="search"
                        size={16}
                        color="rgba(17,24,39,0.45)"
                        style={styles.searchIcon}
                    />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm kiếm thành viên..."
                        placeholderTextColor="rgba(17,24,39,0.35)"
                        value={vm.keyword}
                        onChangeText={vm.setKeyword}
                        editable={!vm.loading}
                    />
                    {vm.keyword ? (
                        <Pressable
                            onPress={() => vm.setKeyword("")}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Ionicons
                                name="close-circle"
                                size={16}
                                color="rgba(17,24,39,0.35)"
                            />
                        </Pressable>
                    ) : null}
                </View>
            </View>

            <View style={styles.countContainer}>
                <Text style={styles.countText}>
                    {vm.members.length} / {vm.totalCount} thành viên
                </Text>
            </View>

            <FlatList
                data={vm.members}
                renderItem={renderMemberItem}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.listContent}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListEmptyComponent={renderEmpty}
                ListFooterComponent={renderFooter}
                scrollIndicatorInsets={{ right: 1 }}
                keyboardShouldPersistTaps="handled"
            />

            {vm.loading && vm.members.length === 0 && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#4F46E5" />
                </View>
            )}

            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                snapPoints={snapPoints}
                enablePanDownToClose
                onChange={handleSheetChange}
                backdropComponent={renderBackdrop}
                backgroundStyle={styles.bottomSheetBackground}
                handleIndicatorStyle={styles.handleIndicator}
            >
                <BottomSheetView style={styles.sheetContent}>
                    <LinearGradient
                        colors={gradients.primaryVertical.colors}
                        start={gradients.primaryVertical.start}
                        end={gradients.primaryVertical.end}
                        style={styles.profileHeader}
                    >
                        <View style={styles.profileAvatarWrap}>
                            {sheetAvatarUrl ? (
                                <Image
                                    source={{ uri: sheetAvatarUrl }}
                                    style={styles.profileAvatar}
                                />
                            ) : (
                                <View style={styles.profileAvatarFallback}>
                                    <Text style={styles.profileAvatarText}>
                                        {sheetInitials}
                                    </Text>
                                </View>
                            )}
                        </View>

                        <Text style={styles.profileName}>{sheetName}</Text>
                        <Text style={styles.profileSub}>
                            {vm.selectedUserInfo?.premiumText || "Free"}
                        </Text>
                    </LinearGradient>

                    <View style={styles.infoCard}>
                        {vm.userInfoLoading ? (
                            <View style={styles.infoLoading}>
                                <ActivityIndicator size="small" color="#4F46E5" />
                                <Text style={styles.infoLoadingText}>
                                    Đang tải thông tin...
                                </Text>
                            </View>
                        ) : (
                            <>
                                <InfoRow
                                    icon="mail-outline"
                                    label="Email"
                                    value={vm.selectedUserInfo?.email || "-"}
                                />
                                <InfoRow
                                    icon="call-outline"
                                    label="Số điện thoại"
                                    value={vm.selectedUserInfo?.phoneNumber || "-"}
                                />
                                <InfoRow
                                    icon="person-outline"
                                    label="Giới tính"
                                    value={vm.selectedUserInfo?.genderText || "-"}
                                />
                                <InfoRow
                                    icon="calendar-outline"
                                    label="Ngày tham gia"
                                    value={vm.selectedUserInfo?.createdTime || "-"}
                                />
                                <InfoRow
                                    icon="star-outline"
                                    label="Gói tài khoản"
                                    value={vm.selectedUserInfo?.premiumText || "-"}
                                />
                            </>
                        )}
                    </View>

                    {vm.selectedMember ? (
                        <View style={styles.actionRow}>
                            <Pressable
                                onPress={() => vm.onPressPrivateChat(vm.selectedMember!)}
                                style={({ pressed }) => [
                                    styles.actionButton,
                                    styles.privateButton,
                                    pressed && styles.actionButtonPressed,
                                ]}
                            >
                                <Ionicons
                                    name="chatbubble-ellipses-outline"
                                    size={16}
                                    color="#4F46E5"
                                />
                                <Text style={styles.privateButtonText}>
                                    Nhắn tin riêng
                                </Text>
                            </Pressable>

                            {canRemoveMember ? (
                                <Pressable
                                    onPress={() => (vm as any).onPressRemoveMember(vm.selectedMember!)}
                                    style={({ pressed }) => [
                                        styles.actionButton,
                                        styles.deleteButton,
                                        pressed && styles.actionButtonPressed,
                                    ]}
                                >
                                    <Ionicons
                                        name="trash-outline"
                                        size={16}
                                        color="#DC2626"
                                    />
                                    <Text style={styles.deleteButtonText}>
                                        Xóa thành viên
                                    </Text>
                                </Pressable>
                            ) : null}

                            {/* <Pressable
                                onPress={() => vm.onPressCreateGroup(vm.selectedMember!)}
                                style={({ pressed }) => [
                                    styles.actionButton,
                                    styles.groupButton,
                                    pressed && styles.actionButtonPressed,
                                ]}
                            >
                                <Ionicons
                                    name="people-outline"
                                    size={16}
                                    color="#059669"
                                />
                                <Text style={styles.groupButtonText}>
                                    Tạo nhóm
                                </Text>
                            </Pressable> */}
                        </View>
                    ) : null}
                </BottomSheetView>
            </BottomSheet>
        </View>
    );
}

interface MemberListItemProps {
    member: ChatRoomParticipant;
    isLast: boolean;
    onPress: () => void;
    getAvatarUrl: (avatarSlug: string | null) => string | null;
    getInitials: (fullName: string) => string;
    userAdminId?: number;
}

function MemberListItem({
    member,
    isLast,
    onPress,
    getAvatarUrl,
    getInitials,
    userAdminId,
}: MemberListItemProps) {
    const avatarUrl = getAvatarUrl(member.avatarSlug);
    const initials = getInitials(member.fullName);
    const isOwner = userAdminId && member.id === userAdminId;

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.memberCard,
                pressed && styles.memberCardPressed,
                !isLast && styles.memberCardSpacing,
            ]}
            accessibilityRole="button"
        >
            <View style={styles.memberTopRow}>
                <View style={styles.memberContent}>
                    <View style={styles.avatarWrap}>
                        {avatarUrl ? (
                            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                        ) : (
                            <View style={styles.avatarFallback}>
                                <Text style={styles.avatarText}>{initials}</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.memberInfo}>
                        <View style={styles.memberNameRow}>
                            <Text
                                style={styles.memberName}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                            >
                                {member.fullName}
                            </Text>
                            {isOwner && (
                                <View style={styles.ownerBadge}>
                                    <Text style={styles.ownerBadgeText}>👑</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.memberSubText} numberOfLines={1}>
                            {isOwner ? "Trưởng nhóm" : "Nhấn để xem thông tin"}
                        </Text>
                    </View>
                </View>

                <Ionicons
                    name="chevron-forward"
                    size={18}
                    color="rgba(17,24,39,0.25)"
                />
            </View>
        </Pressable>
    );
}

function InfoRow({
    icon,
    label,
    value,
}: {
    icon: string;
    label: string;
    value: string;
}) {
    return (
        <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
                <Ionicons name={icon as any} size={18} color="#4F46E5" />
            </View>
            <View style={styles.infoTextWrap}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#F3F4F6" },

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

    searchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: "#FFFFFF",
        borderBottomWidth: 1,
        borderBottomColor: "rgba(17,24,39,0.06)",
    },

    searchInputWrapper: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        borderRadius: 10,
        paddingHorizontal: 12,
        height: 40,
    },

    searchIcon: { marginRight: 8 },

    searchInput: {
        flex: 1,
        fontSize: 14,
        color: "#111827",
        padding: 0,
    },

    countContainer: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },

    countText: {
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    listContent: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        flexGrow: 1,
    },

    memberCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.05)",
    },

    memberCardPressed: {
        opacity: 0.88,
    },

    memberCardSpacing: {
        marginBottom: 12,
    },

    memberTopRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    memberContent: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        marginRight: 12,
    },

    avatarWrap: {
        width: 48,
        height: 48,
        borderRadius: 24,
        overflow: "hidden",
        marginRight: 12,
    },

    avatar: {
        width: "100%",
        height: "100%",
    },

    avatarFallback: {
        width: "100%",
        height: "100%",
        backgroundColor: "#EDE9FE",
        alignItems: "center",
        justifyContent: "center",
    },

    avatarText: {
        fontSize: 16,
        fontWeight: "900",
        color: "#4F46E5",
    },

    memberInfo: {
        flex: 1,
        minWidth: 0,
    },

    memberNameRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },

    ownerBadge: {
        alignItems: "center",
        justifyContent: "center",
    },

    ownerBadgeText: {
        fontSize: 14,
    },

    memberName: {
        fontSize: 15,
        fontWeight: "700",
        color: "#111827",
    },

    memberSubText: {
        marginTop: 4,
        fontSize: 12,
        color: "rgba(17,24,39,0.48)",
        fontWeight: "500",
    },

    emptyContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 60,
    },

    emptyIcon: {
        marginBottom: 12,
    },

    emptyText: {
        fontSize: 16,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    footerLoader: {
        paddingVertical: 16,
        alignItems: "center",
    },

    loadingOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(255,255,255,0.5)",
        alignItems: "center",
        justifyContent: "center",
    },

    bottomSheetBackground: {
        backgroundColor: "#F8FAFC",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },

    handleIndicator: {
        backgroundColor: "rgba(17,24,39,0.18)",
        width: 44,
        height: 5,
    },

    sheetContent: {
        flex: 1,
        backgroundColor: "#F8FAFC",
        paddingBottom: 24,
    },

    profileHeader: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 24,
        alignItems: "center",
    },

    profileAvatarWrap: {
        width: 88,
        height: 88,
        borderRadius: 44,
        overflow: "hidden",
        marginBottom: 12,
        borderWidth: 3,
        borderColor: "rgba(255,255,255,0.35)",
    },

    profileAvatar: {
        width: "100%",
        height: "100%",
    },

    profileAvatarFallback: {
        width: "100%",
        height: "100%",
        backgroundColor: "rgba(255,255,255,0.22)",
        alignItems: "center",
        justifyContent: "center",
    },

    profileAvatarText: {
        fontSize: 28,
        fontWeight: "900",
        color: "#FFFFFF",
    },

    profileName: {
        fontSize: 20,
        fontWeight: "800",
        color: "#FFFFFF",
        textAlign: "center",
    },

    profileSub: {
        marginTop: 6,
        fontSize: 13,
        fontWeight: "600",
        color: "rgba(255,255,255,0.9)",
    },

    infoCard: {
        marginTop: -12,
        marginHorizontal: 16,
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 14,
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
    },

    infoLoading: {
        paddingVertical: 20,
        alignItems: "center",
        justifyContent: "center",
    },

    infoLoadingText: {
        marginTop: 10,
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 10,
    },

    infoIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    infoTextWrap: {
        flex: 1,
    },

    infoLabel: {
        fontSize: 12,
        color: "rgba(17,24,39,0.48)",
        fontWeight: "600",
    },

    infoValue: {
        marginTop: 2,
        fontSize: 14,
        color: "#111827",
        fontWeight: "700",
    },

    actionRow: {
        flexDirection: "row",
        marginTop: 16,
        marginHorizontal: 16,
        gap: 10,
    },

    actionButton: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderWidth: 1,
    },

    actionButtonPressed: {
        opacity: 0.85,
    },

    privateButton: {
        backgroundColor: "#EEF2FF",
        borderColor: "#C7D2FE",
    },

    privateButtonText: {
        color: "#4F46E5",
        fontSize: 14,
        fontWeight: "800",
    },

    deleteButton: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
    },

    deleteButtonText: {
        color: "#DC2626",
        fontSize: 14,
        fontWeight: "800",
    },

    groupButton: {
        backgroundColor: "#ECFDF5",
        borderColor: "#A7F3D0",
    },

    groupButtonText: {
        color: "#059669",
        fontSize: 14,
        fontWeight: "800",
    },
});
