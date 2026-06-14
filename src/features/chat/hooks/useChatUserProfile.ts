import * as React from "react";
import { PermissionsAndroid, Platform, Alert } from "react-native";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import { useNavigation } from "@react-navigation/native";
import { useDialog } from "../../../shared/components/ui/dialog/DialogComponent";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ChatStackParamList } from "../../../app/navigation/types/ChatStackParamList";

import {
    patchMuteChatRoomParticipant,
    buildCreateGroupRoomWsPayload,
} from "../api/chatParticipantApi";
import { useChatSocket } from "../socket/ChatSocketProvider";
import { http } from "../../../shared/services/api/client";
import { fetchCreateGroupUsersPaginated } from "../api/chatMembersApi";
import { uploadMultipleFiles } from "../../../shared/config/media";

type RouteLike = { params?: any } | undefined;

export type ChatProfileType =
    | "PRIVATE"
    | "GROUP"
    | "COMMUNITY"
    // | "FORUM"
    | "SYSTEM"
    | string;

export type SelectableChatUser = {
    id: number;
    fullName: string;
    email: string | null;
    phoneNumber: string | null;
    gender: number | null;
    genderText: string | null;
    createdTime: string | null;
    premium: number | null;
    premiumText: string | null;
    slug: string | null;
    birthday: string | null;
};

export type PaginatedChatUsersPayload = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: SelectableChatUser[];
};

export async function fetchChatParticipantUsersPaginated(params: {
    roomId: number;
    page?: number;
    pageSize?: number;
    name?: string;
}) {
    const res = await http.get<{
        code: number;
        message: string;
        payload: PaginatedChatUsersPayload;
    }>(`/api/community/chat-room-participant/${params.roomId}/users/available/paginated`, {
        params: {
            page: params.page ?? 1,
            pageSize: params.pageSize ?? 20,
            name: params.name ?? "",
        },
    });

    return res.data.payload;
}

export type UseChatUserProfileResult = {
    fullName: string;
    subtitle: string;
    type: ChatProfileType;
    avatarUri: string | null;
    isMute: boolean | null;
    roomId: number | null;
    userId: number | null;
    userAdminId: number | null;
    currentUserId: number | null;
    memberCount: number;
    isPrivate: boolean;
    isGroup: boolean;
    isAdmin: boolean;
    canManageGroup: boolean;
    canEditRoomInfo: boolean;

    initials: string;

    muted: boolean;
    busy: boolean;

    accessOpen: boolean;
    joinByLink: boolean;
    restrictMessages: boolean;
    restrictMessagesUpdating: boolean;
    roomInfoUpdating: boolean;

    setMuted: (v: boolean) => void;

    onToggleMute: () => Promise<void>;
    onReport: () => Promise<void>;
    onLeaveChat: () => Promise<void>;
    onPin: () => Promise<void>;
    onCreateGroupWithUser: () => Promise<void>;
    onSearchInConversation: () => Promise<void>;
    onOpenPinnedMessages: () => Promise<void>;
    onOpenMedia: () => Promise<void>;
    onOpenFiles: () => Promise<void>;
    onOpenLinks: () => Promise<void>;
    onOpenMembers: () => void;
    onOpenEditRoomInfo: () => Promise<void>;

    onToggleAccessOpen?: (v: boolean) => Promise<void>;
    onToggleJoinByLink?: (v: boolean) => Promise<void>;
    onToggleRestrictMessages?: (v: boolean) => Promise<void>;

    addMemberSheetOpen: boolean;
    memberOptions: SelectableChatUser[];
    memberOptionsLoading: boolean;
    memberLoadingMore: boolean;
    memberHasMore: boolean;
    memberKeyword: string;
    setMemberKeyword: (v: string) => void;
    selectedMemberIds: number[];
    openAddMemberSheet: () => Promise<void>;
    closeAddMemberSheet: () => void;
    toggleSelectMember: (userId: number) => void;
    confirmAddMembers: () => Promise<void>;
    onLoadMoreMembers: () => Promise<void>;
    reloadMemberOptions: () => Promise<void>;

    createGroupSheetOpen: boolean;
    createGroupUserOptions: SelectableChatUser[];
    createGroupUsersLoading: boolean;
    createGroupUsersLoadingMore: boolean;
    createGroupUsersHasMore: boolean;
    createGroupKeyword: string;
    setCreateGroupKeyword: (v: string) => void;
    selectedCreateGroupUserIds: number[];
    openCreateGroupSheet: () => Promise<void>;
    closeCreateGroupSheet: () => void;
    toggleSelectCreateGroupUser: (userId: number) => void;
    confirmCreateGroupWithUsers: () => Promise<void>;
    onLoadMoreCreateGroupUsers: () => Promise<void>;

    editRoomSheetOpen: boolean;
    editRoomName: string;
    editRoomNameModalVisible: boolean;
    setEditRoomName: (v: string) => void;
    setEditNameModalVisible: ((v: boolean) => void) | undefined;
    editRoomImageSlug: string;
    setEditRoomImageSlug: (v: string) => void;
    editRoomPreviewUri: string | null;
    editRoomPickedImageName: string;
    openEditRoomSheet: () => Promise<void>;
    closeEditRoomSheet: () => void;
    pickEditRoomImageFromLibrary: () => Promise<void>;
    confirmEditRoomInfo: () => Promise<void>;
    onPickAvatarPress: () => void;
    reload: () => void;
};

const MEMBER_PAGE_SIZE = 20;
const CREATE_GROUP_PAGE_SIZE = 10;

function safeString(v: any, fallback = "") {
    const s = String(v ?? "").trim();
    return s ? s : fallback;
}

function safeNumber(v: any): number | null {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
}

function safeCount(v: any): number {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function makeInitials(name: string) {
    const clean = safeString(name, "");
    if (!clean) return "U";
    const parts = clean.split(/\s+/).slice(0, 2);
    const s = parts.map((p) => p?.[0]?.toUpperCase()).join("");
    return s || clean[0]?.toUpperCase() || "U";
}

function mergeUniqueUsers(
    oldList: SelectableChatUser[],
    newList: SelectableChatUser[]
): SelectableChatUser[] {
    const map = new Map<number, SelectableChatUser>();

    for (const item of oldList) {
        map.set(Number(item.id), item);
    }

    for (const item of newList) {
        map.set(Number(item.id), item);
    }

    return Array.from(map.values());
}

function isRemoteImageValue(value?: string | null) {
    const v = safeString(value, "");
    if (!v) return false;
    return /^https?:\/\//i.test(v) || (!/^file:\/\//i.test(v) && !/^content:\/\//i.test(v));
}

async function requestCameraPermission() {
    if (Platform.OS !== "android") return true;

    const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
            title: "Cấp quyền camera",
            message: "Ứng dụng cần quyền camera để chụp ảnh nhóm.",
            buttonPositive: "Đồng ý",
            buttonNegative: "Huỷ",
            buttonNeutral: "Để sau",
        }
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * TODO:
 * Thay hàm này bằng API upload ảnh thật của dự án.
 * Hàm cần nhận asset local và trả về string imageSlug.
 */
type PickerAsset = {
    uri: string;
    fileName?: string;
    type?: string;
};

function extractUploadedSlug(res: any): string {
    const payload = res?.payload;

    const candidates = [
        payload?.list?.[0]?.slug,
        payload?.files?.[0]?.slug,
        payload?.data?.[0]?.slug,
        payload?.[0]?.slug,
        payload?.slug,
    ];

    const slug = candidates.find((x) => typeof x === "string" && String(x).trim());
    if (!slug) {
        throw new Error("Upload thành công nhưng không lấy được slug ảnh.");
    }

    return String(slug);
}

async function uploadRoomImageAsset(asset: PickerAsset): Promise<string> {
    const uri = String(asset?.uri ?? "").trim();
    if (!uri) {
        throw new Error("Không lấy được ảnh đã chọn.");
    }

    // Nếu đã là URL hoặc slug có sẵn thì dùng luôn
    if (/^https?:\/\//i.test(uri)) {
        return uri;
    }

    const res = await uploadMultipleFiles([
        {
            uri,
            name: asset.fileName || "room-image.jpg",
            type: asset.type || "image/jpeg",
        },
    ]);

    return extractUploadedSlug(res);
}

export function useChatUserProfile(route?: RouteLike): UseChatUserProfileResult {
    const { alert, confirm } = useDialog();
    const navigation = useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
    const socket = useChatSocket();

    const params = (route as any)?.params ?? {};

    const initialFullName = React.useMemo(
        () => safeString(params?.fullName, "Đang tải dữ liệu..."),
        [params?.fullName]
    );

    const subtitle = React.useMemo(
        () => safeString(params?.subtitle, "Đang tải dữ liệu..."),
        [params?.subtitle]
    );

    const type = React.useMemo(
        () => safeString(params?.type, "PRIVATE") as ChatProfileType,
        [params?.type]
    );

    const normalizedType = React.useMemo(
        () => String(type).toUpperCase(),
        [type]
    );

    const initialAvatarUri = React.useMemo(() => {
        const s = safeString(params?.avatarUri, "");
        return s ? s : null;
    }, [params?.avatarUri]);

    const [fullName, setFullName] = React.useState(initialFullName);
    const [avatarUri, setAvatarUri] = React.useState<string | null>(initialAvatarUri);

    const isFirstMount = React.useRef(true);
    React.useEffect(() => {
        if (isFirstMount.current) {
            isFirstMount.current = false;
            return;
        }
        setFullName(initialFullName);
    }, [initialFullName]);

    React.useEffect(() => {
        if (isFirstMount.current) return;
        setAvatarUri(initialAvatarUri);
    }, [initialAvatarUri]);

    const roomId = React.useMemo(() => safeNumber(params?.roomId), [params?.roomId]);
    const userId = React.useMemo(() => safeNumber(params?.userId), [params?.userId]);

    const userAdminId = React.useMemo(
        () => safeNumber(params?.userAdminId ?? params?.userIdAdmin),
        [params?.userAdminId, params?.userIdAdmin]
    );

    const memberCount = React.useMemo(
        () => {
            const val = params?.memberCount;
            if (val === undefined || val === null) return 0;
            const n = Number(val);
            return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
        },
        [params?.memberCount]
    );

    const isPrivate = normalizedType === "PRIVATE";
    const isGroup = !isPrivate;

    const initials = React.useMemo(() => makeInitials(fullName), [fullName]);

    const initialMuted = !!(params?.muted ?? params?.isMuted ?? params?.mute ?? false);
    const [muted, setMuted] = React.useState<boolean>(initialMuted);
    const [busy, setBusy] = React.useState(false);
    const [reloadKey, setReloadKey] = React.useState(0);

    const reload = React.useCallback(() => {
        setReloadKey((k) => k + 1);
    }, []);

    React.useEffect(() => {
        setMuted(!!(params?.muted ?? params?.isMuted ?? params?.mute ?? false));
    }, [params?.muted, params?.isMuted, params?.mute]);

    const initialAllowChat = React.useMemo<0 | 1>(() => {
        const raw = Number(params?.allowChat);
        if (raw === 0 || raw === 1) return raw as 0 | 1;
        return 1;
    }, [params?.allowChat]);

    const [allowChatState, setAllowChatState] = React.useState<0 | 1>(initialAllowChat);
    const [optimisticAllowChat, setOptimisticAllowChat] = React.useState<0 | 1 | null>(null);

    const updatingRestrictRef = React.useRef(false);

    const allowChatRequestRef = React.useRef<{
        pending: boolean;
        nextValue: 0 | 1;
        previousValue: 0 | 1;
        timer: ReturnType<typeof setTimeout> | null;
    }>({
        pending: false,
        nextValue: 1,
        previousValue: 1,
        timer: null,
    });

    React.useEffect(() => {
        if (allowChatRequestRef.current.pending) return;
        setAllowChatState(initialAllowChat);
        setOptimisticAllowChat(null);
    }, [initialAllowChat]);

    const isAdmin = React.useMemo(() => {
        if (!userAdminId || !socket.currentUserId) return false;
        return Number(userAdminId) === Number(socket.currentUserId);
    }, [userAdminId, socket.currentUserId]);

    const canManageGroup = React.useMemo(() => {
        return !isPrivate && isAdmin;
    }, [isPrivate, isAdmin]);

    const canEditRoomInfo = React.useMemo(() => {
        if (normalizedType === "PRIVATE") return false;

        return (
            isAdmin &&
            (normalizedType === "GROUP" ||
                normalizedType === "COMMUNITY" ||
                normalizedType === "FORUM")
        );
    }, [normalizedType, isAdmin]);

    const accessOpen = !!(params?.accessOpen ?? false);
    const joinByLink = !!(params?.joinByLink ?? false);

    const effectiveAllowChat = optimisticAllowChat ?? allowChatState;
    const restrictMessages = effectiveAllowChat === 0;
    const restrictMessagesUpdating =
        allowChatRequestRef.current.pending || optimisticAllowChat !== null;

    const clearAllowChatTimer = React.useCallback(() => {
        if (allowChatRequestRef.current.timer) {
            clearTimeout(allowChatRequestRef.current.timer);
            allowChatRequestRef.current.timer = null;
        }
    }, []);

    const [addMemberSheetOpen, setAddMemberSheetOpen] = React.useState(false);
    const [memberOptions, setMemberOptions] = React.useState<SelectableChatUser[]>([]);
    const [memberOptionsLoading, setMemberOptionsLoading] = React.useState(false);
    const [memberLoadingMore, setMemberLoadingMore] = React.useState(false);
    const [memberHasMore, setMemberHasMore] = React.useState(false);
    const [memberKeyword, setMemberKeyword] = React.useState("");
    const [selectedMemberIds, setSelectedMemberIds] = React.useState<number[]>([]);

    const memberOptionsRef = React.useRef<SelectableChatUser[]>([]);
    const memberPageRef = React.useRef(1);
    const memberFetchLockRef = React.useRef(false);
    const memberKeywordRef = React.useRef("");

    const [createGroupSheetOpen, setCreateGroupSheetOpen] = React.useState(false);
    const [createGroupUserOptions, setCreateGroupUserOptions] = React.useState<SelectableChatUser[]>([]);
    const [createGroupUsersLoading, setCreateGroupUsersLoading] = React.useState(false);
    const [createGroupUsersLoadingMore, setCreateGroupUsersLoadingMore] = React.useState(false);
    const [createGroupUsersHasMore, setCreateGroupUsersHasMore] = React.useState(false);
    const [createGroupKeyword, setCreateGroupKeyword] = React.useState("");
    const [selectedCreateGroupUserIds, setSelectedCreateGroupUserIds] = React.useState<number[]>([]);

    const createGroupUserOptionsRef = React.useRef<SelectableChatUser[]>([]);
    const createGroupPageRef = React.useRef(1);
    const createGroupFetchLockRef = React.useRef(false);
    const createGroupKeywordRef = React.useRef("");
    const createGroupPendingRef = React.useRef(false);

    const [editRoomSheetOpen, setEditRoomSheetOpen] = React.useState(false);
    const [editRoomName, setEditRoomNameState] = React.useState(fullName);
    const [editRoomNameModalVisible, setEditNameModalVisibleState] = React.useState(false);
    const [editRoomImageSlug, setEditRoomImageSlugState] = React.useState("");
    const [editRoomPickedImage, setEditRoomPickedImage] = React.useState<PickerAsset | null>(null);
    const [roomInfoUpdating, setRoomInfoUpdating] = React.useState(false);
    const editRoomPendingRef = React.useRef(false);

    const setEditRoomName = React.useCallback((v: string) => {
        setEditRoomNameState(v);
    }, []);

    const setEditNameModalVisible = React.useCallback((v: boolean) => {
        if (v) {
            setEditRoomNameState(fullName);
        }
        setEditNameModalVisibleState(v);
    }, [fullName]);

    const setEditRoomImageSlug = React.useCallback((v: string) => {
        setEditRoomPickedImage(null);
        setEditRoomImageSlugState(v);
    }, []);

    const editRoomPreviewUri = React.useMemo(() => {
        if (editRoomPickedImage?.uri) return editRoomPickedImage.uri;
        if (safeString(editRoomImageSlug, "")) return editRoomImageSlug;
        return avatarUri;
    }, [editRoomPickedImage, editRoomImageSlug, avatarUri]);

    const editRoomPickedImageName = React.useMemo(() => {
        return safeString(editRoomPickedImage?.fileName, "");
    }, [editRoomPickedImage?.fileName]);

    React.useEffect(() => {
        memberOptionsRef.current = memberOptions;
    }, [memberOptions]);

    React.useEffect(() => {
        memberKeywordRef.current = memberKeyword;
    }, [memberKeyword]);

    React.useEffect(() => {
        createGroupUserOptionsRef.current = createGroupUserOptions;
    }, [createGroupUserOptions]);

    React.useEffect(() => {
        createGroupKeywordRef.current = createGroupKeyword;
    }, [createGroupKeyword]);

    const loadMemberOptions = React.useCallback(
        async ({
            page = 1,
            keyword = "",
            append = false,
        }: {
            page?: number;
            keyword?: string;
            append?: boolean;
        }) => {
            if (!roomId) return;
            if (memberFetchLockRef.current) return;

            memberFetchLockRef.current = true;

            if (append) {
                setMemberLoadingMore(true);
            } else {
                setMemberOptionsLoading(true);
            }

            try {
                const normalizedKeyword = keyword.trim();

                const payload = await fetchChatParticipantUsersPaginated({
                    roomId: Number(roomId),
                    page,
                    pageSize: MEMBER_PAGE_SIZE,
                    name: normalizedKeyword,
                });

                const incomingList = Array.isArray(payload?.list) ? payload.list : [];
                const totalCount = Number(payload?.totalCount ?? 0);
                const currentPage = Number(payload?.page ?? page);

                const nextList = append
                    ? mergeUniqueUsers(memberOptionsRef.current, incomingList)
                    : mergeUniqueUsers([], incomingList);

                memberOptionsRef.current = nextList;
                memberPageRef.current = currentPage;
                memberKeywordRef.current = normalizedKeyword;

                setMemberOptions(nextList);
                setMemberHasMore(nextList.length < totalCount);
            } catch (err: any) {
                if (!append) {
                    memberOptionsRef.current = [];
                    memberPageRef.current = 1;
                    setMemberOptions([]);
                    setMemberHasMore(false);
                }

                await alert({
                    title: "Lỗi",
                    message:
                        err?.response?.data?.message ||
                        err?.message ||
                        "Không tải được danh sách người dùng.",
                    icon: "warning",
                });
            } finally {
                memberFetchLockRef.current = false;
                setMemberOptionsLoading(false);
                setMemberLoadingMore(false);
            }
        },
        [roomId, alert]
    );

    const loadCreateGroupUsers = React.useCallback(
        async ({
            page = 1,
            keyword = "",
            append = false,
        }: {
            page?: number;
            keyword?: string;
            append?: boolean;
        }) => {
            if (createGroupFetchLockRef.current) return;

            createGroupFetchLockRef.current = true;

            if (append) {
                setCreateGroupUsersLoadingMore(true);
            } else {
                setCreateGroupUsersLoading(true);
            }

            try {
                const normalizedKeyword = keyword.trim();

                const payload = await fetchCreateGroupUsersPaginated({
                    page,
                    pageSize: CREATE_GROUP_PAGE_SIZE,
                    name: normalizedKeyword,
                });

                const me = Number(socket.currentUserId ?? 0);
                const privateTargetUserId = Number(userId ?? 0);

                const incomingList = (payload?.list ?? []).filter((u) => {
                    const id = Number(u.id);
                    if (!id) return false;
                    if (me > 0 && id === me) return false;
                    if (privateTargetUserId > 0 && id === privateTargetUserId) return false;
                    return true;
                });

                const totalCount = Number(payload?.totalCount ?? 0);
                const currentPage = Number(payload?.page ?? page);

                const nextList = append
                    ? mergeUniqueUsers(createGroupUserOptionsRef.current, incomingList)
                    : mergeUniqueUsers([], incomingList);

                createGroupUserOptionsRef.current = nextList;
                createGroupPageRef.current = currentPage;
                createGroupKeywordRef.current = normalizedKeyword;

                setCreateGroupUserOptions(nextList);
                setCreateGroupUsersHasMore(nextList.length < totalCount);
            } catch (err: any) {
                if (!append) {
                    createGroupUserOptionsRef.current = [];
                    createGroupPageRef.current = 1;
                    setCreateGroupUserOptions([]);
                    setCreateGroupUsersHasMore(false);
                }

                await alert({
                    title: "Lỗi",
                    message:
                        err?.response?.data?.message ||
                        err?.message ||
                        "Không tải được danh sách người dùng.",
                    icon: "warning",
                });
            } finally {
                createGroupFetchLockRef.current = false;
                setCreateGroupUsersLoading(false);
                setCreateGroupUsersLoadingMore(false);
            }
        },
        [alert, socket.currentUserId, userId]
    );

    React.useEffect(() => {
        if (!addMemberSheetOpen || !roomId) return;

        const timer = setTimeout(() => {
            loadMemberOptions({
                page: 1,
                keyword: memberKeyword,
                append: false,
            });
        }, 350);

        return () => clearTimeout(timer);
    }, [addMemberSheetOpen, roomId, memberKeyword, loadMemberOptions]);

    React.useEffect(() => {
        if (!createGroupSheetOpen) return;

        const timer = setTimeout(() => {
            loadCreateGroupUsers({
                page: 1,
                keyword: createGroupKeyword,
                append: false,
            });
        }, 350);

        return () => clearTimeout(timer);
    }, [createGroupSheetOpen, createGroupKeyword, loadCreateGroupUsers]);

    const reloadMemberOptions = React.useCallback(async () => {
        await loadMemberOptions({
            page: 1,
            keyword: memberKeywordRef.current,
            append: false,
        });
    }, [loadMemberOptions]);

    const onLoadMoreMembers = React.useCallback(async () => {
        if (!addMemberSheetOpen) return;
        if (!roomId) return;
        if (memberOptionsLoading) return;
        if (memberLoadingMore) return;
        if (!memberHasMore) return;
        if (memberFetchLockRef.current) return;

        const nextPage = memberPageRef.current + 1;

        await loadMemberOptions({
            page: nextPage,
            keyword: memberKeywordRef.current,
            append: true,
        });
    }, [
        addMemberSheetOpen,
        roomId,
        memberOptionsLoading,
        memberLoadingMore,
        memberHasMore,
        loadMemberOptions,
    ]);

    const onLoadMoreCreateGroupUsers = React.useCallback(async () => {
        if (!createGroupSheetOpen) return;
        if (createGroupUsersLoading) return;
        if (createGroupUsersLoadingMore) return;
        if (!createGroupUsersHasMore) return;
        if (createGroupFetchLockRef.current) return;

        const nextPage = createGroupPageRef.current + 1;

        await loadCreateGroupUsers({
            page: nextPage,
            keyword: createGroupKeywordRef.current,
            append: true,
        });
    }, [
        createGroupSheetOpen,
        createGroupUsersLoading,
        createGroupUsersLoadingMore,
        createGroupUsersHasMore,
        loadCreateGroupUsers,
    ]);

    const openAddMemberSheet = React.useCallback(async () => {
        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được nhóm chat.",
                icon: "warning",
            });
            return;
        }

        memberOptionsRef.current = [];
        memberPageRef.current = 1;
        memberKeywordRef.current = "";

        setSelectedMemberIds([]);
        setMemberKeyword("");
        setMemberOptions([]);
        setMemberHasMore(false);
        setMemberLoadingMore(false);
        setAddMemberSheetOpen(true);
    }, [roomId, alert]);

    const closeAddMemberSheet = React.useCallback(() => {
        setAddMemberSheetOpen(false);
    }, []);

    const openCreateGroupSheet = React.useCallback(async () => {
        if (!isPrivate) {
            await alert({
                title: "Thông báo",
                message: "Chỉ hỗ trợ tạo nhóm từ cuộc trò chuyện riêng.",
                icon: "info",
            });
            return;
        }

        if (!userId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được người dùng của cuộc trò chuyện riêng.",
                icon: "warning",
            });
            return;
        }

        createGroupUserOptionsRef.current = [];
        createGroupPageRef.current = 1;
        createGroupKeywordRef.current = "";

        setSelectedCreateGroupUserIds([]);
        setCreateGroupKeyword("");
        setCreateGroupUserOptions([]);
        setCreateGroupUsersHasMore(false);
        setCreateGroupUsersLoadingMore(false);
        setCreateGroupSheetOpen(true);
    }, [isPrivate, userId, alert]);

    const closeCreateGroupSheet = React.useCallback(() => {
        setCreateGroupSheetOpen(false);
    }, []);

    const openEditRoomSheet = React.useCallback(async () => {
        if (!canEditRoomInfo) return;

        setEditRoomNameState(fullName);
        setEditRoomImageSlugState(avatarUri ?? "");
        setEditRoomPickedImage(null);
        setEditRoomSheetOpen(true);
    }, [canEditRoomInfo, fullName, avatarUri]);

    const closeEditRoomSheet = React.useCallback(() => {
        if (roomInfoUpdating) return;
        setEditRoomSheetOpen(false);
    }, [roomInfoUpdating]);

    const pickEditRoomImageFromLibrary = React.useCallback(async () => {
        try {
            const res = await launchImageLibrary({
                mediaType: "photo",
                selectionLimit: 1,
                includeBase64: false,
                assetRepresentationMode: "current",
                presentationStyle: "fullScreen",
            });

            if (res.didCancel) return;

            if (res.errorCode) {
                await alert({
                    title: "Lỗi",
                    message: res.errorMessage || "Không thể chọn ảnh.",
                    icon: "warning",
                });
                return;
            }

            const asset = res.assets?.[0];
            if (!asset?.uri) {
                await alert({
                    title: "Lỗi",
                    message: "Không lấy được ảnh đã chọn.",
                    icon: "warning",
                });
                return;
            }

            setEditRoomPickedImage({
                uri: asset.uri,
                fileName: asset.fileName,
                type: asset.type,
            });
        } catch (err: any) {
            await alert({
                title: "Lỗi",
                message: err?.message || "Không thể chọn ảnh.",
                icon: "warning",
            });
        }
    }, [alert]);

    const pickAvatarOnlyFromLibrary = React.useCallback(async () => {
        if (!canEditRoomInfo || !roomId) return;

        try {
            const res = await launchImageLibrary({
                mediaType: "photo",
                selectionLimit: 1,
                includeBase64: false,
                assetRepresentationMode: "current",
                presentationStyle: "fullScreen",
            });

            if (res.didCancel) return;

            if (res.errorCode) {
                await alert({
                    title: "Lỗi",
                    message: res.errorMessage || "Không thể chọn ảnh.",
                    icon: "warning",
                });
                return;
            }

            const asset = res.assets?.[0];
            if (!asset?.uri) {
                await alert({
                    title: "Lỗi",
                    message: "Không lấy được ảnh đã chọn.",
                    icon: "warning",
                });
                return;
            }

            setRoomInfoUpdating(true);
            setAvatarUri(asset.uri);

            const imageSlug = await uploadRoomImageAsset({
                uri: asset.uri,
                fileName: asset.fileName,
                type: asset.type,
            });

            const sent = await Promise.resolve(
                socket.send({
                    type: "room_update",
                    action: "update_info",
                    chatRoomId: roomId,
                    changes: { imageSlug },
                })
            );

            if (!sent) {
                setRoomInfoUpdating(false);
                await alert({
                    title: "Lỗi",
                    message: "Không thể cập nhật ảnh nhóm.",
                    icon: "warning",
                });
                return;
            }

            setAvatarUri(imageSlug || null);
            setRoomInfoUpdating(false);
            setTimeout(() => reload(), 100);
        } catch (err: any) {
            setRoomInfoUpdating(false);
            await alert({
                title: "Lỗi",
                message: err?.message || "Không thể cập nhật ảnh nhóm.",
                icon: "warning",
            });
        }
    }, [canEditRoomInfo, roomId, socket, alert, setAvatarUri, reload]);

    const takeAvatarOnlyPhoto = React.useCallback(async () => {
        if (!canEditRoomInfo || !roomId) return;

        try {
            const granted = await requestCameraPermission();
            if (!granted) {
                await alert({
                    title: "Thông báo",
                    message: "Bạn cần cấp quyền camera để chụp ảnh.",
                    icon: "info",
                });
                return;
            }

            const res = await launchCamera({
                mediaType: "photo",
                presentationStyle: "fullScreen",
                saveToPhotos: false,
            });

            if (res.didCancel) return;

            if (res.errorCode) {
                await alert({
                    title: "Lỗi",
                    message: res.errorMessage || "Không thể chụp ảnh.",
                    icon: "warning",
                });
                return;
            }

            const asset = res.assets?.[0];
            if (!asset?.uri) {
                await alert({
                    title: "Lỗi",
                    message: "Không lấy được ảnh vừa chụp.",
                    icon: "warning",
                });
                return;
            }

            setRoomInfoUpdating(true);
            setAvatarUri(asset.uri);

            const imageSlug = await uploadRoomImageAsset({
                uri: asset.uri,
                fileName: asset.fileName,
                type: asset.type,
            });

            const sent = await Promise.resolve(
                socket.send({
                    type: "room_update",
                    action: "update_info",
                    chatRoomId: roomId,
                    changes: { imageSlug },
                })
            );

            if (!sent) {
                setRoomInfoUpdating(false);
                await alert({
                    title: "Lỗi",
                    message: "Không thể cập nhật ảnh nhóm.",
                    icon: "warning",
                });
                return;
            }

            setAvatarUri(imageSlug || null);
            setRoomInfoUpdating(false);
        } catch (err: any) {
            setRoomInfoUpdating(false);
            await alert({
                title: "Lỗi",
                message: err?.message || "Không thể cập nhật ảnh nhóm.",
                icon: "warning",
            });
        }
    }, [canEditRoomInfo, roomId, socket, alert, setAvatarUri, reload]);

    const onPickAvatarPress = React.useCallback(() => {
        Alert.alert(
            "Đổi ảnh nhóm",
            "Chọn nguồn ảnh",
            [
                {
                    text: "Huỷ",
                    style: "cancel",
                },
                {
                    text: "Thư viện",
                    onPress: () => pickAvatarOnlyFromLibrary(),
                },
                {
                    text: "Camera",
                    onPress: () => takeAvatarOnlyPhoto(),
                },
            ],
            { cancelable: true }
        );
    }, [pickAvatarOnlyFromLibrary, takeAvatarOnlyPhoto]);

    const updateRoomAvatarOnly = React.useCallback(async () => {
        if (!canEditRoomInfo) return;

        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được nhóm chat.",
                icon: "warning",
            });
            return;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                icon: "warning",
            });
            return;
        }

        const trimmedName = editRoomName.trim();
        const trimmedImageInput = editRoomImageSlug.trim();

        let nextImageValue: string | null | undefined = undefined;

        if (editRoomPickedImage) {
            nextImageValue = await uploadRoomImageAsset(editRoomPickedImage);
        } else {
            const currentAvatarValue = safeString(avatarUri, "");
            if (trimmedImageInput !== currentAvatarValue) {
                nextImageValue = trimmedImageInput || null;
            }
        }

        const changes: Record<string, any> = {};

        if (trimmedName && trimmedName !== fullName) {
            changes.name = trimmedName;
        }

        if (nextImageValue !== undefined) {
            changes.imageSlug = nextImageValue;
        }

        if (!Object.keys(changes).length) {
            return;
        }

        setRoomInfoUpdating(true);
        editRoomPendingRef.current = true;

        if (changes.name !== undefined) {
            setFullName(changes.name);
        }

        if (changes.imageSlug !== undefined) {
            setAvatarUri(changes.imageSlug || null);
        }

        try {
            const sent = await Promise.resolve(
                socket.send({
                    type: "room_update",
                    action: "update_info",
                    chatRoomId: roomId,
                    changes,
                })
            );

            if (!sent) {
                editRoomPendingRef.current = false;
                setRoomInfoUpdating(false);
                setFullName(initialFullName);
                setAvatarUri(initialAvatarUri);

                await alert({
                    title: "Lỗi",
                    message: "Không thể gửi yêu cầu cập nhật ảnh nhóm.",
                    icon: "warning",
                });
                return;
            }
        } catch (err: any) {
            editRoomPendingRef.current = false;
            setRoomInfoUpdating(false);
            setFullName(initialFullName);
            setAvatarUri(initialAvatarUri);

            await alert({
                title: "Lỗi",
                message:
                    err?.response?.data?.message ||
                    err?.message ||
                    "Không thể cập nhật ảnh nhóm.",
                icon: "warning",
            });
        }
    }, [
        canEditRoomInfo,
        roomId,
        socket,
        alert,
        editRoomName,
        editRoomImageSlug,
        editRoomPickedImage,
        fullName,
        avatarUri,
        initialFullName,
        initialAvatarUri,
        setFullName,
        setAvatarUri,
    ]);

    const toggleSelectMember = React.useCallback((id: number) => {
        setSelectedMemberIds((prev) => {
            if (prev.includes(id)) {
                return prev.filter((x) => x !== id);
            }
            return [...prev, id];
        });
    }, []);

    const toggleSelectCreateGroupUser = React.useCallback((id: number) => {
        setSelectedCreateGroupUserIds((prev) => {
            if (prev.includes(id)) {
                return prev.filter((x) => x !== id);
            }
            return [...prev, id];
        });
    }, []);

    const confirmAddMembers = React.useCallback(async () => {
        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được nhóm chat.",
                icon: "warning",
            });
            return;
        }

        if (!selectedMemberIds.length) {
            await alert({
                title: "Thông báo",
                message: "Vui lòng chọn ít nhất một thành viên.",
                icon: "info",
            });
            return;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                icon: "warning",
            });
            return;
        }

        const sent = await Promise.resolve(
            socket.send({
                type: "room_participants",
                action: "add",
                chatRoomId: roomId,
                participants: selectedMemberIds.map((id) => ({ userId: id })),
            })
        );

        if (!sent) {
            await alert({
                title: "Lỗi",
                message: "Không thể gửi yêu cầu thêm thành viên.",
                icon: "warning",
            });
            return;
        }

        setAddMemberSheetOpen(false);
        setSelectedMemberIds([]);

        await alert({
            title: "Thông báo",
            message: "Thêm thành viên thành công",
            icon: "success",
        });
    }, [roomId, selectedMemberIds, socket, alert]);

    const confirmCreateGroupWithUsers = React.useCallback(async () => {
        if (!isPrivate || !userId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được cuộc trò chuyện riêng để tạo nhóm.",
                icon: "warning",
            });
            return;
        }

        if (!selectedCreateGroupUserIds.length) {
            await alert({
                title: "Thông báo",
                message: "Vui lòng chọn ít nhất một người để tạo nhóm.",
                icon: "info",
            });
            return;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                icon: "warning",
            });
            return;
        }

        const userIds = Array.from(
            new Set([Number(userId), ...selectedCreateGroupUserIds.map((id) => Number(id))])
        ).filter((id) => Number.isFinite(id) && id > 0);

        const payload = buildCreateGroupRoomWsPayload({
            name: `Nhóm với ${fullName}`,
            userIds,
        });

        createGroupPendingRef.current = true;

        const sent = await Promise.resolve(socket.send(payload));

        if (!sent) {
            createGroupPendingRef.current = false;
            await alert({
                title: "Lỗi",
                message: "Không thể gửi yêu cầu tạo nhóm.",
                icon: "warning",
            });
            return;
        }

        setCreateGroupSheetOpen(false);
        setSelectedCreateGroupUserIds([]);
    }, [isPrivate, userId, selectedCreateGroupUserIds, socket, alert, fullName]);

    const confirmEditRoomInfo = React.useCallback(async () => {
        if (!canEditRoomInfo) return;

        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được nhóm chat.",
                icon: "warning",
            });
            return;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                icon: "warning",
            });
            return;
        }

        const trimmedName = editRoomName.trim();
        const trimmedImageInput = editRoomImageSlug.trim();

        const changes: Record<string, any> = {};

        if (trimmedName && trimmedName !== fullName) {
            changes.name = trimmedName;
        }

        let nextImageValue: string | null | undefined = undefined;

        if (editRoomPickedImage) {
            nextImageValue = await uploadRoomImageAsset(editRoomPickedImage);
        } else {
            const currentAvatarValue = safeString(avatarUri, "");
            if (trimmedImageInput !== currentAvatarValue) {
                nextImageValue = trimmedImageInput || null;
            }
        }

        if (nextImageValue !== undefined) {
            changes.imageSlug = nextImageValue;
        }

        if (!Object.keys(changes).length) {
            setEditRoomSheetOpen(false);
            return;
        }

        setRoomInfoUpdating(true);
        editRoomPendingRef.current = true;

        if (changes.name !== undefined) {
            setFullName(changes.name);
        }

        if (changes.imageSlug !== undefined) {
            setAvatarUri(changes.imageSlug || null);
        }

        try {
            const sent = await Promise.resolve(
                socket.send({
                    type: "room_update",
                    action: "update_info",
                    chatRoomId: roomId,
                    changes,
                })
            );

            if (!sent) {
                editRoomPendingRef.current = false;
                setRoomInfoUpdating(false);
                setFullName(initialFullName);
                setAvatarUri(initialAvatarUri);

                await alert({
                    title: "Lỗi",
                    message: "Không thể gửi yêu cầu cập nhật thông tin nhóm.",
                    icon: "warning",
                });
                return;
            }

            setEditRoomSheetOpen(false);
            setTimeout(() => reload(), 100);
        } catch (err: any) {
            editRoomPendingRef.current = false;
            setRoomInfoUpdating(false);
            setFullName(initialFullName);
            setAvatarUri(initialAvatarUri);

            await alert({
                title: "Lỗi",
                message:
                    err?.response?.data?.message ||
                    err?.message ||
                    "Không thể cập nhật thông tin nhóm.",
                icon: "warning",
            });
        }
    }, [
        canEditRoomInfo,
        roomId,
        socket,
        alert,
        editRoomName,
        editRoomImageSlug,
        editRoomPickedImage,
        fullName,
        avatarUri,
        initialFullName,
        initialAvatarUri,
        reload,
    ]);

    const onToggleMute = React.useCallback(async () => {
        if (busy) return;

        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Room ID không xác định. Không thể thay đổi trạng thái thông báo.",
                icon: "warning",
            });
            return;
        }

        setBusy(true);
        const prev = muted;
        const next = !prev;

        setMuted(next);

        try {
            await patchMuteChatRoomParticipant(roomId, next);

            await alert({
                title: "Thông báo",
                message: next ? "Đã tắt thông báo cuộc trò chuyện." : "Đã bật lại thông báo.",
                icon: "success",
            });
        } catch (err: any) {
            setMuted(prev);

            const msg =
                err?.response?.data?.message ||
                err?.message ||
                "Không thể thay đổi trạng thái thông báo.";

            await alert({
                title: "Lỗi",
                message: msg,
                icon: "warning",
            });
        } finally {
            setBusy(false);
        }
    }, [busy, muted, roomId, alert]);

    const onReport = React.useCallback(async () => {
        const ok = await confirm({
            title: "Báo cáo",
            message: "Bạn muốn báo cáo cuộc trò chuyện/người dùng này?",
            okText: "Báo cáo",
            cancelText: "Huỷ",
            danger: true,
        });

        if (!ok) return;

        await alert({
            title: "Đã gửi báo cáo",
            message: "Cảm ơn bạn. Chúng tôi sẽ xem xét báo cáo này.",
            icon: "success",
        });
    }, [confirm, alert]);

    const onLeaveChat = React.useCallback(async () => {
        const ok = await confirm({
            title: isPrivate ? "Xoá cuộc trò chuyện?" : "Rời khỏi nhóm?",
            message: isPrivate
                ? "Cuộc trò chuyện sẽ bị ẩn khỏi danh sách của bạn."
                : "Bạn sẽ rời khỏi nhóm chat này.",
            okText: isPrivate ? "Xoá" : "Rời nhóm",
            cancelText: "Huỷ",
            danger: true,
        });

        if (!ok) return;

        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được nhóm chat.",
                icon: "warning",
            });
            return;
        }

        setBusy(true);

        try {
            if (isPrivate) {
                await alert({
                    title: "Thông báo",
                    message: "Tính năng đang phát triển.",
                    icon: "info",
                });
                return;
            }

            const sent = await Promise.resolve(
                socket.send({
                    type: "room_participants",
                    action: "leave",
                    chatRoomId: roomId,
                })
            );

            if (!sent) {
                await alert({
                    title: "Lỗi",
                    message: "Không thể gửi yêu cầu rời nhóm.",
                    icon: "warning",
                });
                return;
            }

            navigation.goBack();
        } catch (err: any) {
            await alert({
                title: "Lỗi",
                message: err?.message || "Không thể rời khỏi nhóm.",
                icon: "warning",
            });
        } finally {
            setBusy(false);
        }
    }, [confirm, alert, isPrivate, roomId, socket, navigation]);

    const onPin = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onCreateGroupWithUser = React.useCallback(async () => {
        await openCreateGroupSheet();
    }, [openCreateGroupSheet]);

    const onSearchInConversation = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onOpenPinnedMessages = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onOpenMedia = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onOpenFiles = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onOpenLinks = React.useCallback(async () => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onOpenMembers = React.useCallback(() => {
        if (!roomId) return;

        navigation.navigate("SearchMembersScreen", {
            roomId,
            roomName: fullName,
            isAdmin,
            canManageGroup,
            currentUserId: socket.currentUserId ? Number(socket.currentUserId) : null,
            userAdminId,
        } as never);
    }, [
        navigation,
        roomId,
        fullName,
        isAdmin,
        canManageGroup,
        socket.currentUserId,
        userAdminId,
    ]);

    const onOpenEditRoomInfo = React.useCallback(async () => {
        await openEditRoomSheet();
    }, [openEditRoomSheet]);

    const onToggleAccessOpen = React.useCallback(async (_v: boolean) => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onToggleJoinByLink = React.useCallback(async (_v: boolean) => {
        await alert({
            title: "Thông báo",
            message: "Tính năng đang phát triển.",
            icon: "info",
        });
    }, [alert]);

    const onToggleRestrictMessages = React.useCallback(async (v: boolean) => {
        if (updatingRestrictRef.current) return;

        if (!roomId) {
            await alert({
                title: "Lỗi",
                message: "Room ID không xác định.",
                icon: "warning",
            });
            return;
        }

        if (isPrivate) {
            await alert({
                title: "Thông báo",
                message: "Chỉ có thể thay đổi quyền nhắn tin trong nhóm/community.",
                icon: "info",
            });
            return;
        }

        if (!isAdmin) {
            await alert({
                title: "Thông báo",
                message: "Chỉ quản trị viên mới có quyền thay đổi thiết lập này.",
                icon: "warning",
            });
            return;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                icon: "warning",
            });
            return;
        }

        const prevAllowChat = allowChatState;
        const nextAllowChat: 0 | 1 = v ? 0 : 1;

        if (prevAllowChat === nextAllowChat) return;

        updatingRestrictRef.current = true;

        allowChatRequestRef.current.pending = true;
        allowChatRequestRef.current.nextValue = nextAllowChat;
        allowChatRequestRef.current.previousValue = prevAllowChat;
        clearAllowChatTimer();

        setOptimisticAllowChat(nextAllowChat);

        try {
            const sent = await Promise.resolve(
                socket.send({
                    type: "room_update",
                    action: "update_info",
                    chatRoomId: roomId,
                    changes: {
                        allowChat: nextAllowChat,
                    },
                })
            );

            if (!sent) {
                allowChatRequestRef.current.pending = false;
                updatingRestrictRef.current = false;
                clearAllowChatTimer();
                setOptimisticAllowChat(null);

                await alert({
                    title: "Lỗi",
                    message: "Không thể gửi yêu cầu cập nhật quyền nhắn tin.",
                    icon: "warning",
                });
                return;
            }

            allowChatRequestRef.current.timer = setTimeout(async () => {
                if (!allowChatRequestRef.current.pending) return;

                const rollbackValue = allowChatRequestRef.current.previousValue;

                allowChatRequestRef.current.pending = false;
                updatingRestrictRef.current = false;
                clearAllowChatTimer();

                setOptimisticAllowChat(null);
                setAllowChatState(rollbackValue);

                await alert({
                    title: "Lỗi",
                    message: "Không nhận được phản hồi cập nhật quyền nhắn tin.",
                    icon: "warning",
                });
            }, 10000);
        } catch (err: any) {
            allowChatRequestRef.current.pending = false;
            updatingRestrictRef.current = false;
            clearAllowChatTimer();

            setOptimisticAllowChat(null);
            setAllowChatState(prevAllowChat);

            const msg =
                err?.response?.data?.message ||
                err?.message ||
                "Không thể cập nhật quyền nhắn tin.";

            await alert({
                title: "Lỗi",
                message: msg,
                icon: "warning",
            });
        }
    }, [roomId, isPrivate, isAdmin, allowChatState, alert, socket, clearAllowChatTimer]);

    React.useEffect(() => {
        const unsubscribe = socket.subscribe?.((ws: any) => {
            try {
                if (ws?.type === "room_created") {
                    const payload = ws?.payload ?? {};
                    const newRoomId = Number(
                        payload?.id ?? payload?.roomId ?? payload?.chatRoomId ?? 0
                    );

                    if (createGroupPendingRef.current && newRoomId > 0) {
                        createGroupPendingRef.current = false;
                        setCreateGroupSheetOpen(false);
                        setSelectedCreateGroupUserIds([]);
                        navigation.navigate("ChatPageScreens", {
                            roomId: newRoomId,
                        } as never);
                        return;
                    }
                }

                if (ws?.type === "room_updated") {
                    const payload = ws?.payload ?? {};
                    const action = String(ws?.action ?? payload?.action ?? "").toLowerCase();
                    const wsRoomId = Number(ws?.chatRoomId ?? payload?.chatRoomId ?? 0);
                    const changes = ws?.changes ?? payload?.changes ?? {};

                    if (action && action !== "update_info") return;
                    if (Number(wsRoomId) !== Number(roomId)) return;

                    if (typeof changes?.name === "string") {
                        setFullName(changes.name);
                        setEditRoomNameState(changes.name);
                    }

                    if (changes?.imageSlug !== undefined) {
                        const nextAvatar = changes.imageSlug ? String(changes.imageSlug) : null;
                        setAvatarUri(nextAvatar);
                        setEditRoomImageSlugState(nextAvatar ?? "");
                        setEditRoomPickedImage(null);
                    }

                    if (editRoomPendingRef.current) {
                        editRoomPendingRef.current = false;
                        setRoomInfoUpdating(false);
                        setEditRoomSheetOpen(false);
                    }

                    const nextAllowChat = changes?.allowChat;

                    if (typeof nextAllowChat === "number") {
                        const normalizedNext: 0 | 1 = nextAllowChat === 0 ? 0 : 1;

                        if (allowChatRequestRef.current.pending) {
                            const expected = allowChatRequestRef.current.nextValue;
                            const previous = allowChatRequestRef.current.previousValue;

                            if (normalizedNext === expected) {
                                allowChatRequestRef.current.pending = false;
                                updatingRestrictRef.current = false;
                                clearAllowChatTimer();

                                setAllowChatState(normalizedNext);
                                setOptimisticAllowChat(null);

                                alert({
                                    title: "Thành công",
                                    message:
                                        normalizedNext === 0
                                            ? "Đã bật chế độ chỉ admin được nhắn tin."
                                            : "Đã cho phép tất cả thành viên nhắn tin.",
                                    icon: "success",
                                });

                                return;
                            }

                            if (normalizedNext === previous) {
                                return;
                            }

                            allowChatRequestRef.current.pending = false;
                            updatingRestrictRef.current = false;
                            clearAllowChatTimer();

                            setAllowChatState(normalizedNext);
                            setOptimisticAllowChat(null);

                            alert({
                                title: "Thông báo",
                                message: "Trạng thái quyền nhắn tin đã được cập nhật từ hệ thống.",
                                icon: "info",
                            });

                            return;
                        }

                        setAllowChatState(normalizedNext);
                    }

                    return;
                }

                if (ws?.type === "add_room_participants") {
                    const payload = ws?.payload;
                    if (!payload) return;
                    if (Number(payload.chatRoomId) !== Number(roomId)) return;

                    setAddMemberSheetOpen(false);
                    setSelectedMemberIds([]);
                }
            } catch (err) {
                console.error("socket parse error:", err);
            }
        });

        return () => {
            unsubscribe?.();
            clearAllowChatTimer();
            allowChatRequestRef.current.pending = false;
            updatingRestrictRef.current = false;
            createGroupPendingRef.current = false;
            editRoomPendingRef.current = false;
        };
    }, [socket, roomId, alert, clearAllowChatTimer, navigation]);

    return {
        fullName,
        subtitle,
        type,
        avatarUri,
        isMute: params?.mute ?? params?.isMuted ?? null,
        roomId,
        userId,
        userAdminId,
        currentUserId: socket.currentUserId ? Number(socket.currentUserId) : null,
        memberCount,
        isPrivate,
        isGroup,
        isAdmin,
        canManageGroup,
        canEditRoomInfo,

        initials,

        muted,
        busy,

        accessOpen,
        joinByLink,
        restrictMessages,
        restrictMessagesUpdating,
        roomInfoUpdating,

        setMuted,

        onToggleMute,
        onReport,
        onLeaveChat,
        onPin,
        onCreateGroupWithUser,
        onSearchInConversation,
        onOpenPinnedMessages,
        onOpenMedia,
        onOpenFiles,
        onOpenLinks,
        onOpenMembers,
        onOpenEditRoomInfo,

        onToggleAccessOpen,
        onToggleJoinByLink,
        onToggleRestrictMessages,

        addMemberSheetOpen,
        memberOptions,
        memberOptionsLoading,
        memberLoadingMore,
        memberHasMore,
        memberKeyword,
        setMemberKeyword,
        selectedMemberIds,
        openAddMemberSheet,
        closeAddMemberSheet,
        toggleSelectMember,
        confirmAddMembers,
        onLoadMoreMembers,
        reloadMemberOptions,

        createGroupSheetOpen,
        createGroupUserOptions,
        createGroupUsersLoading,
        createGroupUsersLoadingMore,
        createGroupUsersHasMore,
        createGroupKeyword,
        setCreateGroupKeyword,
        selectedCreateGroupUserIds,
        openCreateGroupSheet,
        closeCreateGroupSheet,
        toggleSelectCreateGroupUser,
        confirmCreateGroupWithUsers,
        onLoadMoreCreateGroupUsers,

        editRoomSheetOpen,
        editRoomName,
        setEditRoomName,
        setEditNameModalVisible,
        editRoomNameModalVisible,
        editRoomImageSlug,
        setEditRoomImageSlug,
        editRoomPreviewUri,
        editRoomPickedImageName,
        openEditRoomSheet,
        closeEditRoomSheet,
        pickEditRoomImageFromLibrary,
        confirmEditRoomInfo,
        onPickAvatarPress,
        reload,
    };
}