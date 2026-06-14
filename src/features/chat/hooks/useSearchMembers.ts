import * as React from "react";
import { Alert } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import {
    getChatRoomParticipants,
    loadMoreChatMembers,
} from "../store/chatMembersSlice";
import type {
    ChatRoomParticipant,
    UserInfoChat,
} from "../types/member.types";
import { mediaUrl } from "../../../shared/config/media";
import {
    fetchPrivateRoom,
    fetchUserInfoChat,
    buildCreateGroupRoomWsPayload,
} from "../api/chatParticipantApi";
import { chatSocket } from "../socket/chatSocket";

export type UseSearchMembersScreenResult = {
    roomId: number | null;
    roomName: string;
    members: ChatRoomParticipant[];
    loading: boolean;
    loadingMore: boolean;
    error: string | null;
    totalCount: number;
    keyword: string;
    hasMore: boolean;

    setKeyword: (keyword: string) => void;
    loadMore: () => void;
    refresh: () => Promise<void>;

    onPressItem: (member: ChatRoomParticipant) => Promise<void>;
    onPressCreateGroup: (member: ChatRoomParticipant) => void;
    onPressPrivateChat: (member: ChatRoomParticipant) => Promise<void>;
    onPressRemoveMember: (member: ChatRoomParticipant) => Promise<void>;

    getAvatarUrl: (avatarSlug: string | null) => string | null;
    getInitials: (fullName: string) => string;

    selectedMember: ChatRoomParticipant | null;
    selectedUserInfo: UserInfoChat | null;
    userInfoLoading: boolean;

    isSheetOpen: boolean;
    openSheet: () => void;
    closeSheet: () => void;

    isAdmin: boolean;
    canManageGroup: boolean;
    userAdminId: number;
};

export function useSearchMembersScreen(): UseSearchMembersScreenResult {
    const route = useRoute();
    const navigation = useNavigation<any>();
    const dispatch = useAppDispatch();

    const routeParams = (route.params as any) ?? {};

    const roomId = routeParams.roomId ?? null;
    const roomName = routeParams.roomName ?? "Thành viên";
    const routeIsAdmin = !!routeParams.isAdmin;
    const routeCanManageGroup = !!routeParams.canManageGroup;
    const routeCurrentUserId = Number(routeParams.currentUserId ?? 0) || 0;
    const routeUserAdminId = Number(routeParams.userAdminId ?? 0) || 0;

    const authCurrentUserId = useAppSelector((s) => Number((s as any)?.auth?.user?.id ?? 0));
    const currentUserId = authCurrentUserId || routeCurrentUserId || 0;

    const isAdmin =
        routeIsAdmin ||
        (routeUserAdminId > 0 && currentUserId > 0 && routeUserAdminId === currentUserId);

    const canManageGroup = routeCanManageGroup || isAdmin;

    const chatMembers = useAppSelector((s) => (s as any).chatMembers ?? {});
    const {
        data = {},
        loading = false,
        loadingMore = false,
        error = null,
    } = chatMembers;

    const members: ChatRoomParticipant[] = data?.list ?? [];
    const totalCount = data?.totalCount ?? 0;
    const hasMore = !!data?.hasMore;

    const [keyword, setKeyword] = React.useState("");
    const [selectedMember, setSelectedMember] =
        React.useState<ChatRoomParticipant | null>(null);
    const [selectedUserInfo, setSelectedUserInfo] =
        React.useState<UserInfoChat | null>(null);
    const [userInfoLoading, setUserInfoLoading] = React.useState(false);
    const [isSheetOpen, setIsSheetOpen] = React.useState(false);

    const pageSize = 10;
    const currentPageRef = React.useRef(1);

    const openSheet = React.useCallback(() => {
        setIsSheetOpen(true);
    }, []);

    const closeSheet = React.useCallback(() => {
        setIsSheetOpen(false);
    }, []);

    const getAvatarUrl = React.useCallback((avatarSlug: string | null): string | null => {
        if (!avatarSlug) return null;
        return mediaUrl(avatarSlug);
    }, []);

    const getInitials = React.useCallback((fullName: string): string => {
        const clean = String(fullName ?? "").trim();
        if (!clean) return "U";
        const parts = clean.split(/\s+/).slice(0, 2);
        const initials = parts.map((p) => p?.[0]?.toUpperCase()).join("");
        return initials || clean[0]?.toUpperCase() || "U";
    }, []);

    const fetchMembers = React.useCallback(
        async (page: number, searchKeyword: string) => {
            if (!roomId) return;

            try {
                await dispatch(
                    getChatRoomParticipants({
                        id: roomId,
                        page,
                        pageSize,
                        keyword: searchKeyword,
                    }) as any
                );
            } catch (err) {
                console.error("Fetch members error:", err);
            }
        },
        [dispatch, roomId]
    );

    const refresh = React.useCallback(async () => {
        currentPageRef.current = 1;
        await fetchMembers(1, keyword);
    }, [fetchMembers, keyword]);

    const loadMore = React.useCallback(() => {
        if (loadingMore || !hasMore || members.length === 0) return;

        const nextPage = currentPageRef.current + 1;
        currentPageRef.current = nextPage;

        dispatch(loadMoreChatMembers() as any);
    }, [loadingMore, hasMore, members.length, dispatch]);

    const onPressCreateGroup = React.useCallback((member: ChatRoomParticipant) => {
        const targetUserId = member?.id;
        const targetName = member?.fullName ?? "Thành viên";

        if (!targetUserId) {
            Alert.alert("Thông báo", "Không tìm thấy người dùng để tạo nhóm.");
            return;
        }

        if (chatSocket.status !== WebSocket.OPEN) {
            Alert.alert("Thông báo", "Kết nối chat chưa sẵn sàng.");
            return;
        }

        const payload = buildCreateGroupRoomWsPayload({
            name: `Nhóm với ${targetName}`,
            userIds: [targetUserId],
        });

        const ok = chatSocket.send(payload);
        if (!ok) {
            Alert.alert("Thông báo", "Không thể gửi yêu cầu tạo nhóm.");
            return;
        }

        closeSheet();
    }, [closeSheet]);

    const onPressPrivateChat = React.useCallback(async (member: ChatRoomParticipant) => {
        const targetUserId = member?.id;

        if (!targetUserId) {
            Alert.alert("Thông báo", "Không tìm thấy người dùng để nhắn tin.");
            return;
        }

        try {
            const result = await fetchPrivateRoom(targetUserId);

            if (result.found && result.room?.id) {
                closeSheet();
                navigation.navigate("ChatPageScreens", {
                    roomId: result.room.id,
                });
                return;
            }

            closeSheet();
            navigation.navigate("PrivateCompose", {
                userIdTarget: targetUserId,
                fullName: member.fullName,
                avatarSlug: member.avatarSlug,
            });
        } catch (err) {
            console.error("onPressPrivateChat error:", err);
            Alert.alert("Thông báo", "Không thể mở cuộc trò chuyện riêng.");
        }
    }, [closeSheet, navigation]);

    const onPressRemoveMember = React.useCallback(async (member: ChatRoomParticipant) => {
        const targetUserId = Number(member?.id ?? 0);

        if (!roomId || !targetUserId) {
            Alert.alert("Thông báo", "Không tìm thấy thành viên để xóa.");
            return;
        }

        if (!canManageGroup) {
            Alert.alert("Thông báo", "Chỉ quản trị viên mới có thể xóa thành viên.");
            return;
        }

        if (currentUserId > 0 && targetUserId === currentUserId) {
            Alert.alert("Thông báo", "Bạn không thể tự xóa bản thân.");
            return;
        }

        if (chatSocket.status !== WebSocket.OPEN) {
            Alert.alert("Thông báo", "Kết nối chat chưa sẵn sàng.");
            return;
        }

        Alert.alert(
            "Xóa thành viên",
            `Bạn có chắc muốn xóa ${member.fullName} khỏi nhóm?`,
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "Xóa",
                    style: "destructive",
                    onPress: () => {
                        const ok = chatSocket.send({
                            type: "room_participants",
                            action: "remove",
                            chatRoomId: roomId,
                            participants: [{ userId: targetUserId }],
                        });

                        if (!ok) {
                            Alert.alert("Thông báo", "Không thể gửi yêu cầu xóa thành viên.");
                            return;
                        }

                        closeSheet();
                    },
                },
            ]
        );
    }, [roomId, canManageGroup, currentUserId, closeSheet]);

    const onPressItem = React.useCallback(async (member: ChatRoomParticipant) => {
        setSelectedMember(member);
        setSelectedUserInfo(null);
        setUserInfoLoading(true);
        openSheet();

        try {
            const data = await fetchUserInfoChat(member.id);
            setSelectedUserInfo(data);
        } catch (err) {
            console.error("fetchUserInfoChat error:", err);
            Alert.alert("Thông báo", "Không tải được thông tin người dùng.");
        } finally {
            setUserInfoLoading(false);
        }
    }, [openSheet]);

    React.useEffect(() => {
        if (!roomId) return;
        currentPageRef.current = 1;
        fetchMembers(1, "");
    }, [roomId, fetchMembers]);

    React.useEffect(() => {
        if (keyword === "") {
            currentPageRef.current = 1;
            fetchMembers(1, "");
            return;
        }

        const timer = setTimeout(() => {
            currentPageRef.current = 1;
            fetchMembers(1, keyword);
        }, 500);

        return () => clearTimeout(timer);
    }, [keyword, fetchMembers]);

    React.useEffect(() => {
        if (!roomId) return;

        const unsubscribe = chatSocket.subscribe((ws: any) => {
            try {
                const type = ws?.type;
                const payload = ws?.payload;

                if (!payload) return;

                if (type === "room_created" && payload?.id) {
                    navigation.navigate("ChatPageScreens", {
                        roomId: payload.id,
                    });
                    return;
                }

                const targetRoomId =
                    payload?.chatRoomId ??
                    payload?.roomId ??
                    payload?.id;

                if (Number(targetRoomId) !== Number(roomId)) return;

                if (
                    type === "add_room_participants" ||
                    type === "remove_room_participants" ||
                    type === "leave_room"
                ) {
                    refresh();
                    return;
                }

                if (type === "message") {
                    const contentType = payload?.content?.type;
                    const text = payload?.content?.text ?? "";

                    if (
                        contentType === "notify" &&
                        (
                            text.includes("đã thêm") ||
                            text.includes("đã xoá") ||
                            text.includes("đã rời khỏi nhóm")
                        )
                    ) {
                        refresh();
                    }
                }
            } catch (err) {
                console.error("SearchMembersScreen socket error:", err);
            }
        });

        return unsubscribe;
    }, [roomId, refresh, navigation]);

    return {
        roomId,
        roomName,
        members,
        loading: !!loading,
        loadingMore: !!loadingMore,
        error: error as string | null,
        totalCount,
        keyword,
        hasMore,

        setKeyword,
        loadMore,
        refresh,

        onPressItem,
        onPressCreateGroup,
        onPressPrivateChat,
        onPressRemoveMember,

        getAvatarUrl,
        getInitials,

        selectedMember,
        selectedUserInfo,
        userInfoLoading,

        isSheetOpen,
        openSheet,
        closeSheet,

        isAdmin,
        canManageGroup,
        userAdminId: routeUserAdminId,
    };
}