import * as React from "react";
import { useDialog } from "../../../shared/components/ui/dialog/DialogComponent";
import { useChatSocket } from "../socket/ChatSocketProvider";
import { fetchCreateGroupUsersPaginated } from "../api/chatMembersApi";
import type { SelectableChatUser } from "./useChatUserProfile";
import type { ChatRoomUi } from "../types/chatUi.types";

const PAGE_SIZE = 20;

function mergeUniqueUsers(existing: SelectableChatUser[], incoming: SelectableChatUser[]): SelectableChatUser[] {
    const seen = new Map<number, SelectableChatUser>();
    [...existing, ...incoming].forEach((u) => {
        if (!seen.has(u.id)) {
            seen.set(u.id, u);
        }
    });
    return Array.from(seen.values());
}

export type UseCreateGroupResult = {
    userOptions: SelectableChatUser[];
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    keyword: string;
    selectedUserIds: number[];
    pending: boolean;

    setKeyword: (v: string) => void;
    toggleSelectUser: (id: number) => void;
    startCreateGroup: () => Promise<ChatRoomUi | null>;
    startCreatePrivateChat: (userId: number) => Promise<ChatRoomUi | null>;
    loadMore: () => Promise<void>;
};

export function useCreateGroup(): UseCreateGroupResult {
    const { alert, prompt } = useDialog();
    const socket = useChatSocket();
    const { currentUserId } = socket;

    const [userOptions, setUserOptions] = React.useState<SelectableChatUser[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [loadingMore, setLoadingMore] = React.useState(false);
    const [hasMore, setHasMore] = React.useState(false);
    const [keyword, setKeyword] = React.useState("");
    const [selectedUserIds, setSelectedUserIds] = React.useState<number[]>([]);
    const [pending, setPending] = React.useState(false);

    // Refs for async callbacks
    const userOptionsRef = React.useRef<SelectableChatUser[]>([]);
    const pageRef = React.useRef(1);
    const fetchLockRef = React.useRef(false);
    const keywordRef = React.useRef("");
    const pendingRef = React.useRef(false);
    const groupNameRef = React.useRef("");
    const selectedUserIdsRef = React.useRef<number[]>([]);
    const isCreatingRoomRef = React.useRef(false);
    const createRoomTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const unsubscribeRef = React.useRef<(() => void) | null>(null);

    React.useEffect(() => {
        userOptionsRef.current = userOptions;
    }, [userOptions]);

    React.useEffect(() => {
        keywordRef.current = keyword;
    }, [keyword]);

    const loadUsers = React.useCallback(
        async ({
            page = 1,
            kw = "",
            append = false,
        }: {
            page?: number;
            kw?: string;
            append?: boolean;
        }) => {
            if (fetchLockRef.current) return;

            fetchLockRef.current = true;

            if (append) {
                setLoadingMore(true);
            } else {
                setLoading(true);
            }

            try {
                const normalizedKeyword = kw.trim();

                const payload = await fetchCreateGroupUsersPaginated({
                    page,
                    pageSize: PAGE_SIZE,
                    name: normalizedKeyword,
                });

                const incomingList = Array.isArray(payload?.list) ? payload.list : [];
                const totalCount = Number(payload?.totalCount ?? 0);
                const currentPage = Number(payload?.page ?? page);

                const nextList = append
                    ? mergeUniqueUsers(userOptionsRef.current, incomingList)
                    : mergeUniqueUsers([], incomingList);

                // Filter out current user from options
                const filteredList = nextList.filter(
                    (u) => u.id !== currentUserId
                );

                userOptionsRef.current = filteredList;
                pageRef.current = currentPage;
                keywordRef.current = normalizedKeyword;

                setUserOptions(filteredList);
                setHasMore(filteredList.length < totalCount);
            } catch (err: any) {
                if (!append) {
                    userOptionsRef.current = [];
                    pageRef.current = 1;
                    setUserOptions([]);
                    setHasMore(false);
                }
                throw err;
            } finally {
                fetchLockRef.current = false;
                setLoading(false);
                setLoadingMore(false);
            }
        },
        [alert]
    );

    React.useEffect(() => {
        loadUsers({ page: 1, kw: keyword });
    }, [keyword, loadUsers]);

    const resetCreateState = React.useCallback(() => {
        isCreatingRoomRef.current = false;
        setPending(false);
        if (createRoomTimeoutRef.current) {
            clearTimeout(createRoomTimeoutRef.current);
            createRoomTimeoutRef.current = null;
        }
    }, []);

    const loadMore = React.useCallback(async () => {
        if (loading) return;
        if (loadingMore) return;
        if (!hasMore) return;
        if (fetchLockRef.current) return;

        const nextPage = pageRef.current + 1;
        await loadUsers({
            page: nextPage,
            kw: keywordRef.current,
            append: true,
        });
    }, [loading, loadingMore, hasMore, loadUsers]);

    const toggleSelectUser = React.useCallback((id: number) => {
        setSelectedUserIds((prev) => {
            if (prev.includes(id)) {
                return prev.filter((x) => x !== id);
            }
            return [...prev, id];
        });
    }, []);

    const startCreateGroup = React.useCallback(async (): Promise<ChatRoomUi | null> => {
        if (!currentUserId) {
            await prompt({
                title: "Lỗi",
                message: "Không xác định được người dùng hiện tại.",
                okText: "OK",
            });
            return null;
        }

        if (selectedUserIds.length < 2) {
            await prompt({
                title: "Thông báo",
                message: "Vui lòng chọn ít nhất 2 người để tạo nhóm.",
                okText: "OK",
            });
            return null;
        }

        if (socket.status !== WebSocket.OPEN) {
            await prompt({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                okText: "OK",
            });
            return null;
        }

        const groupName = await prompt({
            title: "Tên nhóm",
            message: "Nhập tên cho nhóm chat mới:",
            placeholder: "VD: Nhóm công việc",
            okText: "Tạo nhóm",
            cancelText: "Huỷ",
            inputValidator: (value) => {
                if (!value.trim()) return "Vui lòng nhập tên nhóm.";
                return null;
            },
        });

        if (!groupName) {
            return null;
        }

        const userIds = Array.from(
            new Set([currentUserId, ...selectedUserIds.map((id) => Number(id))])
        ).filter((id) => Number.isFinite(id) && id > 0);

        groupNameRef.current = groupName.trim();
        selectedUserIdsRef.current = userIds;

        isCreatingRoomRef.current = true;
        setPending(true);

        const sent = await Promise.resolve(socket.send({
            type: "room_participants",
            action: "create_room",
            room: {
                type: "GROUP",
                name: groupName.trim(),
            },
            participants: userIds.map((userId) => ({ userId })),
        }));

        if (!sent) {
            resetCreateState();
            await prompt({
                title: "Lỗi",
                message: "Không thể gửi yêu cầu tạo nhóm.",
                okText: "OK",
            });
            return null;
        }

        const createdRoom = await new Promise<ChatRoomUi | null>((resolve) => {
            const timeout = setTimeout(() => {
                unsubscribeRef.current?.();
                resolve(null);
            }, 10000);

            const checkResponse = (evt: any) => {
                const type = String(evt?.type ?? "").toLowerCase();
                if (type === "room_created" || type === "room_participants") {
                    const p = evt?.payload ?? evt;
                    if (p?.id) {
                        clearTimeout(timeout);
                        unsubscribeRef.current = null;
                        resolve({
                            id: Number(p.id),
                            name: String(p.name ?? groupNameRef.current),
                            type: String(p.type ?? "GROUP"),
                            status: Number(p.status ?? 0),
                            memberCount: userIds.length,
                            unreadCount: 0,
                            allowChat: 1,
                            avatarSlug: p.avatarSlug ?? null,
                            isMuted: false,
                            userAdminId: currentUserId,
                            userId: currentUserId,
                        });
                        return;
                    }
                }
                if (type === "error") {
                    clearTimeout(timeout);
                    unsubscribeRef.current = null;
                    resolve(null);
                }
            };

            unsubscribeRef.current = socket.subscribe(checkResponse);

            if (createRoomTimeoutRef.current) {
                clearTimeout(createRoomTimeoutRef.current);
            }
            createRoomTimeoutRef.current = setTimeout(() => {
                if (isCreatingRoomRef.current) {
                    unsubscribeRef.current?.();
                    unsubscribeRef.current = null;
                    resolve(null);
                }
            }, 10000);
        });

        resetCreateState();

        if (!createdRoom) {
            await prompt({
                title: "Lỗi",
                message: "Tạo nhóm thất bại, vui lòng thử lại.",
                okText: "OK",
            });
            return null;
        }

        setSelectedUserIds([]);
        return createdRoom;
    }, [currentUserId, selectedUserIds, socket, prompt, resetCreateState]);

    const startCreatePrivateChat = React.useCallback(async (targetUserId: number): Promise<ChatRoomUi | null> => {
        if (!currentUserId) {
            await alert({
                title: "Lỗi",
                message: "Không xác định được người dùng hiện tại.",
                okText: "OK",
            });
            return null;
        }

        if (socket.status !== WebSocket.OPEN) {
            await alert({
                title: "Lỗi",
                message: "Kết nối chat chưa sẵn sàng.",
                okText: "OK",
            });
            return null;
        }

        setPending(true);

        const sent = await Promise.resolve(socket.send({
            type: "room_participants",
            action: "create_room",
            room: {
                type: "PRIVATE",
            },
            participants: [{ userId: targetUserId }],
        }));

        if (!sent) {
            setPending(false);
            await alert({
                title: "Lỗi",
                message: "Không thể gửi yêu cầu tạo cuộc trò chuyện.",
                okText: "OK",
            });
            return null;
        }

        const createdRoom = await new Promise<ChatRoomUi | null>((resolve) => {
            const timeout = setTimeout(() => {
                unsubscribeRef.current?.();
                resolve(null);
            }, 10000);

            const checkResponse = (evt: any) => {
                const type = String(evt?.type ?? "").toLowerCase();
                if (type === "room_created" || type === "room_participants") {
                    const p = evt?.payload ?? evt;
                    if (p?.id) {
                        clearTimeout(timeout);
                        unsubscribeRef.current = null;
                        resolve({
                            id: Number(p.id),
                            name: String(p.name ?? "Cuộc trò chuyện"),
                            type: String(p.type ?? "PRIVATE"),
                            status: Number(p.status ?? 0),
                            memberCount: 2,
                            unreadCount: 0,
                            allowChat: 1,
                            avatarSlug: p.avatarSlug ?? null,
                            isMuted: false,
                            userAdminId: currentUserId,
                            userId: currentUserId,
                        });
                        return;
                    }
                }
                if (type === "error") {
                    clearTimeout(timeout);
                    unsubscribeRef.current = null;
                    resolve(null);
                }
            };

            unsubscribeRef.current = socket.subscribe(checkResponse);

            if (createRoomTimeoutRef.current) {
                clearTimeout(createRoomTimeoutRef.current);
            }
            createRoomTimeoutRef.current = setTimeout(() => {
                unsubscribeRef.current?.();
                unsubscribeRef.current = null;
                resolve(null);
            }, 10000);
        });

        setPending(false);

        if (!createdRoom) {
            await alert({
                title: "Lỗi",
                message: "Tạo cuộc trò chuyện thất bại, vui lòng thử lại.",
                okText: "OK",
            });
            return null;
        }

        return createdRoom;
    }, [currentUserId, socket, alert]);

    return {
        userOptions,
        loading,
        loadingMore,
        hasMore,
        keyword,
        selectedUserIds,
        pending,

        setKeyword,
        toggleSelectUser,
        startCreateGroup,
        startCreatePrivateChat,
        loadMore,
    };
}
