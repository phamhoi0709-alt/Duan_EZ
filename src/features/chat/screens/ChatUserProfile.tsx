import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    Pressable,
    ScrollView,
    Platform,
    Image,
    StatusBar,
    Switch,
    Modal,
    TextInput,
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    useWindowDimensions,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { mediaUrl } from "../../../shared/config/media";
import { useChatUserProfile } from "../hooks/useChatUserProfile";

type Props = {
    navigation?: any;
    route?: any;
};

type ActionIconBtnProps = {
    icon: string;
    label: string;
    danger?: boolean;
    onPress?: () => void;
    disabled?: boolean;
};

function ActionIconBtn({ icon, label, danger, onPress, disabled }: ActionIconBtnProps) {
    return (
        <Pressable
            onPress={disabled ? undefined : onPress}
            style={({ pressed }) => [
                styles.actionIconBtn,
                pressed && !disabled && styles.pressed,
                disabled && { opacity: 0.5 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <View style={[styles.actionIconCircle, danger && styles.actionIconCircleDanger]}>
                <Ionicons
                    name={icon as any}
                    size={18}
                    color={danger ? "#EF4444" : "rgba(17,24,39,0.85)"}
                />
            </View>
            <Text style={[styles.actionIconLabel, danger && styles.actionIconLabelDanger]}>
                {label}
            </Text>
        </Pressable>
    );
}

type RowItemProps = {
    icon: string;
    title: string;
    onPress?: () => void;
    disabled?: boolean;
};

function RowItem({ icon, title, onPress, disabled }: RowItemProps) {
    return (
        <Pressable
            onPress={disabled ? undefined : onPress}
            style={({ pressed }) => [
                styles.rowItem,
                pressed && !disabled && styles.pressed,
                disabled && { opacity: 0.5 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={title}
        >
            <View style={styles.rowLeft}>
                <Ionicons name={icon as any} size={20} color="rgba(17,24,39,0.75)" />
                <Text style={styles.rowTitle}>{title}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(17,24,39,0.35)" />
        </Pressable>
    );
}

type RowSwitchItemProps = {
    title: string;
    subtitle?: string;
    value: boolean;
    onValueChange?: (v: boolean) => void;
    disabled?: boolean;
};

function RowSwitchItem({
    title,
    subtitle,
    value,
    onValueChange,
    disabled,
}: RowSwitchItemProps) {
    return (
        <View style={[styles.rowSwitch, disabled && { opacity: 0.55 }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.rowSwitchTitle}>{title}</Text>
                {!!subtitle && <Text style={styles.rowSwitchSubtitle}>{subtitle}</Text>}
            </View>

            <Switch value={value} onValueChange={disabled ? undefined : onValueChange} />
        </View>
    );
}

type SelectMemberRowProps = {
    id: number;
    name: string;
    avatarUri?: string | null;
    checked: boolean;
    onPress: () => void;
};

function SelectMemberRow({
    name,
    avatarUri,
    checked,
    onPress,
}: SelectMemberRowProps) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.userPickRow, pressed && styles.pressed]}
        >
            <View style={styles.userPickLeft}>
                <View style={styles.userPickAvatar}>
                    {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={styles.userPickAvatarImg} />
                    ) : (
                        <Ionicons name="person-outline" size={18} color="rgba(17,24,39,0.55)" />
                    )}
                </View>

                <Text style={styles.userPickName} numberOfLines={1}>
                    {name}
                </Text>
            </View>

            <Ionicons
                name={checked ? "checkbox" : "square-outline"}
                size={22}
                color={checked ? "#4F46E5" : "rgba(17,24,39,0.35)"}
            />
        </Pressable>
    );
}

export default function ChatUserProfile({ navigation, route }: Props) {
    const vm = useChatUserProfile(route);
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    const roomType = String((vm as any)?.type ?? "").toUpperCase();
    const isForum = roomType === "FORUM";
    const isGroupLike = !vm.isPrivate;
    const memberCount = Number((vm as any)?.memberCount ?? 0);
    const canManageGroup = !!(vm as any)?.canManageGroup;

    const onOpenMembers =
        ((vm as any)?.onOpenMembers as undefined | (() => void)) ||
        ((vm as any)?.onViewMembers as undefined | (() => void));

    const restrictMessages = !!(vm as any)?.restrictMessages;

    const onToggleRestrict = React.useCallback((v: boolean) => {
        (vm as any)?.onToggleRestrictMessages?.(v);
    }, [vm]);

    const hasAdminHandlers =
        typeof (vm as any)?.onToggleAccessOpen === "function" ||
        typeof (vm as any)?.onToggleJoinByLink === "function" ||
        typeof (vm as any)?.onToggleRestrictMessages === "function";

    const sheetMaxHeight = Math.min(screenHeight * 0.86, 760);

    const confirmDisabled =
        vm.memberOptionsLoading || vm.busy || vm.selectedMemberIds.length === 0;

    const createGroupConfirmDisabled =
        vm.createGroupUsersLoading || vm.busy || vm.selectedCreateGroupUserIds.length === 0;

    const editRoomConfirmDisabled =
        vm.roomInfoUpdating ||
        vm.busy ||
        !String(vm.editRoomName ?? "").trim();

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
                        title={vm.isPrivate ? "Thông tin người dùng" : "Thông tin nhóm chat"}
                        leftSlot={
                            <Pressable
                                onPress={() => navigation?.goBack?.()}
                                style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.9 }]}
                                accessibilityRole="button"
                                accessibilityLabel="Quay lại"
                            >
                                <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                            </Pressable>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.profile}>
                    {/* <View style={styles.avatarContainer}> */}
                    <Pressable
                        disabled={!vm.canEditRoomInfo}
                        onPress={vm.onPickAvatarPress}
                        style={({ pressed }) => [
                            styles.avatarContainer,
                            pressed && vm.canEditRoomInfo && styles.pressed,
                        ]}
                    >
                        <View style={styles.avatarWrap}>
                            {vm.avatarUri ? (
                                <Image source={{ uri: vm.avatarUri }} style={styles.avatarImg} />
                            ) : (
                                <View style={styles.avatarFallback}>
                                    {isGroupLike ? (
                                        <Ionicons
                                            name="people-outline"
                                            size={28}
                                            color="rgba(17,24,39,0.55)"
                                        />
                                    ) : (
                                        <Text style={styles.avatarFallbackText}>{vm.initials}</Text>
                                    )}
                                </View>
                            )}
                        </View>

                        {vm.canEditRoomInfo && (
                            <Pressable
                                style={styles.editAvatarBtn}
                                onPress={vm.onPickAvatarPress}
                            >
                                <Ionicons name="add" size={16} color="#FFFFFF" />
                            </Pressable>
                        )}
                    </Pressable>

                    <Pressable
                        disabled={!vm.canEditRoomInfo}
                        onPress={() => vm.setEditNameModalVisible?.(true)}
                        style={({ pressed }) => [
                            styles.nameRow,
                            pressed && vm.canEditRoomInfo && styles.pressed,
                        ]}
                    >
                        <Text style={styles.fullName}>{vm.fullName}</Text>

                        {vm.canEditRoomInfo && (
                            <View style={styles.editNameBtn}>
                                <Ionicons
                                    name="create-outline"
                                    size={16}
                                    color="#4F46E5"
                                />
                            </View>
                        )}
                    </Pressable>

                    {/* {isGroupLike && (
                        <View style={styles.memberRow}>
                            <Ionicons
                                name="people-outline"
                                size={16}
                                color="rgba(17,24,39,0.55)"
                            />
                            <Text style={styles.subtitle}>
                                {memberCount} người
                            </Text>
                        </View>
                    )} */}
                </View>

                {vm.isPrivate ? (
                    <>
                        <View style={styles.actionIconsRow}>
                            <ActionIconBtn
                                icon={vm.muted ? "notifications-off-outline" : "notifications-outline"}
                                label={vm.muted ? "Bật thông báo" : "Tắt thông báo"}
                                onPress={vm.onToggleMute}
                                disabled={vm.busy}
                            />

                            <ActionIconBtn
                                icon="people-outline"
                                label="Tạo nhóm"
                                onPress={vm.onCreateGroupWithUser}
                                disabled={vm.busy}
                            />
                        </View>

                        <View style={styles.card}>
                            <View style={styles.divider} />
                        </View>

                        <Text style={styles.sectionTitle}>Ghi chú</Text>
                        <View style={styles.card}>
                            <RowItem
                                icon="document-text-outline"
                                title="Thêm ghi chú"
                                onPress={() => {
                                    navigation.navigate("AddNote", {
                                        contactId: vm.userId,
                                        email: (vm as any)?.email ?? undefined,
                                        fullName: vm.fullName,
                                    });
                                }}
                                disabled={vm.busy || !vm.userId}
                            />
                        </View>

                        <Text style={styles.sectionTitle}>Thư viện</Text>
                        <View style={styles.card}>
                            <RowItem
                                icon="image-outline"
                                title="Ảnh"
                                onPress={vm.onOpenMedia}
                                disabled={vm.busy}
                            />
                            <View style={styles.divider} />
                            <RowItem
                                icon="document-text-outline"
                                title="File"
                                onPress={vm.onOpenFiles}
                                disabled={vm.busy}
                            />
                            <View style={styles.divider} />
                            <RowItem
                                icon="link-outline"
                                title="Link"
                                onPress={vm.onOpenLinks}
                                disabled={vm.busy}
                            />
                        </View>

                        <View style={{ height: 22 }} />
                    </>
                ) : (
                    <>
                        <View style={styles.actionIconsRow}>
                            <ActionIconBtn
                                icon={vm.muted ? "notifications-off-outline" : "notifications-outline"}
                                label={vm.muted ? "Bật thông báo" : "Tắt thông báo"}
                                onPress={vm.onToggleMute}
                                disabled={vm.busy}
                            />

                            <ActionIconBtn
                                icon="ban-outline"
                                label={isForum ? "Rời khỏi forum" : "Rời nhóm"}
                                danger
                                onPress={vm.onLeaveChat}
                                disabled={vm.busy}
                            />
                        </View>

                        {canManageGroup && (
                            <>
                                <Text style={styles.sectionTitle}>Quản trị</Text>
                                <View style={styles.card}>
                                    <View style={styles.divider} />
                                    <RowSwitchItem
                                        title="Hạn chế tin nhắn"
                                        subtitle="Chỉ có trưởng nhóm và phó nhóm được gửi tin nhắn"
                                        value={restrictMessages}
                                        onValueChange={onToggleRestrict}
                                        disabled={!hasAdminHandlers || vm.restrictMessagesUpdating}
                                    />
                                </View>
                            </>
                        )}

                        <Text style={styles.sectionTitle}>Hành động</Text>
                        <View style={styles.card}>
                            {/* {vm.canEditRoomInfo && (
                                <>
                                    <RowItem
                                        icon="create-outline"
                                        title="Sửa tên và ảnh nhóm"
                                        onPress={vm.onOpenEditRoomInfo}
                                        disabled={vm.busy || vm.roomInfoUpdating}
                                    />
                                    <View style={styles.divider} />
                                </>
                            )} */}

                            <RowItem
                                icon="person-add-outline"
                                title="Thêm thành viên"
                                onPress={vm.openAddMemberSheet}
                                disabled={vm.busy}
                            />
                            <View style={styles.divider} />
                            <RowItem
                                icon="people-outline"
                                title="Xem thành viên"
                                onPress={onOpenMembers}
                                disabled={vm.busy || !onOpenMembers}
                            />
                            <View style={styles.divider} />
                        </View>

                        <Text style={styles.sectionTitle}>Thư viện</Text>
                        <View style={styles.card}>
                            <RowItem
                                icon="image-outline"
                                title="Ảnh"
                                onPress={() => {
                                    navigation.navigate("ChatRoomResourcesScreen", {
                                        roomId: vm.roomId,
                                        initialType: "media_image",
                                        roomName: "Ảnh",
                                    });
                                }}
                                disabled={vm.busy}
                            />
                            <View style={styles.divider} />

                            {/* <RowItem
                                icon="document-text-outline"
                                title="File"
                                onPress={() =>
                                    navigation.navigate("ChatRoomResourcesScreen", {
                                        roomId: vm.roomId,
                                        initialType: "file",
                                        roomName: "File",
                                    })
                                }
                                disabled={vm.busy}
                            />
                            <View style={styles.divider} /> */}

                            <RowItem
                                icon="link-outline"
                                title="Link"
                                onPress={() =>
                                    navigation.navigate("ChatRoomResourcesScreen", {
                                        roomId: vm.roomId,
                                        initialType: "link",
                                        roomName: "Link",
                                    })
                                }
                                disabled={vm.busy}
                            />
                        </View>

                        <View style={{ height: 22 }} />
                    </>
                )}
            </ScrollView>

            <Modal
                visible={vm.addMemberSheetOpen}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={vm.closeAddMemberSheet}
            >
                <View style={styles.sheetOverlay}>
                    <Pressable style={styles.sheetBackdrop} onPress={vm.closeAddMemberSheet} />

                    <KeyboardAvoidingView
                        behavior={Platform.OS === "ios" ? "padding" : "height"}
                        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
                    >
                        <View
                            style={[
                                styles.sheetCard,
                                {
                                    maxHeight: sheetMaxHeight,
                                    paddingBottom: Math.max(insets.bottom, 16),
                                },
                            ]}
                        >
                            <View style={styles.sheetHandle} />
                            <Text style={styles.sheetTitle}>Thêm thành viên</Text>

                            <View style={styles.sheetBody}>
                                <View style={styles.sheetSearchWrap}>
                                    <Ionicons
                                        name="search"
                                        size={16}
                                        color="rgba(17,24,39,0.45)"
                                        style={{ marginRight: 8 }}
                                    />
                                    <TextInput
                                        value={vm.memberKeyword}
                                        onChangeText={vm.setMemberKeyword}
                                        placeholder="Tìm theo tên hoặc email"
                                        placeholderTextColor="rgba(17,24,39,0.35)"
                                        style={styles.sheetSearchInput}
                                        returnKeyType="search"
                                    />
                                </View>

                                <View style={styles.sheetListWrap}>
                                    {vm.memberOptionsLoading ? (
                                        <View style={styles.sheetLoadingWrap}>
                                            <ActivityIndicator color="#4F46E5" />
                                            <Text style={styles.sheetLoadingText}>
                                                Đang tải danh sách người dùng...
                                            </Text>
                                        </View>
                                    ) : (
                                        <FlatList
                                            data={vm.memberOptions}
                                            keyExtractor={(item: any) => String(item.id)}
                                            renderItem={({ item }: any) => (
                                                <SelectMemberRow
                                                    id={Number(item.id)}
                                                    name={String(item.fullName ?? "")}
                                                    avatarUri={item.slug ? mediaUrl(item.slug) : null}
                                                    checked={vm.selectedMemberIds.includes(Number(item.id))}
                                                    onPress={() => vm.toggleSelectMember(Number(item.id))}
                                                />
                                            )}
                                            keyboardShouldPersistTaps="handled"
                                            showsVerticalScrollIndicator={false}
                                            onEndReachedThreshold={0.3}
                                            onEndReached={() => {
                                                vm.onLoadMoreMembers?.();
                                            }}
                                            contentContainerStyle={[
                                                styles.sheetListContent,
                                                !vm.memberOptions.length && styles.sheetListContentEmpty,
                                            ]}
                                            ListEmptyComponent={
                                                <View style={styles.sheetEmptyWrap}>
                                                    <Text style={styles.sheetEmptyText}>
                                                        Không có người dùng phù hợp
                                                    </Text>
                                                </View>
                                            }
                                            ListFooterComponent={
                                                vm.memberLoadingMore ? (
                                                    <View style={styles.sheetLoadMoreWrap}>
                                                        <ActivityIndicator size="small" color="#4F46E5" />
                                                        <Text style={styles.sheetLoadMoreText}>
                                                            Đang tải thêm...
                                                        </Text>
                                                    </View>
                                                ) : (
                                                    <View style={{ height: 8 }} />
                                                )
                                            }
                                        />
                                    )}
                                </View>
                            </View>

                            <View style={styles.sheetBottomActions}>
                                <Pressable
                                    onPress={vm.closeAddMemberSheet}
                                    style={({ pressed }) => [
                                        styles.sheetGhostBtn,
                                        pressed && { opacity: 0.8 },
                                    ]}
                                >
                                    <Text style={styles.sheetGhostBtnText}>Huỷ</Text>
                                </Pressable>

                                <Pressable
                                    onPress={confirmDisabled ? undefined : vm.confirmAddMembers}
                                    style={({ pressed }) => [
                                        styles.sheetPrimaryBtn,
                                        confirmDisabled && styles.sheetPrimaryBtnDisabled,
                                        pressed && !confirmDisabled && { opacity: 0.88 },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.sheetPrimaryBtnText,
                                            confirmDisabled && styles.sheetPrimaryBtnTextDisabled,
                                        ]}
                                    >
                                        Xác nhận ({vm.selectedMemberIds.length})
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>

            <Modal
                visible={vm.createGroupSheetOpen}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={vm.closeCreateGroupSheet}
            >
                <View style={styles.sheetOverlay}>
                    <Pressable style={styles.sheetBackdrop} onPress={vm.closeCreateGroupSheet} />

                    <KeyboardAvoidingView
                        behavior={Platform.OS === "ios" ? "padding" : "height"}
                        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
                    >
                        <View
                            style={[
                                styles.sheetCard,
                                {
                                    maxHeight: sheetMaxHeight,
                                    paddingBottom: Math.max(insets.bottom, 16),
                                },
                            ]}
                        >
                            <View style={styles.sheetHandle} />
                            <Text style={styles.sheetTitle}>Tạo nhóm</Text>

                            <View style={styles.sheetBody}>
                                <View style={styles.sheetSearchWrap}>
                                    <Ionicons
                                        name="search"
                                        size={16}
                                        color="rgba(17,24,39,0.45)"
                                        style={{ marginRight: 8 }}
                                    />
                                    <TextInput
                                        value={vm.createGroupKeyword}
                                        onChangeText={vm.setCreateGroupKeyword}
                                        placeholder="Tìm người để thêm vào nhóm"
                                        placeholderTextColor="rgba(17,24,39,0.35)"
                                        style={styles.sheetSearchInput}
                                        returnKeyType="search"
                                    />
                                </View>

                                <View style={styles.sheetListWrap}>
                                    {vm.createGroupUsersLoading ? (
                                        <View style={styles.sheetLoadingWrap}>
                                            <ActivityIndicator color="#4F46E5" />
                                            <Text style={styles.sheetLoadingText}>
                                                Đang tải danh sách người dùng...
                                            </Text>
                                        </View>
                                    ) : (
                                        <FlatList
                                            data={vm.createGroupUserOptions}
                                            keyExtractor={(item: any) => String(item.id)}
                                            renderItem={({ item }: any) => (
                                                <SelectMemberRow
                                                    id={Number(item.id)}
                                                    name={String(item.fullName ?? "")}
                                                    avatarUri={item.slug ? mediaUrl(item.slug) : null}
                                                    checked={vm.selectedCreateGroupUserIds.includes(Number(item.id))}
                                                    onPress={() => vm.toggleSelectCreateGroupUser(Number(item.id))}
                                                />
                                            )}
                                            keyboardShouldPersistTaps="handled"
                                            showsVerticalScrollIndicator={false}
                                            onEndReachedThreshold={0.3}
                                            onEndReached={() => {
                                                vm.onLoadMoreCreateGroupUsers?.();
                                            }}
                                            contentContainerStyle={[
                                                styles.sheetListContent,
                                                !vm.createGroupUserOptions.length &&
                                                styles.sheetListContentEmpty,
                                            ]}
                                            ListEmptyComponent={
                                                <View style={styles.sheetEmptyWrap}>
                                                    <Text style={styles.sheetEmptyText}>
                                                        Không có người dùng phù hợp
                                                    </Text>
                                                </View>
                                            }
                                            ListFooterComponent={
                                                vm.createGroupUsersLoadingMore ? (
                                                    <View style={styles.sheetLoadMoreWrap}>
                                                        <ActivityIndicator size="small" color="#4F46E5" />
                                                        <Text style={styles.sheetLoadMoreText}>
                                                            Đang tải thêm...
                                                        </Text>
                                                    </View>
                                                ) : (
                                                    <View style={{ height: 8 }} />
                                                )
                                            }
                                        />
                                    )}
                                </View>
                            </View>

                            <View style={styles.sheetBottomActions}>
                                <Pressable
                                    onPress={vm.closeCreateGroupSheet}
                                    style={({ pressed }) => [
                                        styles.sheetGhostBtn,
                                        pressed && { opacity: 0.8 },
                                    ]}
                                >
                                    <Text style={styles.sheetGhostBtnText}>Huỷ</Text>
                                </Pressable>

                                <Pressable
                                    onPress={
                                        createGroupConfirmDisabled
                                            ? undefined
                                            : vm.confirmCreateGroupWithUsers
                                    }
                                    style={({ pressed }) => [
                                        styles.sheetPrimaryBtn,
                                        createGroupConfirmDisabled && styles.sheetPrimaryBtnDisabled,
                                        pressed && !createGroupConfirmDisabled && { opacity: 0.88 },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.sheetPrimaryBtnText,
                                            createGroupConfirmDisabled &&
                                            styles.sheetPrimaryBtnTextDisabled,
                                        ]}
                                    >
                                        Tạo nhóm ({vm.selectedCreateGroupUserIds.length})
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>

            <Modal
                visible={!!(vm as any)?.canEditRoomInfo && (vm as any)?.editRoomNameModalVisible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => vm.setEditNameModalVisible?.(false)}
            >
                <View style={styles.editNameModalOverlay}>
                    <View style={styles.editNameModalCard}>
                        <Text style={styles.editNameModalTitle}>Đổi tên nhóm</Text>

                        <View style={styles.editNameInputWrap}>
                            <Ionicons
                                name="create-outline"
                                size={16}
                                color="rgba(17,24,39,0.45)"
                                style={{ marginRight: 8 }}
                            />
                            <TextInput
                                value={vm.editRoomName}
                                onChangeText={vm.setEditRoomName}
                                placeholder="Nhập tên nhóm mới"
                                placeholderTextColor="rgba(17,24,39,0.35)"
                                style={styles.editNameInput}
                                maxLength={100}
                                autoFocus
                            />
                        </View>

                        <View style={styles.editNameModalActions}>
                            <Pressable
                                onPress={() => vm.setEditNameModalVisible?.(false)}
                                style={({ pressed }) => [
                                    styles.editNameModalCancelBtn,
                                    pressed && { opacity: 0.8 },
                                ]}
                            >
                                <Text style={styles.editNameModalCancelText}>Huỷ</Text>
                            </Pressable>

                            <Pressable
                                onPress={async () => {
                                    const name = vm.editRoomName?.trim();
                                    if (!name) return;
                                    vm.setEditNameModalVisible?.(false);
                                    await (vm as any).confirmEditRoomInfo?.();
                                }}
                                style={({ pressed }) => [
                                    styles.editNameModalSaveBtn,
                                    pressed && { opacity: 0.88 },
                                ]}
                            >
                                <Text style={styles.editNameModalSaveText}>Lưu</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={vm.editRoomSheetOpen}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={vm.closeEditRoomSheet}
            >
                <View style={styles.sheetOverlay}>
                    <Pressable style={styles.sheetBackdrop} onPress={vm.closeEditRoomSheet} />

                    <KeyboardAvoidingView
                        behavior={Platform.OS === "ios" ? "padding" : "padding"}
                        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
                    >
                        <View
                            style={[
                                styles.sheetCard,
                                {
                                    maxHeight: sheetMaxHeight,
                                    paddingBottom: Math.max(insets.bottom, 16),
                                },
                            ]}
                        >
                            <View style={styles.sheetHandle} />
                            <Text style={styles.sheetTitle}>Chỉnh sửa nhóm</Text>

                            <View style={styles.sheetBody}>
                                <View style={styles.editPreviewWrap}>
                                    <View style={styles.editPreviewAvatar}>
                                        {vm.editRoomPreviewUri ? (
                                            <Image
                                                source={{ uri: vm.editRoomPreviewUri }}
                                                style={styles.editPreviewAvatarImg}
                                            />
                                        ) : (
                                            <View style={styles.editPreviewAvatarFallback}>
                                                <Ionicons
                                                    name="people-outline"
                                                    size={24}
                                                    color="rgba(17,24,39,0.55)"
                                                />
                                            </View>
                                        )}
                                    </View>

                                    <Text style={styles.editPreviewName}>
                                        {vm.editRoomName || "Tên nhóm"}
                                    </Text>

                                    {/* {!!vm.editRoomPickedImageName && (
                                        <Text style={styles.editPickedName} numberOfLines={1}>
                                            Ảnh đã chọn: {vm.editRoomPickedImageName}
                                        </Text>
                                    )} */}
                                </View>

                                <Text style={styles.inputLabel}>Tên nhóm</Text>
                                <View style={styles.sheetSearchWrap}>
                                    <Ionicons
                                        name="create-outline"
                                        size={16}
                                        color="rgba(17,24,39,0.45)"
                                        style={{ marginRight: 8 }}
                                    />
                                    <TextInput
                                        value={vm.editRoomName}
                                        onChangeText={vm.setEditRoomName}
                                        placeholder="Nhập tên nhóm"
                                        placeholderTextColor="rgba(17,24,39,0.35)"
                                        style={styles.sheetSearchInput}
                                        maxLength={100}
                                    />
                                </View>

                                <Text style={styles.inputLabel}>Ảnh nhóm</Text>
                                <Pressable
                                    onPress={vm.pickEditRoomImageFromLibrary}
                                    style={({ pressed }) => [
                                        styles.imageActionBtn,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Ionicons name="images-outline" size={16} color="#4F46E5" />
                                    <Text style={styles.imageActionBtnText}>Chọn ảnh</Text>
                                </Pressable>

                                {/* <View style={styles.sheetSearchWrap}>
                                    <Ionicons
                                        name="image-outline"
                                        size={16}
                                        color="rgba(17,24,39,0.45)"
                                        style={{ marginRight: 8 }}
                                    />
                                    <TextInput
                                        value={vm.editRoomImageSlug}
                                        onChangeText={vm.setEditRoomImageSlug}
                                        placeholder="Nhập imageSlug hoặc URL ảnh"
                                        placeholderTextColor="rgba(17,24,39,0.35)"
                                        style={styles.sheetSearchInput}
                                        autoCapitalize="none"
                                    />
                                </View> */}
                            </View>

                            <View style={styles.sheetBottomActions}>
                                <Pressable
                                    onPress={vm.closeEditRoomSheet}
                                    style={({ pressed }) => [
                                        styles.sheetGhostBtn,
                                        pressed && { opacity: 0.8 },
                                    ]}
                                >
                                    <Text style={styles.sheetGhostBtnText}>Huỷ</Text>
                                </Pressable>

                                <Pressable
                                    onPress={
                                        editRoomConfirmDisabled
                                            ? undefined
                                            : vm.confirmEditRoomInfo
                                    }
                                    style={({ pressed }) => [
                                        styles.sheetPrimaryBtn,
                                        editRoomConfirmDisabled && styles.sheetPrimaryBtnDisabled,
                                        pressed && !editRoomConfirmDisabled && { opacity: 0.88 },
                                    ]}
                                >
                                    {vm.roomInfoUpdating ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <Text
                                            style={[
                                                styles.sheetPrimaryBtnText,
                                                editRoomConfirmDisabled &&
                                                styles.sheetPrimaryBtnTextDisabled,
                                            ]}
                                        >
                                            Lưu thay đổi
                                        </Text>
                                    )}
                                </Pressable>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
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

    content: {
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 20,
    },

    backBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    profile: {
        alignItems: "center",
        gap: 8,
        paddingVertical: 14,
    },

    avatarContainer: {
        alignItems: "center",
        justifyContent: "center",
    },

    avatarWrap: {
        width: 84,
        height: 84,
        borderRadius: 42,
        overflow: "hidden",
        backgroundColor: "#EDE9FE",
        alignItems: "center",
        justifyContent: "center",
    },

    editAvatarBtn: {
        position: "absolute",
        bottom: -2,
        right: -2,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: "#FFFFFF",
    },

    nameRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    editNameBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
    },

    avatarImg: { width: "100%", height: "100%" },
    avatarFallback: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    avatarFallbackText: { fontSize: 24, fontWeight: "900", color: "#111827" },

    fullName: { fontSize: 18, fontWeight: "800", color: "#111827" },

    memberRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginTop: 2,
    },
    subtitle: { fontSize: 13, color: "rgba(17,24,39,0.55)" },

    editRoomBtn: {
        marginTop: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: "#EEF2FF",
        alignSelf: "center",
    },
    editRoomBtnText: {
        fontSize: 13,
        fontWeight: "700",
        color: "#4F46E5",
    },

    editNameModalOverlay: {
        flex: 1,
        backgroundColor: "rgba(15,23,42,0.35)",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 24,
    },
    editNameModalCard: {
        width: "100%",
        maxWidth: 320,
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 20,
    },
    editNameModalTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
        marginBottom: 16,
        textAlign: "center",
    },
    editNameInputWrap: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 48,
        marginBottom: 16,
    },
    editNameInput: {
        flex: 1,
        fontSize: 15,
        color: "#111827",
        padding: 0,
    },
    editNameModalActions: {
        flexDirection: "row",
        gap: 10,
    },
    editNameModalCancelBtn: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    editNameModalCancelText: {
        color: "#334155",
        fontWeight: "800",
        fontSize: 14,
    },
    editNameModalSaveBtn: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
    },
    editNameModalSaveText: {
        color: "#FFFFFF",
        fontWeight: "800",
        fontSize: 14,
    },

    actionIconsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 10,
        paddingVertical: 10,
        marginBottom: 8,
    },

    actionIconBtn: {
        flex: 1,
        alignItems: "center",
        gap: 6,
    },

    actionIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.06)",
    },
    actionIconCircleDanger: {
        borderColor: "rgba(239,68,68,0.25)",
        backgroundColor: "rgba(239,68,68,0.06)",
    },

    actionIconLabel: {
        fontSize: 12,
        fontWeight: "700",
        color: "rgba(17,24,39,0.65)",
        textAlign: "center",
        lineHeight: 14,
    },
    actionIconLabelDanger: { color: "rgba(239,68,68,0.95)" },

    sectionTitle: {
        marginTop: 14,
        marginBottom: 8,
        fontSize: 13,
        fontWeight: "800",
        color: "rgba(17,24,39,0.55)",
    },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.06)",
        overflow: "hidden",
    },

    rowItem: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    rowLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
    rowTitle: { fontSize: 14, fontWeight: "700", color: "rgba(17,24,39,0.88)" },

    rowSwitch: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },
    rowSwitchTitle: { fontSize: 14, fontWeight: "800", color: "rgba(17,24,39,0.88)" },
    rowSwitchSubtitle: {
        marginTop: 2,
        fontSize: 12.5,
        color: "rgba(17,24,39,0.55)",
        lineHeight: 16,
    },

    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: "rgba(17,24,39,0.08)",
        marginLeft: 14,
    },

    pressed: Platform.select({
        ios: { opacity: 0.86 },
        android: { opacity: 0.95 },
        default: { opacity: 0.9 },
    }),

    sheetOverlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(15,23,42,0.22)",
    },
    sheetBackdrop: {
        ...StyleSheet.absoluteFill,
    },
    sheetCard: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 16,
        paddingTop: 10,
    },
    sheetHandle: {
        alignSelf: "center",
        width: 42,
        height: 5,
        borderRadius: 999,
        backgroundColor: "rgba(17,24,39,0.14)",
        marginBottom: 12,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
        marginBottom: 12,
    },

    sheetBody: {
        flexShrink: 1,
        minHeight: 0,
    },

    inputLabel: {
        marginBottom: 8,
        fontSize: 13,
        fontWeight: "700",
        color: "#334155",
    },

    helperText: {
        fontSize: 12,
        lineHeight: 17,
        color: "rgba(17,24,39,0.55)",
        marginBottom: 10,
    },

    editPreviewWrap: {
        alignItems: "center",
        marginBottom: 16,
    },
    editPreviewAvatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        overflow: "hidden",
        backgroundColor: "#EDE9FE",
        marginBottom: 10,
    },
    editPreviewAvatarImg: {
        width: "100%",
        height: "100%",
    },
    editPreviewAvatarFallback: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    editPreviewName: {
        fontSize: 15,
        fontWeight: "800",
        color: "#111827",
        textAlign: "center",
    },
    editPickedName: {
        marginTop: 6,
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    imageActionRow: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 12,
    },
    imageActionBtn: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#EEF2FF",
        borderWidth: 1,
        borderColor: "#C7D2FE",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    imageActionBtnText: {
        fontSize: 13,
        fontWeight: "700",
        color: "#4F46E5",
    },

    sheetSearchWrap: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        marginBottom: 12,
    },
    sheetSearchInput: {
        flex: 1,
        fontSize: 14,
        color: "#111827",
        paddingVertical: 0,
    },

    sheetListWrap: {
        minHeight: 180,
        maxHeight: 420,
    },
    sheetListContent: {
        paddingBottom: 4,
    },
    sheetListContentEmpty: {
        flexGrow: 1,
        justifyContent: "center",
    },

    sheetLoadingWrap: {
        minHeight: 220,
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },
    sheetLoadingText: {
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    sheetLoadMoreWrap: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 12,
    },
    sheetLoadMoreText: {
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    userPickRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "rgba(17,24,39,0.08)",
    },
    userPickLeft: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
        minWidth: 0,
        gap: 10,
    },
    userPickAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "#EDE9FE",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    userPickAvatarImg: {
        width: "100%",
        height: "100%",
    },
    userPickName: {
        flex: 1,
        fontSize: 14,
        fontWeight: "700",
        color: "#111827",
    },

    sheetEmptyWrap: {
        paddingVertical: 28,
        alignItems: "center",
        justifyContent: "center",
    },
    sheetEmptyText: {
        fontSize: 14,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
    },

    sheetBottomActions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "rgba(17,24,39,0.08)",
    },
    sheetGhostBtn: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    sheetGhostBtnText: {
        color: "#334155",
        fontWeight: "800",
        fontSize: 14,
    },
    sheetPrimaryBtn: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
    },
    sheetPrimaryBtnDisabled: {
        backgroundColor: "#C7D2FE",
    },
    sheetPrimaryBtnText: {
        color: "#FFFFFF",
        fontWeight: "800",
        fontSize: 14,
    },
    sheetPrimaryBtnTextDisabled: {
        color: "#EEF2FF",
    },
});
